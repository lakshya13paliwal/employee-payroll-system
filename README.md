💼 Employee Management & Payroll System

A full-stack Employee Management and Payroll System built using the MERN stack. This application allows organizations to manage employees, track attendance, process payroll, and generate payslips efficiently.

---

🚀 Features

🔐 Authentication

* JWT-based login system
* Login using username or phone
* Password hashing using bcrypt
* OTP-based password reset (simulated)

---

👨‍💼 Admin Features

* Add, update, delete employees
* View employee list with filters
* Track attendance
* Process monthly payroll
* Generate payslips

---

👨‍🔧 Employee Features

* View profile
* Check attendance history
* View/download payslips

---

📊 Payroll System

* Salary calculation (basic + allowances - deductions)
* Deduction based on absent days
* Monthly payroll records

---

🛠️ Tech Stack

* Frontend: React (Vite) + Tailwind CSS
* Backend: Node.js + Express.js
* Database: MongoDB (Atlas)
* Authentication: JWT + bcrypt
* PDF Generation: jsPDF

---

⚙️ Setup Instructions

1. Clone repo

git clone https://github.com/lakshya13paliwal/employee-payroll-system.git

2. Backend setup

cd server
npm install

Create `.env`:
PORT=5000
MONGO_URI=your_mongodb_url
JWT_SECRET=your_secret

Run:
npm run dev

---

3. Frontend setup

cd client
npm install
npm run dev

---

📌 Note

This project follows a production-style structure and can be deployed to platforms like Vercel or Render.

---

👨‍💻 Author

Lakshya Paliwal
