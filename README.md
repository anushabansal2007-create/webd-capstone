# ScholarEase – College Scholarship Management System

A full-stack **MERN** web application where students of a college discover scholarships, check their eligibility, apply online with documents and track the decision, while administrators publish scholarships, review applications and verify documents.

**Web Development 3 – Capstone Project**

**Stack:** MongoDB · Express.js · React 18 (Vite) · Node.js · Mongoose · JWT + bcrypt · Multer · Recharts

```
ScholarEase/
├── frontend/   React + Vite single-page app (components, pages, styles)
└── backend/    Express REST API
    ├── config/        MongoDB connection
    ├── models/        Mongoose schemas (User, Category, Scholarship, Application, Notification, Counter)
    ├── controllers/   Request handlers (one file per resource)
    ├── middleware/    JWT auth, role check, file upload, error handler
    ├── routes/        All API routes
    ├── utils/         Validation helpers and response serializers
    ├── uploads/       Uploaded documents (served only through an authenticated route)
    └── seed.js        Loads demo data into MongoDB
```

---

## A. Problem Statement

**The problem.** In most colleges, scholarship information is scattered across notice boards, PDFs and word-of-mouth. Students miss deadlines, are unsure whether they are eligible, and submit paper forms with photocopied documents. The scholarship office, in turn, tracks hundreds of applications in spreadsheets, verifies documents by hand and has no quick way to tell a student where their application stands.

**Target users.**
- *Students* of a college who want to find, compare and apply for scholarships.
- *Scholarship office / administrators* who publish scholarships, review applications and verify documents.

**Why the application is needed.** ScholarEase puts the whole workflow in one place: a searchable list of scholarships with live deadlines and eligibility hints, an online application with document upload, automatic notifications on every status change, and an admin console with search, document verification and reports. It removes paperwork, prevents duplicate or ineligible applications, and gives students transparency.

---

## B. Solution & Technology Stack

### Features implemented

**Public**
- Landing page with live statistics, closing-soon scholarships and categories
- Browse, search and filter scholarships (text, category, amount range, minimum percentage, deadline, open-only, sorting)

**Student**
- Register / login (JWT), profile with academic percentage and family income
- Personal dashboard with eligible/applied/approved counts and a status chart
- Eligibility check (profile vs. scholarship criteria) and one-click apply with required documents
- Duplicate applications blocked; eligibility is re-validated on the server
- Upload / replace documents while an application is still open
- My Applications with full status timeline, results page, notification centre

**Admin**
- Separate admin login
- Dashboard with totals, charts (status, category, monthly trend), pending queue
- Create / edit / activate / deactivate / delete scholarships
- Search and filter all applications; approve, reject or move to "Under Review" with remarks
- Verify or reject each uploaded document with a reason
- Manage students; reports on awards, categories and courses

### Technologies and how they are used

| Technology | Used for |
|---|---|
| **Node.js** | JavaScript runtime for the backend |
| **Express.js** | REST API: routing, middleware chain (auth → role check → validation → controller), central error handler |
| **MongoDB** | Document database storing users, scholarships, applications, notifications |
| **Mongoose** | Schemas, validation, indexes, references (`ref` + `populate`), embedded sub-documents, aggregation |
| **JWT (`jsonwebtoken`)** | Stateless authentication; the token carries `id` and `role` |
| **bcryptjs** | Password hashing |
| **Multer** | Multipart file upload with type/size checks and random file names |
| **React 18 + Vite** | Single-page UI, protected routes per role, forms and dashboards |
| **React Router** | Client-side routing with role-based route guards |
| **Axios** | API client with token interceptor |
| **Recharts** | Dashboard and report charts |

### Database design (MongoDB)

