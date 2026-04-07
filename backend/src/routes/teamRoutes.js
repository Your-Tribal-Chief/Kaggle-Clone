// ============================================================
// teamRoutes.js
// ============================================================
const express = require("express");
const router = express.Router();
const {
  joinCompetition,
  getMyTeam,
  renameTeam,
  transferLeadership,
  inviteUser,
} = require("../controllers/teamController");
const { authenticate } = require("../middlewares/auth");

// All team routes require authentication
router.use(authenticate);

router.post("/join", joinCompetition);
router.get("/my-team/:competitionId", getMyTeam);
router.patch("/rename", renameTeam);
router.patch("/transfer-leader", transferLeadership);
router.post("/invite", inviteUser);

module.exports = router;
