import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, employeesTable } from "@workspace/db";
import { eq, ilike, and, sql } from "drizzle-orm";
import { authenticate, requireAdmin } from "../middlewares/auth.js";

const router = Router();

// Helper to generate EMP ID
async function generateEmpId(): Promise<string> {
  const result = await db.select({ count: sql<number>`count(*)` }).from(employeesTable);
  const count = Number(result[0]?.count || 0) + 1;
  return `EMP${String(count).padStart(3, "0")}`;
}

// Get my profile (employee)
router.get("/me", authenticate, async (req, res) => {
  try {
    const results = await db.select({
      id: employeesTable.id,
      userId: employeesTable.userId,
      empId: employeesTable.empId,
      fullName: employeesTable.fullName,
      department: employeesTable.department,
      designation: employeesTable.designation,
      basicSalary: employeesTable.basicSalary,
      allowances: employeesTable.allowances,
      deductions: employeesTable.deductions,
      joiningDate: employeesTable.joiningDate,
      bankAccount: employeesTable.bankAccount,
      ifsc: employeesTable.ifsc,
      createdAt: employeesTable.createdAt,
      username: usersTable.username,
      phone: usersTable.phone,
    })
      .from(employeesTable)
      .innerJoin(usersTable, eq(employeesTable.userId, usersTable.id))
      .where(eq(employeesTable.userId, req.user!.userId))
      .limit(1);

    if (results.length === 0) {
      res.status(404).json({ error: "Employee profile not found" });
      return;
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Get my profile error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// List employees (admin only)
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const search = req.query["search"] as string;
    const department = req.query["department"] as string;
    const page = Math.max(1, parseInt(req.query["page"] as string) || 1);
    const limit = Math.min(100, parseInt(req.query["limit"] as string) || 10);
    const offset = (page - 1) * limit;

    const conditions = [];
    if (search) {
      conditions.push(ilike(employeesTable.fullName, `%${search}%`));
    }
    if (department) {
      conditions.push(eq(employeesTable.department, department));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [employees, countResult] = await Promise.all([
      db.select({
        id: employeesTable.id,
        userId: employeesTable.userId,
        empId: employeesTable.empId,
        fullName: employeesTable.fullName,
        department: employeesTable.department,
        designation: employeesTable.designation,
        basicSalary: employeesTable.basicSalary,
        allowances: employeesTable.allowances,
        deductions: employeesTable.deductions,
        joiningDate: employeesTable.joiningDate,
        bankAccount: employeesTable.bankAccount,
        ifsc: employeesTable.ifsc,
        createdAt: employeesTable.createdAt,
        username: usersTable.username,
        phone: usersTable.phone,
      })
        .from(employeesTable)
        .innerJoin(usersTable, eq(employeesTable.userId, usersTable.id))
        .where(whereClause)
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` })
        .from(employeesTable)
        .where(whereClause),
    ]);

    res.json({
      employees,
      total: Number(countResult[0]?.count || 0),
      page,
      limit,
    });
  } catch (err) {
    console.error("List employees error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create employee (admin only)
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const { username, phone, password, fullName, department, designation, basicSalary, allowances, deductions, joiningDate, bankAccount, ifsc } = req.body;

    if (!username || !phone || !password || !fullName || !department || !designation || !basicSalary || !joiningDate) {
      res.status(400).json({ error: "Required fields: username, phone, password, fullName, department, designation, basicSalary, joiningDate" });
      return;
    }

    if (!/^\+91[0-9]{10}$/.test(phone)) {
      res.status(400).json({ error: "Phone must be in +91XXXXXXXXXX format" });
      return;
    }

    const empId = await generateEmpId();

    // Check if user already exists (self-registered)
    const existingUsers = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
    let user = existingUsers[0];

    if (user) {
      // Check if they already have an employee record
      const existingEmp = await db.select().from(employeesTable).where(eq(employeesTable.userId, user.id)).limit(1);
      if (existingEmp[0]) {
        res.status(400).json({ error: "An employee record already exists for this username" });
        return;
      }
      // Update their phone if provided and role to employee
      await db.update(usersTable).set({ phone, role: "employee" }).where(eq(usersTable.id, user.id));
    } else {
      // Create new user account
      const hashed = await bcrypt.hash(password, 12);
      const [newUser] = await db.insert(usersTable).values({
        username,
        phone,
        password: hashed,
        role: "employee",
      }).returning();
      user = newUser!;
    }

    const [employee] = await db.insert(employeesTable).values({
      userId: user.id,
      empId,
      fullName,
      department,
      designation,
      basicSalary: String(basicSalary),
      allowances: String(allowances || 0),
      deductions: String(deductions || 0),
      joiningDate,
      bankAccount: bankAccount || null,
      ifsc: ifsc || null,
    }).returning();

    res.status(201).json({
      ...employee,
      username: user.username,
      phone: user.phone,
    });
  } catch (err: any) {
    const pgCode = err.code ?? err.cause?.code;
    if (pgCode === "23505") {
      res.status(400).json({ error: "Username or phone already exists" });
      return;
    }
    console.error("Create employee error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get employee by ID
router.get("/:id", authenticate, async (req, res) => {
  try {
    const id = parseInt(req.params["id"] || "");
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const results = await db.select({
      id: employeesTable.id,
      userId: employeesTable.userId,
      empId: employeesTable.empId,
      fullName: employeesTable.fullName,
      department: employeesTable.department,
      designation: employeesTable.designation,
      basicSalary: employeesTable.basicSalary,
      allowances: employeesTable.allowances,
      deductions: employeesTable.deductions,
      joiningDate: employeesTable.joiningDate,
      bankAccount: employeesTable.bankAccount,
      ifsc: employeesTable.ifsc,
      createdAt: employeesTable.createdAt,
      username: usersTable.username,
      phone: usersTable.phone,
    })
      .from(employeesTable)
      .innerJoin(usersTable, eq(employeesTable.userId, usersTable.id))
      .where(eq(employeesTable.id, id))
      .limit(1);

    if (results.length === 0) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }

    // Non-admin can only view own profile
    if (req.user!.role !== "admin" && results[0]!.userId !== req.user!.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Get employee error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update employee (admin only)
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params["id"] || "");
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const { fullName, department, designation, basicSalary, allowances, deductions, joiningDate, bankAccount, ifsc } = req.body;

    const updateData: Record<string, any> = {};
    if (fullName !== undefined) updateData["fullName"] = fullName;
    if (department !== undefined) updateData["department"] = department;
    if (designation !== undefined) updateData["designation"] = designation;
    if (basicSalary !== undefined) updateData["basicSalary"] = String(basicSalary);
    if (allowances !== undefined) updateData["allowances"] = String(allowances);
    if (deductions !== undefined) updateData["deductions"] = String(deductions);
    if (joiningDate !== undefined) updateData["joiningDate"] = joiningDate;
    if (bankAccount !== undefined) updateData["bankAccount"] = bankAccount;
    if (ifsc !== undefined) updateData["ifsc"] = ifsc;

    const [updated] = await db.update(employeesTable)
      .set(updateData)
      .where(eq(employeesTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }

    const [user] = await db.select({ username: usersTable.username, phone: usersTable.phone })
      .from(usersTable)
      .where(eq(usersTable.id, updated.userId))
      .limit(1);

    res.json({ ...updated, username: user?.username, phone: user?.phone });
  } catch (err) {
    console.error("Update employee error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete employee (admin only)
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params["id"] || "");
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const [employee] = await db.select().from(employeesTable).where(eq(employeesTable.id, id)).limit(1);
    if (!employee) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }

    await db.delete(employeesTable).where(eq(employeesTable.id, id));
    await db.delete(usersTable).where(eq(usersTable.id, employee.userId));

    res.json({ message: "Employee deleted successfully" });
  } catch (err) {
    console.error("Delete employee error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
