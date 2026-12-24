# IntervIQ AI — Full Stack AI Mock Interview Platform

A complete, modern, responsive full-stack SaaS web application built with **React.js + Bootstrap 5**, **Node.js + Express.js**, **MySQL (XAMPP / MySQL 8+)**, and live **Gemini API / OpenAI API** integration.

---

## Project Folder Structure

```text
ai-mock-interview/
├── database/
│   └── schema.sql                # Complete MySQL relational schema (7 tables + FKs + constraints)
├── backend/
│   ├── config/
│   │   ├── env.js                # Centralized dotenv loader & AI configuration checker
│   │   └── db.js                 # mysql2/promise connection pool & ping helper
│   ├── controllers/
│   │   ├── authController.js     # Register, login, forgot/reset password, profile, change password
│   │   ├── dashboardController.js# User KPI stats, score trends, category averages, recent history
│   │   ├── interviewController.js# Interview creation, AI answer evaluation, follow-ups, report
│   │   └── adminController.js    # Platform analytics, user management, interview management
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification & RBAC role authorization
│   │   ├── errorMiddleware.js    # AppError class, 404 handler, safe global error handler
│   │   └── validateMiddleware.js # Email, password strength, and numeric ID validators
│   ├── models/
│   │   ├── userModel.js          # Parameterized SQL queries for users & roles
│   │   ├── interviewModel.js     # Queries for interviews, questions, answers, evaluations
│   │   └── reportModel.js        # Queries for final interview_reports
│   ├── routes/
│   │   ├── authRoutes.js         # /api/auth endpoints (with rate limiting)
│   │   ├── dashboardRoutes.js    # /api/dashboard endpoints
│   │   ├── interviewRoutes.js    # /api/interviews endpoints
│   │   └── adminRoutes.js        # /api/admin endpoints (admin role only)
│   ├── services/
│   │   ├── aiService.js          # Live Gemini / OpenAI REST integration (no hardcoded responses)
│   │   └── emailService.js       # Nodemailer password reset mailer (+ dev console fallback)
│   ├── utils/
│   │   ├── constants.js          # Roles, categories, levels, readiness calculation
│   │   ├── jsonUtils.js          # Safe JSON parsing, score clamping, array sanitizers
│   │   └── seedAdmin.js          # CLI script to create/promote an admin from .env
│   ├── uploads/                  # Reserved for future file uploads
│   ├── .env                      # Local backend environment variables
│   ├── .env.example              # Safe template of required env vars
│   ├── package.json
│   └── server.js                 # Express app entry point, security middleware & /api/health
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   │   └── styles.css        # Premium SaaS light/dark theme tokens & Bootstrap refinements
    │   ├── components/
    │   │   ├── EmptyState.jsx        # Reusable empty-data card
    │   │   ├── EvaluationPanel.jsx   # Rich per-answer AI feedback & score breakdown UI
    │   │   ├── LoadingSpinner.jsx    # Consistent loading indicator
    │   │   ├── ScoreProgressBar.jsx  # Color-coded score bar (0–100)
    │   │   └── StatCard.jsx          # Reusable dashboard KPI card
    │   ├── context/
    │   │   ├── AuthContext.jsx       # JWT session state, login/register/logout, auto-verify
    │   │   ├── ConfirmContext.jsx    # Promise-based Bootstrap confirmation modal dialog
    │   │   ├── ThemeContext.jsx      # Light & Dark mode switcher persisted in localStorage
    │   │   └── ToastContext.jsx      # Global toast notification stack
    │   ├── hooks/
    │   │   └── useSpeechRecognition.js # Web Speech API voice-to-text hook
    │   ├── layouts/
    │   │   ├── AuthLayout.jsx        # Clean centered layout for login/register/reset pages
    │   │   └── DashboardLayout.jsx   # Responsive sidebar + sticky navbar app shell
    │   ├── pages/
    │   │   ├── LandingPage.jsx       # Public product overview page
    │   │   ├── LoginPage.jsx         # Login form with validation
    │   │   ├── RegisterPage.jsx      # Registration form with password rules
    │   │   ├── ForgotPasswordPage.jsx# Forgot password request page
    │   │   ├── ResetPasswordPage.jsx # Token-based password reset page
    │   │   ├── DashboardPage.jsx     # User KPIs, Chart.js analytics & recent history
    │   │   ├── StartInterviewPage.jsx# Job role, experience, category, difficulty, count setup
    │   │   ├── InterviewRoomPage.jsx # One-question-at-a-time room, timer, voice, live eval
    │   │   ├── ReportPage.jsx        # Final performance report + PDF download
    │   │   ├── HistoryPage.jsx       # Searchable, filterable interview history & delete
    │   │   ├── ProfilePage.jsx       # Edit profile & change password
    │   │   ├── AdminDashboardPage.jsx# Admin analytics, user RBAC & interview management
    │   │   └── NotFoundPage.jsx      # 404 page
    │   ├── routes/
    │   │   ├── AdminRoute.jsx        # Admin-only RBAC route guard
    │   │   └── ProtectedRoute.jsx    # Auth-required route guard
    │   ├── services/
    │   │   ├── api.js                # Axios instance with JWT interceptor
    │   │   ├── authService.js        # Auth API wrapper
    │   │   ├── dashboardService.js   # Dashboard & health API wrapper
    │   │   ├── interviewService.js   # Interview lifecycle API wrapper
    │   │   ├── adminService.js       # Admin API wrapper
    │   │   ├── constants.js          # Shared options, formatters, error extractor
    │   │   └── pdfExport.js          # Client-side jsPDF + autoTable report generator
    │   ├── App.jsx                   # React Router route definitions
    │   └── main.jsx                  # React root + Bootstrap & provider mounts
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Setup Instructions

### 1. Database Setup (MySQL / XAMPP)

1. Start **MySQL** (via XAMPP Control Panel or your local MySQL 8.0+ service).
2. Import [`database/schema.sql`](./database/schema.sql):
   - In **phpMyAdmin**: create/import `database/schema.sql`.
   - Or via CLI:
     ```bash
     mysql -u root -p < database/schema.sql
     ```
This creates the `ai_mock_interview` database and all 7 relational tables:
`roles`, `users`, `interviews`, `interview_questions`, `user_answers`, `answer_evaluations`, and `interview_reports`.

### 2. Configure Backend Environment (`backend/.env`)

Update `backend/.env` with your MySQL credentials and AI API key:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=ai_mock_interview

AI_PROVIDER=gemini          # or openai
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.0-flash

# Or if using OpenAI:
# AI_PROVIDER=openai
# OPENAI_API_KEY=your_key_here
# OPENAI_MODEL=gpt-4o-mini
```

