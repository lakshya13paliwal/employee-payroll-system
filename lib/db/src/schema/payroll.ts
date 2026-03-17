import { pgTable, serial, integer, numeric, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { employeesTable } from "./employees";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const payrollStatusEnum = pgEnum("payroll_status", ["pending", "processed"]);

export const payrollTable = pgTable("payroll", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employeesTable.id, { onDelete: "cascade" }).notNull(),
  monthYear: text("month_year").notNull(),
  basic: numeric("basic", { precision: 10, scale: 2 }).notNull(),
  allowances: numeric("allowances", { precision: 10, scale: 2 }).notNull().default("0"),
  deductions: numeric("deductions", { precision: 10, scale: 2 }).notNull().default("0"),
  absentDays: integer("absent_days").notNull().default(0),
  halfDays: integer("half_days").notNull().default(0),
  netSalary: numeric("net_salary", { precision: 10, scale: 2 }).notNull(),
  status: payrollStatusEnum("status").notNull().default("processed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPayrollSchema = createInsertSchema(payrollTable).omit({ id: true, createdAt: true });
export type InsertPayroll = z.infer<typeof insertPayrollSchema>;
export type Payroll = typeof payrollTable.$inferSelect;
