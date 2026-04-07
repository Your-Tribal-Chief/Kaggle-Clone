// ============================================================
// submissionController.js — CSV Upload, Evaluation, Leaderboard
// ============================================================
const prisma = require("../prismaClient");
const { evaluateSubmission } = require("../services/evaluationService");
const path = require("path");
const fs = require("fs");

// ── POST /api/submissions/submit — Upload & evaluate prediction CSV ─
const submitPrediction = async (req, res) => {
  try {
    const { competitionId } = req.body;
    const userId = req.user.id;

    if (!competitionId) {
      return res.status(400).json({ error: "competitionId is required." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Prediction CSV file is required." });
    }

    // Verify competition exists
    const competition = await prisma.competition.findUnique({
      where: { id: competitionId },
    });
    if (!competition) {
      return res.status(404).json({ error: "Competition not found." });
    }

    // Find the user's team in this competition
    const membership = await prisma.teamMember.findFirst({
      where: { userId, team: { competitionId } },
      include: { team: true },
    });
    if (!membership) {
      return res.status(403).json({
        error: "You must join this competition before submitting.",
      });
    }

    const team = membership.team;

    try {
      // ── Evaluate the submission ──────────────────────────────
      const { score, totalRows, correctRows } = await evaluateSubmission(
        competition.groundTruthPath,
        req.file.path
      );

      // ── Record submission in DB ──────────────────────────────
      const submission = await prisma.submission.create({
        data: {
          filePath: req.file.path,
          score,
          totalRows,
          correctRows,
          teamId: team.id,
          userId,
          competitionId,
        },
      });

      // ── Update team's best score & submission count ──────────
      // Update if this submission improves the team's score or if it's the first submission
      const updateData = {
        submissionCount: { increment: 1 },
      };

      if (score > team.score || team.bestSubmissionAt === null || team.submissionCount === 0) {
        updateData.score = score;
        updateData.bestSubmissionAt = submission.createdAt;
      }

      await prisma.team.update({
        where: { id: team.id },
        data: updateData,
      });

      res.status(201).json({
        message: "Submission evaluated successfully.",
        submission: {
          id: submission.id,
          score,
          totalRows,
          correctRows,
          createdAt: submission.createdAt,
        },
      });
    } finally {
      // Prevent server storage memory leak
      if (req.file && req.file.path) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (cleanupErr) {
          console.error("Cleanup error:", cleanupErr);
        }
      }
    }
  } catch (err) {
    console.error("Submit prediction error:", err);
    // Send the specific CSV error message if available
    if (err.message.includes("Row count") || err.message.includes("Column")) {
      return res.status(422).json({ error: err.message });
    }
    res.status(500).json({ error: "Failed to process submission." });
  }
};

// ── GET /api/submissions/leaderboard/:competitionId ──────────
// Sort: 1. Score DESC  2. bestSubmissionAt ASC  3. submissionCount ASC
const getLeaderboard = async (req, res) => {
  try {
    const { competitionId } = req.params;

    const teams = await prisma.team.findMany({
      where: { competitionId },
      include: {
        leader: { select: { id: true, name: true } },
        members: {
          include: { user: { select: { id: true, name: true } } },
        },
      },
      orderBy: [
        { score: "desc" },
        { bestSubmissionAt: "asc" },
        { submissionCount: "asc" },
      ],
    });

    // Add rank field
    const leaderboard = teams.map((team, index) => ({
      rank: index + 1,
      id: team.id,
      name: team.name,
      score: team.score,
      submissionCount: team.submissionCount,
      bestSubmissionAt: team.bestSubmissionAt,
      leader: team.leader,
      memberCount: team.members.length,
    }));

    res.json(leaderboard);
  } catch (err) {
    console.error("Leaderboard error:", err);
    res.status(500).json({ error: "Failed to fetch leaderboard." });
  }
};

// ── GET /api/submissions/history/:teamId — Submission history ─
const getSubmissionHistory = async (req, res) => {
  try {
    const { teamId } = req.params;

    const submissions = await prisma.submission.findMany({
      where: { teamId },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true } } },
    });

    res.json(submissions);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch submission history." });
  }
};

module.exports = { submitPrediction, getLeaderboard, getSubmissionHistory };
