import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, otpTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { signToken } from "../lib/jwt.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

// Register
router.post("/register", async (req, res) => {
  try {
    const { username, phone, password, role } = req.body;

    if (!username || !phone || !password) {
      res.status(400).json({ error: "username, phone, and password are required" });
      return;
    }

    if (!/^\+91[0-9]{10}$/.test(phone)) {
      res.status(400).json({ error: "Phone must be in +91XXXXXXXXXX format" });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const existing = await db.select().from(usersTable)
      .where(or(eq(usersTable.username, username), eq(usersTable.phone, phone)))
      .limit(1);

    if (existing.length > 0) {
      res.status(400).json({ error: "Username or phone already exists" });
      return;
    }

    const hashed = await bcrypt.hash(password, 12);
    const [user] = await db.insert(usersTable).values({
      username,
      phone,
      password: hashed,
      role: role === "admin" ? "admin" : "employee",
    }).returning();

    const token = signToken({ userId: user.id, role: user.role, username: user.username });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user.id,
        username: user.username,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      res.status(400).json({ error: "identifier and password are required" });
      return;
    }

    const [user] = await db.select().from(usersTable)
      .where(or(eq(usersTable.username, identifier), eq(usersTable.phone, identifier)))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = signToken({ userId: user.id, role: user.role, username: user.username });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      message: "Login successful",
      user: {
        id: user.id,
        username: user.username,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Logout
router.post("/logout", (_req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out successfully" });
});

// Get current user
router.get("/me", authenticate, async (req, res) => {
  try {
    const [user] = await db.select().from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      id: user.id,
      username: user.username,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
    });
  } catch (err) {
    console.error("Get me error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Forgot Password - Send OTP
router.post("/forgot-password", async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      res.status(400).json({ error: "phone is required" });
      return;
    }

    const [user] = await db.select().from(usersTable)
      .where(eq(usersTable.phone, phone))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "No user found with this phone number" });
      return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryMinutes = parseInt(process.env["OTP_EXPIRY_MINUTES"] || "10");
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    // Delete old OTPs for this phone
    await db.delete(otpTable).where(eq(otpTable.phone, phone));

    await db.insert(otpTable).values({ phone, otp, expiresAt });

    // Simulate SMS send (log to console)
    // TODO: Integrate with SMS provider:
    // - Twilio: const client = twilio(TWILIO_SID, TWILIO_AUTH_TOKEN); client.messages.create({...})
    // - MSG91: await axios.post('https://api.msg91.com/api/v5/otp', { authkey: MSG91_KEY, mobile: phone, otp })
    // - Fast2SMS: await axios.post('https://www.fast2sms.com/dev/bulkV2', { authorization: F2S_KEY, numbers: phone, message: otp })
    console.log(`[OTP SIMULATION] Phone: ${phone} | OTP: ${otp} | Expires: ${expiresAt.toISOString()}`);

    res.json({ message: "OTP sent successfully (check console for simulation)" });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Verify OTP and Reset Password
router.post("/verify-otp", async (req, res) => {
  try {
    const { phone, otp, newPassword } = req.body;

    if (!phone || !otp || !newPassword) {
      res.status(400).json({ error: "phone, otp, and newPassword are required" });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const [record] = await db.select().from(otpTable)
      .where(eq(otpTable.phone, phone))
      .limit(1);

    if (!record) {
      res.status(400).json({ error: "No OTP found for this phone" });
      return;
    }

    if (record.otp !== otp) {
      res.status(400).json({ error: "Invalid OTP" });
      return;
    }

    if (new Date() > new Date(record.expiresAt)) {
      await db.delete(otpTable).where(eq(otpTable.phone, phone));
      res.status(400).json({ error: "OTP has expired" });
      return;
    }

    const hashed = await bcrypt.hash(newPassword, 12);
    await db.update(usersTable)
      .set({ password: hashed })
      .where(eq(usersTable.phone, phone));

    await db.delete(otpTable).where(eq(otpTable.phone, phone));

    res.json({ message: "Password reset successful" });
  } catch (err) {
    console.error("Verify OTP error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
