import { Router } from "express";
import { db } from "@workspace/db";
import { attendanceTable, employeesTable, usersTable } from "@workspace/db";
import { eq, and, sql, gte, lte } from "drizzle-orm";
import { authenticate, requireAdmin } from "../middlewares/auth.js";

const router = Router();

// Get attendance summary
router.get("/summary", authenticate, async (req, res) => {
  try {
    const month = req.query["month"] as string;
    let employeeId = req.query["employeeId"] ? parseInt(req.query["employeeId"] as string) : undefined;

    if (!month) {
      res.status(400).json({ error: "month (YYYY-MM) is required" });
      return;
    }

    // Employees can only see own summary
    if (req.user!.role === "employee") {
      const [emp] = await db.select().from(employeesTable)
        .where(eq(employeesTable.userId, req.user!.userId)).limit(1);
      if (!emp) { res.status(404).json({ error: "Employee not found" }); return; }
      employeeId = emp.id;
    }

    const startDate = `${month}-01`;
    const [year, mon] = month.split("-").map(Number);
    const endDate = `${year}-${String(mon).padStart(2, "0")}-${new Date(year!, mon!, 0).getDate()}`;

    const conditions: any[] = [
      gte(attendanceTable.date, startDate),
      lte(attendanceTable.date, endDate),
    ];
    if (employeeId) conditions.push(eq(attendanceTable.employeeId, employeeId));

    const records = await db.select().from(attendanceTable).where(and(...conditions));

    const summary = {
      employeeId: employeeId || 0,
      month,
      present: records.filter(r => r.status === "present").length,
      absent: records.filter(r => r.status === "absent").length,
      half: records.filter(r => r.status === "half").length,
      leave: records.filter(r => r.status === "leave").length,
      total: records.length,
    };

    res.json(summary);
  } catch (err) {
    console.error("Attendance summary error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// List attendance
router.get("/", authenticate, async (req, res) => {
  try {
    let employeeId = req.query["employeeId"] ? parseInt(req.query["employeeId"] as string) : undefined;
    const month = req.query["month"] as string;
    const page = Math.max(1, parseInt(req.query["page"] as string) || 1);
    const limit = Math.min(200, parseInt(req.query["limit"] as string) || 50);
    const offset = (page - 1) * limit;

    // Employees can only see own attendance
    if (req.user!.role === "employee") {
      const [emp] = await db.select().from(employeesTable)
        .where(eq(employeesTable.userId, req.user!.userId)).limit(1);
      if (!emp) { res.status(404).json({ error: "Employee not found" }); return; }
      employeeId = emp.id;
    }

    const conditions: any[] = [];
    if (employeeId) conditions.push(eq(attendanceTable.employeeId, employeeId));

    if (month) {
      const startDate = `${month}-01`;
      const [year, mon] = month.split("-").map(Number);
      const endDate = `${year}-${String(mon).padStart(2, "0")}-${new Date(year!, mon!, 0).getDate()}`;
      conditions.push(gte(attendanceTable.date, startDate));
      conditions.push(lte(attendanceTable.date, endDate));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [records, countResult] = await Promise.all([
      db.select({
        id: attendanceTable.id,
        employeeId: attendanceTable.employeeId,
        date: attendanceTable.date,
        status: attendanceTable.status,
        checkIn: attendanceTable.checkIn,
        checkOut: attendanceTable.checkOut,
        employeeName: employeesTable.fullName,
        empId: employeesTable.empId,
      })
        .from(attendanceTable)
        .innerJoin(employeesTable, eq(attendanceTable.employeeId, employeesTable.id))
        .where(whereClause)
        .orderBy(sql`${attendanceTable.date} DESC`)
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` })
        .from(attendanceTable)
        .where(whereClause),
    ]);

    res.json({
      attendance: records,
      total: Number(countResult[0]?.count || 0),
      page,
      limit,
    });
  } catch (err) {
    console.error("List attendance error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Mark attendance (admin only)
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const { employeeId, date, status, checkIn, checkOut } = req.body;

    if (!employeeId || !date || !status) {
      res.status(400).json({ error: "employeeId, date, and status are required" });
      return;
    }

    const [record] = await db.insert(attendanceTable).values({
      employeeId: parseInt(employeeId),
      date,
      status,
      checkIn: checkIn || null,
      checkOut: checkOut || null,
    }).returning();

    const [emp] = await db.select({ fullName: employeesTable.fullName, empId: employeesTable.empId })
      .from(employeesTable).where(eq(employeesTable.id, record.employeeId)).limit(1);

    res.status(201).json({ ...record, employeeName: emp?.fullName, empId: emp?.empId });
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(400).json({ error: "Attendance already marked for this employee on this date" });
      return;
    }
    console.error("Mark attendance error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update attendance (admin only)
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params["id"] || "");
    if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

    const { status, checkIn, checkOut } = req.body;
    const updateData: Record<string, any> = {};
    if (status !== undefined) updateData["status"] = status;
    if (checkIn !== undefined) updateData["checkIn"] = checkIn;
    if (checkOut !== undefined) updateData["checkOut"] = checkOut;

    const [updated] = await db.update(attendanceTable)
      .set(updateData)
      .where(eq(attendanceTable.id, id))
      .returning();

    if (!updated) { res.status(404).json({ error: "Attendance record not found" }); return; }

    const [emp] = await db.select({ fullName: employeesTable.fullName, empId: employeesTable.empId })
      .from(employeesTable).where(eq(employeesTable.id, updated.employeeId)).limit(1);

    res.json({ ...updated, employeeName: emp?.fullName, empId: emp?.empId });
  } catch (err) {
    console.error("Update attendance error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