> **Note:** No AI responses are hardcoded. Starting an interview requires a valid `GEMINI_API_KEY` or `OPENAI_API_KEY` in `backend/.env`.

### 3. Install Dependencies

On Windows PowerShell (if `npm.ps1` is blocked by execution policy), use `npm.cmd`:

```powershell
cd backend
npm.cmd install

cd ..\frontend
npm.cmd install
```

### 4. Create an Admin Account (Optional)

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run:

```powershell
cd backend
npm.cmd run seed:admin
```

You can also promote any registered user directly in SQL:

```sql
UPDATE users
SET role_id = (SELECT id FROM roles WHERE name = 'admin' LIMIT 1)
WHERE email = 'you@example.com';
```

### 5. Run the Application

Terminal 1 (Backend API on `http://localhost:5000`):
```powershell
cd backend
npm.cmd run dev
```

Terminal 2 (Frontend Vite dev server on `http://localhost:5173`):
```powershell
cd frontend
npm.cmd run dev
```

Verify backend connectivity anytime at: `http://localhost:5000/api/health`.

---

## REST API Summary

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Database & AI config status |
| `POST` | `/api/auth/register` | Public | Register candidate account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `POST` | `/api/auth/forgot-password` | Public | Send password reset link |
| `POST` | `/api/auth/reset-password` | Public | Reset password with token |
| `POST` | `/api/auth/logout` | Public | Logout confirmation |
| `GET` | `/api/auth/me` | User | Get current authenticated profile |
| `PUT` | `/api/auth/profile` | User | Update profile info |
| `PUT` | `/api/auth/change-password` | User | Change password |
| `GET` | `/api/dashboard/stats` | User | KPIs, trend, category averages, recent history |
| `POST` | `/api/interviews` | User | Create interview & generate Question 1 via AI |
| `GET` | `/api/interviews` | User | Paginated & filtered user interview history |
| `GET` | `/api/interviews/:id` | Owner/Admin | Fetch interview questions & submitted feedback |
| `POST` | `/api/interviews/:id/questions/:questionId/answer` | Owner | Save answer, evaluate with AI, generate next/follow-up question |
| `PUT` | `/api/interviews/:id/progress` | Owner | Save timer & active question index |
| `POST` | `/api/interviews/:id/complete` | Owner | Generate & store final AI performance report |
| `GET` | `/api/interviews/:id/report` | Owner/Admin | Fetch final report & question-wise evaluations |
| `DELETE` | `/api/interviews/:id` | Owner/Admin | Delete interview & cascaded records |
| `GET` | `/api/admin/stats` | Admin | Platform-wide KPIs & chart analytics |
| `GET` | `/api/admin/users` | Admin | List & search users |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Enable/disable user account |
| `PATCH` | `/api/admin/users/:id/role` | Admin | Switch role (`user` / `admin`) |
| `DELETE` | `/api/admin/users/:id` | Admin | Delete user & cascaded interviews |
| `GET` | `/api/admin/interviews` | Admin | List & search all platform interviews |
| `DELETE` | `/api/admin/interviews/:id` | Admin | Delete any interview |
