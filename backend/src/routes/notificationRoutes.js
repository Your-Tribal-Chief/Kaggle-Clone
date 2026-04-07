// ============================================================
// notificationRoutes.js
// ============================================================
const express = require("express");
const router = express.Router();
const {
  getMyNotifications,
  respondToInvite,
} = require("../controllers/notificationController");
const { authenticate } = require("../middlewares/auth");

router.use(authenticate);

router.get("/my", getMyNotifications);
router.patch("/:id/respond", respondToInvite);

module.exports = router;
