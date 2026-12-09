# How the Learning Platform backend works

An Express 4 API written in TypeScript, compiled with `tsc` to `dist/` and run with Node on Render. Data lives
in MongoDB through Mongoose. The browser app is a separate Next.js project on Vercel
([learning_platform_frontend](https://github.com/Adityakumarjha087/learning_platform_frontend)).

## Architecture

```mermaid
flowchart LR
  FE["Next.js frontend<br/>(Vercel)"] -- "HTTPS + Bearer JWT<br/>CORS: frontend origin only" --> APP

  subgraph Render
    APP["src/app.ts<br/>express.json, cors"]
    MW["middleware<br/>protect / restrictTo / checkDbConnection"]
    R["routes/*"]
    C["controllers/*"]
    ERR["errorHandler"]
    UP[("uploads/ (local disk)")]
  end

  DB[("MongoDB")]

  APP --> R --> MW --> C
  C --> DB
  C -- "multer" --> UP
  C -. "AppError" .-> ERR
```

### Request flow

1. `src/app.ts` loads `.env`, enables JSON bodies and CORS for `https://learning-platform-frontend-gray.vercel.app`,
   mounts the routers and finally `errorHandler`. It connects to `MONGODB_URI` and listens on `PORT`.
2. A router matches the path. Course routes first run `checkDbConnection` (503 while Mongo is not connected).
3. `protect` reads `Authorization: Bearer <jwt>`, verifies it with `JWT_SECRET` and loads the user into
   `req.user`. `restrictTo('admin')` then checks the role.
4. The controller queries Mongoose. Course reads are cached in memory with `node-cache` and invalidated on writes.
5. Errors are thrown as `AppError(message, status)` and turned into JSON by `errorHandler`.

## Main components

| Path | Responsibility |
| --- | --- |
| `src/app.ts` | Express app, CORS, router mounting, Mongo connection, listen |
| `src/routes/authRoutes.ts` → `controllers/authController.ts` | Register, login, create admin (needs `ADMIN_SIGNUP_AUTH_TOKEN`), current user. JWTs expire after 30 days |
| `src/routes/courseRoutes.ts` → `controllers/courseController.ts` | Course list/detail (public), enrolled and instructor lists, enroll, admin create/update/delete |
| `src/routes/progressRoutes.ts` → `controllers/progressController.ts` | Read and upsert a learner's progress per course |
| `src/routes/sectionRoutes.ts`, `unitRoutes.ts`, `chapterRoutes.ts`, `questionRoutes.ts` | Nested course content editing (mounted under `/api/sections`, `/api/units`, `/api/chapters`, `/api/questions`) |
| `src/routes/uploadRoutes.ts` → `controllers/uploadController.ts` | Audio / image upload with multer to `uploads/` |
| `src/routes/userRoutes.ts` → `controllers/userController.ts` | Profile and user course lists |
| `src/middlewares/auth.ts`, `src/middleware/auth.ts` | Two JWT middlewares (`protect`/`restrictTo`, and `protect`/`authenticateToken`) used by different routers |
| `src/middlewares/errorHandler.ts` | `AppError` and the JSON error handler |
| `src/middlewares/dbCheck.ts` | Rejects requests while Mongo is disconnected |

## Data model (MongoDB)

- **User**: `name`, `email` (unique), `password` (bcrypt hash, `select: false`), `role`
  (`student`, `instructor`, `admin`, `learner`; registration creates `learner`), `profile`, `enrolledCourses`,
  `createdCourses`, embedded `progress`. A pre-save hook hashes the password only when it changes.
- **Course**: `title`, `description`, `instructor` (User), `enrolledStudents` (Users) and embedded
  `sections → units → chapters → questions`. A question has `type`, `question`, `options`, `correctAnswer`
  (excluded from `GET /api/courses/:id`), `points` and optional `media`.
- **Progress**: `user`, `course`, current section/unit/chapter, `completedChapters`, `quizScores`, `lastAccessedAt`.
- `Section`, `Unit`, `Chapter`, `Question` models also exist as standalone collections.

## External services

- MongoDB (connection string in `MONGODB_URI`).
- Render web service `learning_platform_backend` (build `npm install && npm run build`, start `node dist/app.js`).
- Uploaded files are written to the instance's local disk, which Render does not persist across deploys.

## Local setup

```bash
npm ci
# .env: MONGODB_URI, JWT_SECRET, ADMIN_SIGNUP_AUTH_TOKEN, PORT
npm run dev     # http://localhost:5000
```

CORS only allows the production frontend origin; to use a local frontend, add its origin in `src/app.ts`.

## Tests

```bash
npm test        # node:test via ts-node
```

The tests need no database: they run the User model's pre-save hook directly and check the middleware order on
the course routes. `npx tsc --noEmit` type-checks the sources.

## Deployment

Render auto-deploys every push to `main`. `node_modules` and `dist` are not committed; Render installs and
compiles on each deploy. Health check: `GET /` returns `i am live and wokring`, and `GET /api/courses` is a
read-only request that confirms the database connection.

## Environment variables

Names only:

- `MONGODB_URI`
- `JWT_SECRET`
- `ADMIN_SIGNUP_AUTH_TOKEN`
- `PORT`
