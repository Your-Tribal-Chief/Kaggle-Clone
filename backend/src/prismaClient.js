// ============================================================
// prismaClient.js — Singleton Prisma instance
// Re-using a single PrismaClient prevents connection pool exhaustion
// during hot-reloads in development.
// ============================================================
const { PrismaClient } = require("@prisma/client");

const prisma = global.__prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  global.__prisma = prisma;
}

module.exports = prisma;
