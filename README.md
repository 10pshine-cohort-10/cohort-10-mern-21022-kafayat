# Notes App

A full-stack notes management application designed to allow authenticated users to create, edit, and delete personal notes.

## Technology Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL
- Database Driver: node-postgres (pg)
- Authentication: JWT and bcrypt
- Validation: Zod
- Logging: Pino
- Rate Limiting: Express Rate Limit
- Version Control: Git and GitHub

## Prerequisites

- Node.js 24
- npm
- PostgreSQL
- Git

## Database Setup

Ensure PostgreSQL is installed and running.

The application follows the principle of least privilege by separating database migration and runtime responsibilities.

| Role | Responsibility |
| --- | --- |
| postgres | Database administration |
| notes_app_migrator | Schema migrations and table ownership |
| notes_app_user | Application CRUD operations |

### 1. Create the database and roles

Connect to PostgreSQL as an administrator:

```bash
psql -U postgres
```

Execute the following commands:

```sql
CREATE DATABASE internship_notes_app;

CREATE ROLE notes_app_migrator WITH LOGIN;

CREATE ROLE notes_app_user WITH LOGIN;

\password notes_app_migrator

\password notes_app_user

GRANT CONNECT ON DATABASE internship_notes_app
TO notes_app_migrator, notes_app_user;

\c internship_notes_app

REVOKE CREATE ON SCHEMA public FROM PUBLIC;

GRANT USAGE, CREATE ON SCHEMA public
TO notes_app_migrator;

GRANT USAGE ON SCHEMA public
TO notes_app_user;
```

Choose separate secure passwords for both roles.

Exit PostgreSQL using `\q`.

### 2. Configure the backend

From the project root:

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example` as a template.

```dotenv
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=internship_notes_app
DB_USER=notes_app_user
DB_PASSWORD=your_database_password

JWT_SECRET=your_secure_jwt_secret
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

Replace the database password placeholder with the password assigned to `notes_app_user`.

Generate a cryptographically random JWT signing secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Copy the generated value into `JWT_SECRET` in the `.env` file.

The JWT secret must contain at least 32 UTF-8 bytes and must not be the example placeholder. The application rejects missing or invalid secrets during startup.

Only runtime database credentials should be used in the backend configuration.

Never commit the `.env` file, actual database credentials, or JWT signing secrets.

### 3. Apply the database migration

From the backend directory, execute the migration using the dedicated migration role:

```bash
psql -h localhost -p 5432 -U notes_app_migrator -d internship_notes_app -v ON_ERROR_STOP=1 -f migrations/001_initial_schema.sql
```

Enter the migration role's password when prompted.

The migration creates:

- `users`: Stores user account information.
- `notes`: Stores personal notes and their ownership.
- An index on `notes.user_id` for efficient user-specific queries.

The schema enforces unique email addresses, valid note ownership, and cascading deletion.

Apply the initial migration only once to a newly created database.
Apply the remaining migrations once in order before starting the backend.
```bash
psql -h localhost -p 5432 -U notes_app_migrator -d internship_notes_app -v ON_ERROR_STOP=1 -f migrations/002_add_user_identity.sql
psql -h localhost -p 5432 -U notes_app_migrator -d internship_notes_app -v ON_ERROR_STOP=1 -f migrations/003_note_idempotency.sql
psql -h localhost -p 5432 -U notes_app_migrator -d internship_notes_app -v ON_ERROR_STOP=1 -f migrations/004_minimize_idempotency_data.sql
psql -h localhost -p 5432 -U notes_app_migrator -d internship_notes_app -v ON_ERROR_STOP=1 -f migrations/005_note_revision.sql
```

### 4. Grant runtime permissions

Connect using the migration role:

```bash
psql -h localhost -p 5432 -U notes_app_migrator -d internship_notes_app
```

