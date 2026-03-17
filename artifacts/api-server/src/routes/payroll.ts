import { Router } from "express";
import { db } from "@workspace/db";
import { payrollTable, employeesTable, attendanceTable, usersTable } from "@workspace/db";
import { eq, and, sql, gte, lte } from "drizzle-orm";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

const router = Router();

function joinPayroll(payroll: any, employee: any) {
  return {
    ...payroll,
    employeeName: employee?.fullName,
    empId: employee?.empId,
    department: employee?.department,
    designation: employee?.designation,
  };
}

// Get my payroll (employee)
router.get("/my", authenticate, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query["page"] as string) || 1);
    const limit = Math.min(50, parseInt(req.query["limit"] as string) || 12);
    const offset = (page - 1) * limit;

    const [emp] = await db.select().from(employeesTable)
      .where(eq(employeesTable.userId, req.user!.userId)).limit(1);

    if (!emp) { res.status(404).json({ error: "Employee not found" }); return; }

    const [records, countResult] = await Promise.all([
      db.select({
        id: payrollTable.id,
        employeeId: payrollTable.employeeId,
        monthYear: payrollTable.monthYear,
        basic: payrollTable.basic,
        allowances: payrollTable.allowances,
        deductions: payrollTable.deductions,
        absentDays: payrollTable.absentDays,
        halfDays: payrollTable.halfDays,
        netSalary: payrollTable.netSalary,
        status: payrollTable.status,
        createdAt: payrollTable.createdAt,
        employeeName: employeesTable.fullName,
        empId: employeesTable.empId,
        department: employeesTable.department,
        designation: employeesTable.designation,
      })
        .from(payrollTable)
        .innerJoin(employeesTable, eq(payrollTable.employeeId, employeesTable.id))
        .where(eq(payrollTable.employeeId, emp.id))
        .orderBy(sql`${payrollTable.monthYear} DESC`)
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(payrollTable)
        .where(eq(payrollTable.employeeId, emp.id)),
    ]);

    res.json({ payroll: records, total: Number(countResult[0]?.count || 0), page, limit });
  } catch (err) {
    console.error("Get my payroll error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// List payroll (admin)
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const employeeId = req.query["employeeId"] ? parseInt(req.query["employeeId"] as string) : undefined;
    const monthYear = req.query["monthYear"] as string;
    const status = req.query["status"] as string;
    const page = Math.max(1, parseInt(req.query["page"] as string) || 1);
    const limit = Math.min(100, parseInt(req.query["limit"] as string) || 10);
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (employeeId) conditions.push(eq(payrollTable.employeeId, employeeId));
    if (monthYear) conditions.push(eq(payrollTable.monthYear, monthYear));
    if (status === "pending" || status === "processed") conditions.push(eq(payrollTable.status, status));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [records, countResult] = await Promise.all([
      db.select({
        id: payrollTable.id,
        employeeId: payrollTable.employeeId,
        monthYear: payrollTable.monthYear,
        basic: payrollTable.basic,
        allowances: payrollTable.allowances,
        deductions: payrollTable.deductions,
        absentDays: payrollTable.absentDays,
        halfDays: payrollTable.halfDays,
        netSalary: payrollTable.netSalary,
        status: payrollTable.status,
        createdAt: payrollTable.createdAt,
        employeeName: employeesTable.fullName,
        empId: employeesTable.empId,
        department: employeesTable.department,
        designation: employeesTable.designation,
      })
        .from(payrollTable)
        .innerJoin(employeesTable, eq(payrollTable.employeeId, employeesTable.id))
        .where(whereClause)
        .orderBy(sql`${payrollTable.monthYear} DESC, ${employeesTable.empId} ASC`)
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(payrollTable).where(whereClause),
    ]);

    res.json({ payroll: records, total: Number(countResult[0]?.count || 0), page, limit });
  } catch (err) {
    console.error("List payroll error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Process payroll for a month
router.post("/process", authenticate, requireAdmin, async (req, res) => {
  try {
    const { monthYear } = req.body;
    if (!monthYear || !/^\d{4}-\d{2}$/.test(monthYear)) {
      res.status(400).json({ error: "monthYear in YYYY-MM format is required" });
      return;
    }

    const employees = await db.select().from(employeesTable);
    if (employees.length === 0) {
      res.status(400).json({ error: "No employees found" });
      return;
    }

    const [year, mon] = monthYear.split("-").map(Number);
    const startDate = `${year}-${String(mon).padStart(2, "0")}-01`;
    const daysInMonth = new Date(year!, mon!, 0).getDate();
    const endDate = `${year}-${String(mon).padStart(2, "0")}-${daysInMonth}`;

    const processedRecords = [];

    for (const emp of employees) {
      // Check if payroll already exists for this month
      const existing = await db.select().from(payrollTable)
        .where(and(eq(payrollTable.employeeId, emp.id), eq(payrollTable.monthYear, monthYear)))
        .limit(1);

      if (existing.length > 0) continue;

      // Get attendance for the month
      const attendance = await db.select().from(attendanceTable)
        .where(and(
          eq(attendanceTable.employeeId, emp.id),
          gte(attendanceTable.date, startDate),
          lte(attendanceTable.date, endDate),
        ));

      const absentDays = attendance.filter(a => a.status === "absent").length;
      const halfDays = attendance.filter(a => a.status === "half").length;

      const basic = parseFloat(emp.basicSalary);
      const allowances = parseFloat(emp.allowances as string || "0");
      const deductions = parseFloat(emp.deductions as string || "0");
      const perDaySalary = basic / daysInMonth;
      const absentDeduction = absentDays * perDaySalary;
      const halfDeduction = halfDays * (perDaySalary / 2);
      const netSalary = Math.max(0, basic + allowances - deductions - absentDeduction - halfDeduction);

      const [record] = await db.insert(payrollTable).values({
        employeeId: emp.id,
        monthYear,
        basic: String(basic),
        allowances: String(allowances),
        deductions: String(deductions),
        absentDays,
        halfDays,
        netSalary: String(netSalary.toFixed(2)),
        status: "processed",
      }).returning();

      processedRecords.push(joinPayroll(record, emp));
    }

    res.json({
      message: `Payroll processed for ${monthYear}`,
      processed: processedRecords.length,
      records: processedRecords,
    });
  } catch (err) {
    console.error("Process payroll error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Generate payslip PDF
router.get("/:id/payslip", authenticate, async (req, res) => {
  try {
    const id = parseInt(req.params["id"] || "");
    if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

    const [record] = await db.select({
      payroll: payrollTable,
      employee: employeesTable,
      user: usersTable,
    })
      .from(payrollTable)
      .innerJoin(employeesTable, eq(payrollTable.employeeId, employeesTable.id))
      .innerJoin(usersTable, eq(employeesTable.userId, usersTable.id))
      .where(eq(payrollTable.id, id))
      .limit(1);

    if (!record) { res.status(404).json({ error: "Payroll record not found" }); return; }

    // Non-admin can only download own payslip
    if (req.user!.role !== "admin" && record.user.id !== req.user!.userId) {
      res.status(403).json({ error: "Access denied" }); return;
    }

    const { payroll, employee, user } = record;

    // Generate PDF
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();

    const blue = rgb(0.18, 0.33, 0.62);
    const lightBlue = rgb(0.9, 0.94, 0.98);
    const dark = rgb(0.1, 0.1, 0.1);
    const gray = rgb(0.5, 0.5, 0.5);
    const white = rgb(1, 1, 1);
    const green = rgb(0.1, 0.6, 0.2);

    // Header background
    page.drawRectangle({ x: 0, y: height - 100, width, height: 100, color: blue });

    // Company name
    page.drawText("EMP PAYROLL SYSTEM", {
      x: 40, y: height - 45, size: 22, font: boldFont, color: white,
    });
    page.drawText("Payslip", {
      x: 40, y: height - 68, size: 14, font, color: rgb(0.8, 0.87, 1),
    });

    // Month/Year badge
    page.drawRectangle({ x: width - 160, y: height - 75, width: 120, height: 30, color: lightBlue, borderRadius: 4 });
    page.drawText(payroll.monthYear, {
      x: width - 150, y: height - 62, size: 12, font: boldFont, color: blue,
    });

    // Employee info section
    let y = height - 140;
    page.drawRectangle({ x: 30, y: y - 80, width: width - 60, height: 100, color: lightBlue });

    const drawLabel = (label: string, value: string, x: number, ly: number) => {
      page.drawText(label, { x, y: ly, size: 9, font, color: gray });
      page.drawText(value, { x, y: ly - 16, size: 11, font: boldFont, color: dark });
    };

    drawLabel("Employee ID", employee.empId, 50, y - 10);
    drawLabel("Full Name", employee.fullName, 200, y - 10);
    drawLabel("Department", employee.department, 400, y - 10);
    drawLabel("Designation", employee.designation, 50, y - 50);
    drawLabel("Joining Date", employee.joiningDate, 200, y - 50);
    drawLabel("Bank Account", employee.bankAccount || "N/A", 400, y - 50);

    // Earnings / Deductions table
    y -= 110;
    page.drawText("EARNINGS & DEDUCTIONS", { x: 50, y, size: 13, font: boldFont, color: blue });

    y -= 30;
    // Table header
    page.drawRectangle({ x: 30, y: y - 5, width: width - 60, height: 25, color: blue });
    page.drawText("Component", { x: 50, y: y + 5, size: 10, font: boldFont, color: white });
    page.drawText("Amount (Rs.)", { x: 340, y: y + 5, size: 10, font: boldFont, color: white });
    page.drawText("Type", { x: 470, y: y + 5, size: 10, font: boldFont, color: white });

    const drawRow = (label: string, amount: string, type: string, rowY: number, shaded: boolean) => {
      if (shaded) page.drawRectangle({ x: 30, y: rowY - 5, width: width - 60, height: 22, color: rgb(0.97, 0.97, 0.97) });
      page.drawText(label, { x: 50, y: rowY + 3, size: 10, font, color: dark });
      page.drawText(amount, { x: 340, y: rowY + 3, size: 10, font, color: dark });
      page.drawText(type, { x: 470, y: rowY + 3, size: 10, font, color: type === "Earning" ? green : rgb(0.8, 0.1, 0.1) });
    };

    const basic = parseFloat(payroll.basic as string);
    const allowances = parseFloat(payroll.allowances as string || "0");
    const deductions = parseFloat(payroll.deductions as string || "0");
    const [pyear, pmon] = payroll.monthYear.split("-").map(Number);
    const daysInMonth = new Date(pyear!, pmon!, 0).getDate();
    const perDay = basic / daysInMonth;
    const absentDeduction = payroll.absentDays * perDay;
    const halfDeduction = payroll.halfDays * (perDay / 2);

    y -= 25;
    drawRow("Basic Salary", `Rs. ${basic.toFixed(2)}`, "Earning", y, false);
    y -= 22;
    drawRow("Allowances", `Rs. ${allowances.toFixed(2)}`, "Earning", y, true);
    y -= 22;
    drawRow("Fixed Deductions", `Rs. ${deductions.toFixed(2)}`, "Deduction", y, false);
    y -= 22;
    drawRow(`Absent Days (${payroll.absentDays} days)`, `Rs. ${absentDeduction.toFixed(2)}`, "Deduction", y, true);
    y -= 22;
    drawRow(`Half Days (${payroll.halfDays} days)`, `Rs. ${halfDeduction.toFixed(2)}`, "Deduction", y, false);

    // Net salary box
    y -= 50;
    page.drawRectangle({ x: 30, y: y - 10, width: width - 60, height: 50, color: blue });
    page.drawText("NET SALARY PAYABLE", { x: 50, y: y + 20, size: 12, font: boldFont, color: white });
    page.drawText(`Rs. ${parseFloat(payroll.netSalary as string).toFixed(2)}`, {
      x: width - 220, y: y + 20, size: 16, font: boldFont, color: white,
    });

    // Attendance summary
    y -= 80;
    page.drawText("ATTENDANCE SUMMARY", { x: 50, y, size: 11, font: boldFont, color: blue });
    y -= 20;
    page.drawText(`Present Days: ${daysInMonth - payroll.absentDays - payroll.halfDays}   Absent Days: ${payroll.absentDays}   Half Days: ${payroll.halfDays}   Working Days: ${daysInMonth}`, {
      x: 50, y, size: 10, font, color: gray,
    });

    // Footer
    page.drawLine({ start: { x: 30, y: 60 }, end: { x: width - 30, y: 60 }, thickness: 1, color: rgb(0.8, 0.8, 0.8) });
    page.drawText("This is a computer-generated payslip and does not require a signature.", {
      x: 50, y: 40, size: 9, font, color: gray,
    });
    page.drawText(`Generated on: ${new Date().toLocaleDateString("en-IN")}`, {
      x: 50, y: 25, size: 9, font, color: gray,
    });

    const pdfBytes = await pdfDoc.save();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="payslip-${employee.empId}-${payroll.monthYear}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    console.error("Generate payslip error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
