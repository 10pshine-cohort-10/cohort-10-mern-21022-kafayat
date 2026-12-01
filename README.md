# Notes App

A full-stack notes management application that allows authenticated users to create, edit, and delete personal notes.

## Technology Stack

- Frontend: React, TypeScript, Vite
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL
- Version Control: Git and GitHub

## Prerequisites

- Node.js 24
- npm
- PostgreSQL
- Git

## Backend Setup

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example` as a template.

```bash
npm run dev
```

The backend runs on port 5000 by default.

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
- `develop`: Integration branch.
- `feature/*`: Individual feature development branches.

All feature branches require CodeRabbit and mentor reviews before merging into `develop`.

## Project Status

Initial project setup completed. Database integration, authentication, note management, logging, and testing are planned for subsequent feature branches.