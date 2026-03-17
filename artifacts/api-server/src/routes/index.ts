import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth.js";
import employeesRouter from "./employees.js";
import attendanceRouter from "./attendance.js";
import payrollRouter from "./payroll.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/employees", employeesRouter);
router.use("/attendance", attendanceRouter);
router.use("/payroll", payrollRouter);

export default router;
