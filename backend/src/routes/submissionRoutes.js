// ============================================================
// submissionRoutes.js
// ============================================================
const express = require("express");
const router = express.Router();
const {
  submitPrediction,
  getLeaderboard,
  getSubmissionHistory,
} = require("../controllers/submissionController");
const { authenticate } = require("../middlewares/auth");
const upload = require("../middlewares/upload");

// Leaderboard is public
router.get("/leaderboard/:competitionId", getLeaderboard);

// Authenticated routes
router.post("/submit", authenticate, upload.single("prediction"), submitPrediction);
router.get("/history/:teamId", authenticate, getSubmissionHistory);

module.exports = router;
