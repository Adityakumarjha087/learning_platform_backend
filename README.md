# Learning Platform Backend

**API:** https://learning-platform-backend-sa8z.onrender.com · **Frontend (live app):** https://learning-platform-frontend-gray.vercel.app ([source](https://github.com/Adityakumarjha087/learning_platform_frontend))

REST API for a course platform: learners sign up, browse and enroll in courses; admins create courses with
sections, units, chapters and questions. Built with Node.js, Express 4, TypeScript, MongoDB (Mongoose 7)
and JWT authentication. Hosted on Render (free instance: the first request after an idle period can take
up to a minute while it wakes up).

See [WORKFLOW.md](WORKFLOW.md) for the architecture, request flow, data model and deployment details.

## Getting started

```bash
npm ci
cp .env.example .env   # or create .env with the variables below
npm run dev            # ts-node + nodemon on http://localhost:5000
npm run build          # compile to dist/
npm start              # run dist/app.js
npm test               # unit tests (node:test, no database needed)
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string (defaults to `mongodb://localhost:27017/learning-platform`) |
| `JWT_SECRET` | Secret used to sign and verify JWTs |
| `ADMIN_SIGNUP_AUTH_TOKEN` | Token required by `POST /api/auth/create-admin` |
| `PORT` | HTTP port (default 5000) |

## Main endpoints

| Method | Path | Auth |
| --- | --- | --- |
| `POST` | `/api/auth/register`, `/api/auth/login` | none |
| `POST` | `/api/auth/create-admin` | admin signup token |
| `GET` | `/api/auth/me` | JWT |
| `GET` | `/api/courses`, `/api/courses/:id` | none |
| `GET` | `/api/courses/enrolled`, `/api/courses/instructor` | JWT |
| `POST` | `/api/courses/:id/enroll` | JWT |
| `POST` / `PUT` / `DELETE` | `/api/courses`, `/api/courses/:id` | JWT, admin |
| `GET` / `PUT` | `/api/progress`, `/api/progress/:courseId` | JWT |

`GET /` answers with a plain-text liveness message.

## Demo account

There are no demo credentials in this repository or in the frontend. Create an account on the
[live app](https://learning-platform-frontend-gray.vercel.app/register).
