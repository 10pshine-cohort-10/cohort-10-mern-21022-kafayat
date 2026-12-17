# Notes App

A full-stack notes management application designed to allow authenticated users to create, edit, and delete personal notes.

## Technology Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL
- Database Driver: node-postgres (pg)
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
```

Replace the placeholder password with the password assigned to `notes_app_user`.

Only runtime database credentials should be used in the backend configuration.

Never commit the `.env` file or actual database credentials.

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
```

Exit PostgreSQL using `\q`.

The runtime role can perform CRUD operations on application tables but cannot create objects in the public schema, alter application tables, or drop them.

Future migrations must explicitly grant the required runtime permissions on newly created tables.

## Backend Setup

After completing the database setup, run the following command inside the backend directory:

```bash
npm run dev
```

Expected output:

```text
PostgreSQL connected successfully
Server running on port 5000
```

The backend verifies database connectivity before accepting HTTP requests. If the database connection or startup query fails, the application terminates with a nonzero exit code.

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

## Project Status

### Implemented

- Initial frontend and backend setup.
- Frontend authentication screens.
- Notes dashboard and rich-text editor.
- Temporary client-side note management.
- PostgreSQL database integration.
- Database connection pooling.
- Initial database schema and migration.
- Database connectivity verification during server startup.
- Database connection and query timeouts.
- Separation of migration and runtime database roles.
- Restricted runtime database permissions.

### Planned

- Backend authentication and authorization.
- Notes CRUD APIs.
- Frontend and backend API integration.
- Structured logging with Pino.
- Global exception handling.
- Automated backend and frontend testing.
- SonarQube integration.