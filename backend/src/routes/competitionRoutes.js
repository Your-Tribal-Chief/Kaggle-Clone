// ============================================================
// competitionRoutes.js
// ============================================================
const express = require("express");
const router = express.Router();
const {
  listCompetitions,
  getCompetition,
  createCompetition,
} = require("../controllers/competitionController");
const { authenticate, authorize } = require("../middlewares/auth");
const upload = require("../middlewares/upload");

// Public routes
router.get("/", listCompetitions);
router.get("/:id", getCompetition);

// HOST-only route — attach ground truth CSV
router.post(
  "/",
  authenticate,
  authorize("HOST"),
  upload.single("groundTruth"),
  createCompetition
);

module.exports = router;
