// ============================================================
// authController.js — Register & Login
// ============================================================
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../prismaClient");

/** Helper to sign a JWT */
const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

// ── POST /api/auth/register ───────────────────────────────────
const register = async (req, res) => {
  try {
    console.log("[REGISTER] Request received:", req.body);
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      console.log("[REGISTER] Validation failed: missing fields");
      return res.status(400).json({ error: "Name, email, and password are required." });
    }

    // Check if email already exists
    console.log("[REGISTER] Checking for existing user...");
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log("[REGISTER] User already exists:", email);
      return res.status(409).json({ error: "Email already in use." });
    }

    // Hash password
    console.log("[REGISTER] Hashing password...");
    const hashed = await bcrypt.hash(password, 12);

    console.log("[REGISTER] Creating user in database...");
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        role: role === "HOST" ? "HOST" : "PARTICIPANT",
      },
    });

    console.log("[REGISTER] Signing JWT...");
    const token = signToken(user);

    console.log("[REGISTER] Success!");
    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("[REGISTER ERROR] Exception caught:", err);
    res.status(500).json({ error: "Server error during registration.", details: err.message });
  }
};

// ── POST /api/auth/login ──────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const token = signToken(user);

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Server error during login." });
  }
};

// ── GET /api/auth/me ──────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Server error." });
  }
};

module.exports = { register, login, getMe };