Grant the runtime role the required application permissions:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.users, public.notes
TO notes_app_user;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.note_creation_requests
TO notes_app_user;
```

Exit PostgreSQL using `\q`.

The runtime role can perform CRUD operations on application tables but cannot create objects in the public schema, alter application tables, or drop them.

Future migrations must explicitly grant the required runtime permissions on newly created tables.

## Backend Setup

After completing the database setup, run the following command inside the backend directory:

```bash
npm run dev
```

Expected startup log messages:

```text
PostgreSQL connected successfully
Server running on port 5000
```

The backend verifies database connectivity before accepting HTTP requests. If the database connection or startup query fails, the application terminates with a nonzero exit code.

The startup connectivity check does not verify all required schema objects or runtime permissions. Complete the migration and permission setup before serving application traffic.

The database pool enforces a five-second connection timeout and a five-second client-side query timeout.

The backend runs on port 5000 by default, unless overridden through the `PORT` environment variable.

## Frontend Setup

Open a separate terminal from the project root.

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs on http://localhost:5173 by default.

## Authentication API

| Method | Endpoint | Authentication required |
| --- | --- | --- |
| POST | /api/auth/signup | No |
| POST | /api/auth/login | No |
| POST | /api/auth/logout | Yes |
| GET | /api/auth/me | Yes |

Passwords are hashed using bcrypt before storage.

Successful login sets an HttpOnly authentication cookie containing a signed JWT. Authentication tokens expire after one hour.


## Notes API

All Notes endpoints require authentication.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /api/notes | Create a note |
| GET | /api/notes | List notes with pagination |
| GET | /api/notes/:id | Retrieve a note |
| PUT | /api/notes/:id | Update a note |
| DELETE | /api/notes/:id | Delete a note |

### Resource limits

- Maximum 100 notes per account.
- Maximum 255 characters per note title.
- Maximum 100,000 input characters per note body.
- Default page size: 20 notes.
- Maximum page size: 50 notes.
- Optional `before` cursor: a positive note ID.
- NUL characters are rejected in titles and content.

Example:

`GET /api/notes?limit=20`

The response contains a notes array in `data` and
pagination metadata in `pagination`, including `nextCursor`,
`limit`, and `hasMore`. Pass `nextCursor` as `before` for the next request.
The final page returns a null cursor.

Invalid pagination parameters return HTTP 400.
Creation beyond the account quota returns HTTP 409.
PUT requests must include the revision returned by the API. A stale revision returns HTTP 409 without overwriting the current note. Reload and reconcile edits before retrying. DELETE requests must include a JSON body containing the confirmed revision. A stale revision returns HTTP 409; review the latest note and confirm deletion again.

Note creation uses a PostgreSQL transaction and an
account-row lock to serialize concurrent creation
requests for the same account.

Each backend process permits at most two simultaneous note
creation operations per authenticated account. Additional
concurrent creation requests return HTTP 429 before acquiring
a note-creation database connection. Clients may retry later using the original idempotency key.

This in-memory concurrency limit is process-local. Multi-instance
deployments require shared admission controls or trusted ingress
throttling for equivalent cross-instance protection.
The PostgreSQL transaction lock continues to enforce the account
quota across application instances.

Existing accounts above the quota retain their notes
but cannot create additional notes until their
collection falls below the limit.

The quota applies to application-mediated creation.
Cursor pagination uses descending immutable note IDs. Deleting earlier records does not shift subsequent pages. This is not a snapshot: newly created notes above the cursor require a refresh.

These limits reduce per-account resource consumption
but do not replace production request throttling,
monitoring, or infrastructure capacity controls.

The frontend retrieves successive cursor pages and validates strictly descending IDs.
Idempotent replays are resolved before checking the creation quota.

## Security and Deployment Considerations

### Authentication rate limiting

Authentication endpoints enforce the following per-client-IP limits:

- Login: 10 requests per 15 minutes.
- Signup: 5 requests per hour.

Requests exceeding these limits receive HTTP 429.

The current implementation uses an in-memory rate-limit store suitable for single-process development. Counters reset when the application restarts.

Multi-instance deployments should configure a shared rate-limit store or appropriate trusted ingress controls. Reverse-proxy deployments must configure trusted proxy handling correctly before relying on client-IP rate limiting.
TRUST_PROXY_HOPS defaults to 0 for direct connections. Configure it only when the deployment topology guarantees the expected number of trusted proxy hops and prevents clients from bypassing trusted proxies or spoofing forwarding headers.

Incorrect proxy trust can cause shared rate-limit quotas or allow clients to spoof their source IP.
### JWT identity continuity

JWT subjects contain randomly generated authentication UUIDs rather than integer database IDs.

Authentication middleware resolves the UUID to an existing user before granting access. Integer IDs remain in use for database relationships.

Reassigning an integer ID to another account does not transfer the previous account's authentication UUID.

Authentication UUIDs must not be reassigned between accounts. Signing-key rotation remains necessary when restoring compromised authentication state or invalidating existing sessions.

Legacy integer-subject tokens are rejected by the updated backend, requiring users to log in again.

### Email ownership verification

Signup validates email format but does not verify mailbox ownership.

Email verification and account recovery are not currently implemented and remain future security enhancements.

### Account enumeration

Duplicate signup requests return HTTP 409 to provide registration feedback.

This behavior reveals whether a normalized email address is registered. It is a current usability and security trade-off that should be reconsidered for deployments requiring account-membership privacy.

Login failures use a generic error message.

### Session logout

Logout clears the browser authentication cookie.

The current stateless JWT implementation does not revoke independently retained copies of authentication tokens. Such tokens remain valid until expiration or signing-key invalidation.

Server-side session revocation is a potential future security enhancement.

### Production cookies and CORS

Production deployments must use HTTPS and set `NODE_ENV=production`.

Configure `FRONTEND_URL` to the exact trusted frontend origin.

The authentication cookie uses `SameSite=Strict`. Deploy the frontend and backend in a compatible same-site topology.

## Build

Run the following command inside the respective frontend or backend directory:

```bash
npm run build
```

## Git Workflow

- `main`: Stable application.
- `develop`: Planned integration branch.
- `feature/*`: Individual feature development branches.

Feature branches require CodeRabbit and mentor reviews before merging into the designated target branch.

Dependent feature branches may be developed before preceding pull requests are merged. Their dependencies and required merge order must be documented.

## Project Status

### Implemented

- Initial frontend and backend setup.
- Frontend authentication screens.
- Notes dashboard and rich-text editor.
- Authenticated, server-backed note management.
- PostgreSQL database integration.
- Database connection pooling.
- Initial database schema and migration.
- Database connectivity verification during server startup.
- Database connection and query timeouts.
- Separation of migration and runtime database roles.
- Restricted runtime database permissions.
- Backend authentication and authorization.
- Password hashing and JWT cookie authentication.
- Authentication request validation.
- Structured logging with Pino.
- Global exception handling.
- Authentication rate limiting.
- Notes CRUD APIs with account-scoped authorization.
- HTML sanitization for rich-text note content.
- Frontend and backend REST API integration.
- Protected frontend routes and session restoration.
- UUID-based account and session protection.
- Idempotent note creation and in-session save recovery.
- Per-account note quota and paginated retrieval.
- Per-account concurrent note creation protection.

### Planned


- Automated backend and frontend testing.
- SonarQube integration.
- Additional production security hardening.

## Integration and Security Notes

### Database migrations

Apply the following migrations in numerical order using
the migration database role:

1. `001_initial_schema.sql`
2. `002_add_user_identity.sql`
3. `003_note_idempotency.sql`
4. `004_minimize_idempotency_data.sql`
5. `005_note_revision.sql`

Do not rerun previously applied migrations.

#### Migration 004: backup and rollback

Migration 004 extracts note IDs from stored idempotency response snapshots and permanently drops the `response_data` column. Replays thereafter return the current note or HTTP 410 if deleted, rather than the original snapshot. Before applying it to an existing database, stop application writes, obtain operator approval for snapshot removal, and create a protected full database backup using an authorized backup role. For example, run `pg_dump -h localhost -p 5432 -U postgres -Fc -f pre-004.dump internship_notes_app` and verify the backup by restoring it into a separate test database. Protect the backup because it may contain private note content and password hashes.

The previous application version expects the removed column. Rolling back code alone is not compatible with the migrated schema. If rollback is required, stop writes and restore the verified pre-migration backup into a separate database, validate it with the matching pre-004 application version, and switch over only after operator approval. Changes made after the backup are not automatically preserved; reconcile them before switching. Do not reconstruct historical snapshots from current notes or rerun migration 004. Fresh installations with no existing snapshots do not require a historical-data recovery step.

The runtime role must have the required permissions on
users, notes and note_creation_requests. It must not own
the application tables or have schema creation privileges.

Database statements have a 4.5-second server-side timeout
and a 5-second client-side query timeout. These are
per-statement limits, not a complete transaction deadline.

### Frontend API configuration

The default backend port is 5000.

Set VITE_API_URL in frontend/.env when using a different
backend port. Restart Vite after changing this value.

### Account isolation

Notes requests and logout require an X-Expected-Account
header containing the authenticated account UUID.

The backend compares this value against the authenticated
cookie identity before processing the operation.

Frontend session identifiers prevent delayed errors from
invalidating a newer local session.

Simultaneous authentication responses across browser tabs
remain a known limitation. A delayed logout response can clear a newer login cookie in another tab, even for a different account. The expected-account header checks the incoming request, not the cookie at response time. Local session guards cannot prevent this browser-level race. Avoid overlapping login and logout across tabs; if affected, sign in again. Server-side session revocation and coordinated authentication are future work.

### Note creation recovery

POST /api/notes requires a UUID Idempotency-Key header.

Repeated requests with the same account, key and payload
do not create duplicate notes. Reusing a key with different
data returns HTTP 409.

A replay returns the existing note's current representation.
If that note has been deleted, the API returns HTTP 410.

Operation records retain request hashes and note identifiers,
not copies of note content. Records have no automatic expiration policy. New creations are blocked once an account has 10,000 creation records; existing keys remain replayable. Existing accounts above the limit retain their records.

Pending creation recovery is held in frontend memory.
Refreshing or closing the tab loses the local operation key.
Logging out and signing back into the same account in the same tab preserves pending recovery. Users should check their dashboard before
recreating a note after an uncertain save.

### Legacy browser notes

The previous demo stored notes under the localStorage key
notes-app-demo-notes.

The authenticated application does not automatically import
or delete these records because their account ownership
cannot be verified.

Before upgrading a deployment with existing browser notes,
preserve those records and arrange an explicit, user-approved
transfer into the appropriate authenticated account.

The authenticated dashboard does not read or export the legacy storage key. Before upgrading, arrange recovery separately with the browser profile owner and the owners of the notes. On shared profiles, do not export the entire storage key unless every affected owner has authorized that export. An authorized operator may use the original demo application or browser storage tools to recover only approved records, keep any backup private, and manually transfer owned notes through the authenticated editor subject to validation and quotas. Do not clear the original storage until recovery has been verified. Automatic migration and bulk import are not implemented.

### Draft recovery limitations

Unsaved editor drafts and pending creation keys are held in tab memory, scoped to the account UUID. Reopen the same note (or new-note editor) after signing in again to recover a draft. Refreshing or closing the tab loses this memory. It is not a security boundary against scripts running in the same origin. An older draft retains its original revision; copy changes before discarding and reopening the latest note.

Successful creation recovery from either the dashboard or editor clears the matching saved draft. Delayed responses from an unmounted provider leave recovery available for the active session to retry using the original key.
