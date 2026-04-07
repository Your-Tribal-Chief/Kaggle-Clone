// ============================================================
// competitionController.js — CRUD for Competitions
// ============================================================
const prisma = require("../prismaClient");

// ── GET /api/competitions — List all competitions ─────────────
const listCompetitions = async (req, res) => {
  try {
    const competitions = await prisma.competition.findMany({
      include: {
        host: { select: { id: true, name: true } },
        _count: { select: { teams: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(competitions);
  } catch (err) {
    console.error("List competitions error:", err);
    res.status(500).json({ error: "Failed to fetch competitions." });
  }
};

// ── GET /api/competitions/:id — Get single competition ────────
const getCompetition = async (req, res) => {
  try {
    const competition = await prisma.competition.findUnique({
      where: { id: req.params.id },
      include: {
        host: { select: { id: true, name: true } },
        _count: { select: { teams: true, submissions: true } },
      },
    });
    if (!competition) {
      return res.status(404).json({ error: "Competition not found." });
    }
    res.json(competition);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch competition." });
  }
};

// ── POST /api/competitions — Create competition (HOST only) ───
const createCompetition = async (req, res) => {
  try {
    const { title, description, deadline } = req.body;

    if (!title || !description || !deadline) {
      return res.status(400).json({ error: "Title, description, and deadline are required." });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Ground truth CSV is required." });
    }

    const competition = await prisma.competition.create({
      data: {
        title,
        description,
        deadline: new Date(deadline),
        groundTruthPath: req.file.path,
        hostId: req.user.id,
      },
    });

    res.status(201).json(competition);
  } catch (err) {
    console.error("Create competition error:", err);
    res.status(500).json({ error: "Failed to create competition." });
  }
};

module.exports = { listCompetitions, getCompetition, createCompetition };
