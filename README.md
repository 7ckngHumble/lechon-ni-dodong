
# Lechon Ni Dodong

Ordering and management system for Lechon Ni Dodong.

## Project Structure

This repository currently contains the React frontend.

Recommended full-project structure if you want frontend and backend in one repo:

```text
lechon-ni-dodong/
  src/
  public/
  package.json
  backend/
```

If you copy your PHP backend into this project, place it in `backend/`.

## Frontend Setup

Install dependencies:

```powershell
npm install
```

Run the development server:

```powershell
npm run dev
```

Create a production build:

```powershell
npm run build
```

## Frontend Environment

- Use `.env` for local development.
- Use `.env.example` as the reference template.
- Set `VITE_API_BASE` to your backend URL.

Example:

```env
VITE_API_BASE=http://localhost/backend
```

## Backend Notes

The PHP backend is expected to handle:

- authentication
- profile management
- orders
- products
- admin and staff management
- email verification and password reset

If you include the backend in this repository:

- keep `backend/config/config.local.php` out of version control
- keep `backend/vendor/` out of version control unless you intentionally want to commit dependencies
- keep uploaded files and private environment files out of version control

## Database

Import the SQL schema into MySQL or phpMyAdmin before running the full system.

## Deployment Notes

Before hosting:

- set the correct frontend URL
- set the correct backend URL
- set the correct database credentials
- set the correct SMTP credentials
- do not commit real secrets to GitHub

## GitHub Safety

Do not push:

- real SMTP passwords
- real database passwords
- local-only config values
- uploaded private files
