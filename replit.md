# Employee Management + Payroll System (PaySphere)

## Overview

A complete, production-style Employee Management and Payroll System built with a modern full-stack architecture.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS (artifacts/emp-payroll)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM (lib/db)
- **Auth**: JWT (httpOnly cookies) + bcrypt
- **Validation**: Zod (zod/v4), drizzle-zod
- **PDF Generation**: pdf-lib
- **API codegen**: Orval (from OpenAPI spec)

## Credentials (Pre-seeded)

- **Admin**: username `admin`, password `Admin@123`
- **Employee**: username `john.doe`, password `Emp@123`

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080, path /api)
│   └── emp-payroll/        # React frontend (port 24645, path /)
├── lib/
│   ├── api-spec/           # OpenAPI 3.1 spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           ├── users.ts         # User + OTP tables
│           ├── employees.ts     # Employee table
│           ├── attendance.ts    # Attendance table
│           └── payroll.ts       # Payroll table
```

## Database Models

- **users**: id, username, phone, password(hashed), role(admin|employee), createdAt
- **employees**: id, userId(FK), empId(auto EMP001), fullName, department, designation, basicSalary, allowances, deductions, joiningDate, bankAccount, ifsc
- **attendance**: id, employeeId(FK), date, status(present|absent|half|leave), checkIn, checkOut
- **payroll**: id, employeeId(FK), monthYear(YYYY-MM), basic, allowances, deductions, absentDays, halfDays, netSalary, status(pending|processed)
- **otp_codes**: id, phone, otp, expiresAt (for forgot password flow)

## Key Features

- JWT authentication with httpOnly cookies
- Bcrypt password hashing
- OTP-based forgot password (console.log simulation, ready for Twilio/MSG91/Fast2SMS)
- Admin dashboard: Employee CRUD, attendance management, payroll processing, PDF payslip generation
- Employee dashboard: View profile, attendance history, download payslips
- Indian phone format (+91XXXXXXXXXX)
- PDF payslips using pdf-lib

## API Endpoints

- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login (username or phone)
- `POST /api/auth/logout` — Logout
- `GET /api/auth/me` — Current user
- `POST /api/auth/forgot-password` — Send OTP
- `POST /api/auth/verify-otp` — Verify OTP + reset password
- `GET/POST /api/employees` — List/Create employees (admin)
- `GET /api/employees/me` — My profile (employee)
- `GET/PUT/DELETE /api/employees/:id` — Get/Update/Delete employee
- `GET/POST /api/attendance` — List/Mark attendance
- `PUT /api/attendance/:id` — Update attendance
- `GET /api/attendance/summary` — Attendance summary by month
- `GET/POST /api/payroll` — List/Process payroll (admin)
- `GET /api/payroll/my` — My payroll (employee)
- `GET /api/payroll/:id/payslip` — Download payslip PDF

## OTP Integration (Placeholder)

The forgot-password flow logs OTP to console. To integrate a real SMS provider, see `artifacts/api-server/src/routes/auth.ts` — the integration code is commented in with env var references for:
- `TWILIO_SID`, `TWILIO_AUTH_TOKEN`
- `MSG91_KEY`
- `F2S_KEY` (Fast2SMS)

## Payroll Calculation

`Net Salary = Basic + Allowances - Deductions - (Absent Days × Per Day Salary) - (Half Days × Per Day Salary / 2)`