| Collection | Purpose | Relationships |
|---|---|---|
| `users` | Login credentials, role, and the student profile fields | – |
| `categories` | Scholarship categories | – |
| `scholarships` | Scholarship details, dates, criteria, `requiredDocuments[]` (embedded array) | `category` → `categories` (reference) |
| `applications` | One application, with its `documents[]` and status `history[]` **embedded** | `student` → `users`, `scholarship` → `scholarships` (references) |
| `notifications` | Messages shown to a user | `user` → `users`, `application` → `applications` |
| `counters` | Atomic sequence for public IDs such as `SE202600013` | – |

Design decisions:
- **Embedded** data that is always read and written together with its parent: an application's documents and status history, a scholarship's required document types, a student's profile inside the user document. This avoids joins and makes every status change a single atomic write.
- **Referenced** data that is shared or grows independently: scholarship ↔ category, application ↔ student / scholarship, notifications.
- **Indexes:** unique `email`, unique `studentId` (sparse), unique `appCode`, unique `(student, scholarship)` to block duplicate applications, plus indexes on status, deadline, amount and `(user, isRead, createdAt)`.

### Security
bcrypt password hashing · JWT authentication · role-based authorization (students get `403` on admin routes and `404` on other students' applications or documents) · server-side validation on every endpoint plus Mongoose schema validation · user input escaped before being used in regular expressions · every `:id` in a URL is checked to be a valid ObjectId · uploads limited to PDF/JPG/PNG up to 5 MB, stored under random names and streamed only through an authenticated route.

---

## C. How to Run the Application

### 1. Prerequisites
- **Node.js 18 or newer** and npm
- **MongoDB**: either MongoDB Community Server installed locally, **or** a free MongoDB Atlas cluster
- Git

### 2. Clone the repository
```bash
git clone https://github.com/<your-username>/ScholarEase.git
cd ScholarEase
```

### 3. Backend setup
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `backend/.env`:

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | API port | `5000` |
| `CLIENT_URL` | Frontend origin allowed by CORS | `http://localhost:5173` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/scholarease` |
| `COLLEGE_NAME` | College name shown across the portal | `ScholarEase College of Engineering` |
| `JWT_SECRET` | Long random secret used to sign tokens | generate one with the command below |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |

Generate a strong secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4. Database setup
**Option A – local MongoDB:** make sure the MongoDB service is running and keep `MONGO_URI=mongodb://127.0.0.1:27017/scholarease`.

**Option B – MongoDB Atlas:** create a free cluster, add a database user, allow your IP under *Network Access*, copy the connection string and paste it into `MONGO_URI` (add the database name `scholarease` before the `?`).

The database and collections are created automatically. Load the demo data:
```bash
npm run seed
```
This clears the ScholarEase collections and inserts 1 admin, 8 students, 6 categories, 10 scholarships and 12 applications in every status (with documents, history and notifications).

### 5. Run the backend
```bash
npm run dev          # development (auto-restart), or: npm start
```
The API runs at **http://localhost:5000** (health check: http://localhost:5000/api/health).

### 6. Run the frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
The app runs at **http://localhost:5173**. The Vite dev server proxies `/api` to the backend, so no extra configuration is needed. If the API is hosted elsewhere, create `frontend/.env` with `VITE_API_URL=https://your-api-host/api`.

### 7. Application URLs

| URL | Description |
|---|---|
| http://localhost:5173 | Home page |
| http://localhost:5173/login | Student login |
| http://localhost:5173/register | Student registration |
| http://localhost:5173/admin/login | Admin login |
| http://localhost:5000/api | REST API base URL |

### 8. Demo logins (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@scholarease.com | Admin@123 |
| Student | aarav.sharma@example.com | Password@123 |
| Student | priya.verma@example.com | Password@123 |
| Student | rohan.mehta@example.com | Password@123 |

---

## D. Actors / User Roles

| Actor | Who they are | Responsibilities and permissions |
|---|---|---|
| **Guest** (not logged in) | Any visitor | Can view the landing page statistics, browse and filter active scholarships, view scholarship details and categories. Can register as a student or log in. Cannot apply. |
| **Student** (`role: "student"`) | A registered student of the college | Manages their own profile; sees eligibility hints; applies for open scholarships they qualify for (once per scholarship); uploads or replaces documents on their own open applications; views their own applications, results, documents and notifications. **Cannot** see other students' data or any admin route. |
| **Admin** (`role: "admin"`) | Scholarship office staff | Full scholarship management (create, edit, activate/deactivate, delete if unused); views and searches all applications; changes application status and adds remarks; verifies or rejects documents; views and deletes students; sees dashboard statistics and reports. |

---

## E. Actor-Wise API Documentation

**Base URL:** `http://localhost:5000/api`

**Conventions**
- Protected endpoints need the header `Authorization: Bearer <JWT>` (the token is returned by the login/register endpoints).
- Request and response bodies are JSON, except endpoints marked *multipart*.
- All `:id` values are MongoDB ObjectIds (24 hex characters). An invalid id returns `404`.
- Errors always look like `{ "message": "...", "errors": { "field": "reason" } }` (`errors` only for validation problems).
- Status codes: `200/201` success · `400` bad request · `401` not logged in / session expired · `403` wrong role · `404` not found · `409` conflict (duplicate) · `413` file too large · `422` validation failed · `500` server error.

### Actor: Guest (public)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | None | Register a new student account |
| POST | `/auth/login` | None | Student login |
| POST | `/auth/admin/login` | None | Admin login |
| GET | `/scholarships` | Optional | List active scholarships (query filters below) |
| GET | `/scholarships/:id` | Optional | Scholarship details |
| GET | `/scholarships/categories` | None | Categories with scholarship counts |
| GET | `/scholarships/stats` | None | Public statistics for the landing page |
| GET | `/college` | None | College name |
| GET | `/health` | None | Health check |

**`GET /scholarships` query parameters (all optional):** `q` (text search in name/description), `category` (category id), `minAmount`, `maxAmount`, `percentage` (student's percentage; returns scholarships whose minimum is ≤ it), `deadlineBefore` (`YYYY-MM-DD`), `openOnly=1`, `sort` (`deadline` · `amount_desc` · `amount_asc` · `newest`), `limit` (max 100).

**Example – register**

`POST /auth/register`
```json
{
  "fullName": "Riya Singh",
  "studentId": "STU2026010",
  "email": "riya@example.com",
  "password": "Riya@12345",
  "confirmPassword": "Riya@12345",
  "course": "B.Tech Computer Science",
  "yearOfStudy": 2,
  "mobile": "9876543210"
}
```
Response `201`:
```json
{
  "token": "<jwt>",
  "user": { "id": "665f1c2e9b1d4a0012ab34cd", "role": "student", "email": "riya@example.com", "name": "Riya Singh" }
}
```

**Example – login**

`POST /auth/login`
```json
{ "email": "aarav.sharma@example.com", "password": "Password@123" }
```
Response `200`:
```json
{
  "token": "<jwt>",
  "user": { "id": "665f1c2e9b1d4a0012ab34ce", "role": "student", "email": "aarav.sharma@example.com", "name": "Aarav Sharma" }
}
```
Wrong credentials → `401 { "message": "Incorrect email or password" }`.

**Example – list scholarships**

`GET /scholarships?openOnly=1&sort=amount_desc&limit=2`

Response `200`:
```json
[
  {
    "id": "665f1c2e9b1d4a0012ab3501",
    "name": "Dean's Research Fellowship",
    "description": "Supports students working on research projects...",
    "category_id": "665f1c2e9b1d4a0012ab34f6",
    "category": "Research & Innovation",
    "amount": 120000,
    "eligibility_criteria": "Minimum 80% aggregate. Must submit a research brief...",
    "min_percentage": 80,
    "max_family_income": 1500000,
    "start_date": "2026-09-01",
    "deadline": "2027-02-28",
    "is_active": true,
    "status": "Open",
    "days_left": 86,
    "required_documents": ["college_id", "identity_proof", "marksheet"],
    "application_count": 2
  }
]
```
When a student is logged in, each item also contains `has_applied` (boolean) and `eligible` (`true`/`false`, or `null` if the profile is incomplete).

### Actor: Student

All endpoints below require a valid JWT with `role: "student"`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/auth/me` | Current logged-in user |
| GET | `/students/me` | View own profile |
| PUT | `/students/me` | Update own profile |
| GET | `/students/me/dashboard` | Dashboard statistics, recent applications, closing-soon list |
| POST | `/applications` | Submit an application *(multipart/form-data)* |
| GET | `/applications/mine` | List own applications |
| GET | `/applications/:id` | Details of own application (documents, status history) |
| POST | `/applications/:id/documents` | Upload / replace one document *(multipart)* |
| GET | `/documents/:id/file` | Download one of own documents |
| GET | `/notifications` | List own notifications (latest 100) |
| GET | `/notifications/unread-count` | Number of unread notifications |
| PATCH | `/notifications/:id/read` | Mark one notification as read |
| PATCH | `/notifications/read-all` | Mark all as read |

**Example – update profile**

`PUT /students/me`
```json
{
  "fullName": "Riya Singh",
  "course": "B.Tech Computer Science",
  "yearOfStudy": 2,
  "mobile": "9876543210",
  "academicPercentage": 84.5,
  "annualFamilyIncome": 450000
}
```
Response `200`:
```json
{ "message": "Profile updated" }
```

**Example – submit an application**

`POST /applications` (`multipart/form-data`)

| Field | Value |
|---|---|
| `scholarshipId` | `665f1c2e9b1d4a0012ab3501` |
| `currentPercentage` | `84.5` |
| `annualIncome` | `450000` |
| `reason` | `I want to continue my research work without financial stress.` (min 20 characters) |
| `previousRecords` | *(optional text)* |
| `college_id`, `marksheet`, `identity_proof`, … | one file per document type the scholarship requires (PDF / JPG / PNG, max 5 MB) |

Response `201`:
```json
{
  "id": "665f2a7d9b1d4a0012ab3a10",
  "applicationId": "SE202600013",
  "status": "Pending",
  "message": "Application submitted successfully"
}
```
Possible errors: `400` scholarship not open · `409` already applied · `422` below minimum percentage / income too high / missing document / reason too short.

**Example – view own applications**

`GET /applications/mine`

Response `200`:
```json
[
  {
    "id": "665f2a7d9b1d4a0012ab3a10",
    "app_code": "SE202600013",
    "status": "Pending",
    "admin_remarks": null,
    "submitted_at": "2026-12-04T09:30:12.000Z",
    "updated_at": "2026-12-04T09:30:12.000Z",
    "scholarship_id": "665f1c2e9b1d4a0012ab3501",
    "scholarship_name": "Dean's Research Fellowship",
    "amount": 120000
  }
]
```

**Example – upload / replace a document**

`POST /applications/:id/documents` (`multipart/form-data`): `docType` = `marksheet`, `file` = *(PDF/JPG/PNG)*

Response `201`:
```json
{ "message": "Document uploaded" }
```
Only allowed while the application is `Pending` or `Under Review`; replacing a document resets its verification to `Pending`.

### Actor: Admin

All endpoints below require a valid JWT with `role: "admin"`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/scholarships?all=1` | List all scholarships including inactive ones |
| GET | `/scholarships/:id` | View any scholarship (including inactive) |
| POST | `/scholarships` | Create a scholarship |
| PUT | `/scholarships/:id` | Update a scholarship |
| PATCH | `/scholarships/:id/toggle` | Activate / deactivate |
| DELETE | `/scholarships/:id` | Delete (only if it has no applications) |
| GET | `/applications` | List / search applications (`q`, `status`, `scholarshipId`) |
| GET | `/applications/:id` | Full details of any application |
| PATCH | `/applications/:id/status` | Change status and/or add remarks |
| GET | `/documents` | List documents (`status` = Pending/Verified/Rejected, `q`) |
| GET | `/documents/:id/file` | View any uploaded document |
| PATCH | `/documents/:id/verify` | Verify or reject a document |
| GET | `/admin/stats` | Dashboard statistics and chart data |
| GET | `/admin/students` | List / search students (`q`) |
| DELETE | `/admin/students/:id` | Delete a student with their applications, files and notifications |
| GET | `/admin/reports` | Reports: awards, top scholarships, by category, by course, documents |

**Example – create a scholarship**

`POST /scholarships`
```json
{
  "name": "Robotics Club Grant",
  "description": "Funding for members building robots for national competitions.",
  "categoryId": "665f1c2e9b1d4a0012ab34f6",
  "amount": 50000,
  "eligibilityCriteria": "Minimum 70% aggregate and active club membership.",
  "minPercentage": 70,
  "maxFamilyIncome": 1000000,
  "startDate": "2026-12-10",
  "deadline": "2027-03-31",
  "isActive": true,
  "requiredDocuments": ["college_id", "marksheet", "identity_proof"]
}
```
Response `201`:
```json
{ "id": "665f3b8e9b1d4a0012ab3b20", "message": "Scholarship created" }
```
`409` if a scholarship with the same name exists · `422` for invalid fields (e.g. deadline before start date).

**Example – approve / reject an application**

`PATCH /applications/:id/status`
```json
{ "status": "Approved", "remarks": "Strong proposal. Fellowship granted." }
```
Response `200`:
```json
{ "message": "Application marked Approved", "status": "Approved" }
```
`status` may be `Under Review`, `Approved` or `Rejected`; remarks are **required** when rejecting. Every change is appended to the application's history and the student is notified.

**Example – verify a document**

`PATCH /documents/:id/verify`
```json
{ "status": "Rejected", "remarks": "Scan is blurry, please upload a clearer copy." }
```
Response `200`:
```json
{ "message": "Document rejected" }
```
A rejected document also sends a notification to the student.

**Example – dashboard statistics**

`GET /admin/stats` → `200`
```json
{
  "totals": { "students": 8, "scholarships": 10, "applications": 12, "pending": 3, "under_review": 2, "approved": 5, "rejected": 2, "docs_pending": 21 },
  "pendingQueue": [ { "id": "...", "app_code": "SE202600005", "full_name": "Rohan Mehta", "scholarship_name": "Need First Education Grant", "amount": 50000, "submitted_at": "2026-11-15T10:05:00.000Z", "student_id": "STU2024003" } ],
  "pendingScholarships": [ { "id": "...", "name": "College Merit Excellence Award", "deadline": "2027-01-31", "pending": 1, "under_review": 0 } ],
  "byStatus": [ { "name": "Pending", "value": 3 }, { "name": "Under Review", "value": 2 } ],
  "byCategory": [ { "name": "Merit-Based", "value": 2 } ],
  "monthly": [ { "month": "2026-11", "total": 4, "approved": 0, "rejected": 0 } ],
  "recent": [ { "id": "...", "app_code": "SE202600009", "status": "Pending", "full_name": "Sneha Kapoor", "scholarship_name": "Sports Excellence Scholarship", "submitted_at": "2026-11-20T08:50:00.000Z" } ]
}
```

---

## Notes
- The JWT is kept in `localStorage` (session only). All real data lives in MongoDB; uploaded files are stored in `backend/uploads/` (`sample-document.pdf` backs the demo records).
- Scholarship `status` (Open / Upcoming / Closed / Inactive) and `days_left` are computed from the dates on every request, never stored.
- Eligible-scholarship counts use the percentage and income saved in the student's profile; applying re-checks both on the server.
- Deployment: backend on any Node host (Render, Railway) with `MONGO_URI` pointing to Atlas; frontend on Vercel with `VITE_API_URL` set to the backend's `/api` URL and `CLIENT_URL` on the backend set to the frontend's origin.
