// ============================================================
// notificationController.js — Invite Notifications (Accept/Reject)
// ============================================================
const prisma = require("../prismaClient");

// ── GET /api/notifications/my — Get logged-in user's notifications ─
const getMyNotifications = async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { toId: req.user.id },
      include: {
        from: { select: { id: true, name: true } },
        team: {
          select: {
            id: true,
            name: true,
            competition: { select: { id: true, title: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(notifications);
  } catch (err) {
    console.error("Get notifications error:", err);
    res.status(500).json({ error: "Failed to fetch notifications." });
  }
};

// ── PATCH /api/notifications/:id/respond — Accept or Reject invite ─
const respondToInvite = async (req, res) => {
  try {
    const { id } = req.params;
    const { response } = req.body; // "ACCEPTED" | "REJECTED"
    const userId = req.user.id;

    if (!["ACCEPTED", "REJECTED"].includes(response)) {
      return res.status(400).json({ error: 'Response must be "ACCEPTED" or "REJECTED".' });
    }

    // Find the notification
    const notification = await prisma.notification.findUnique({
      where: { id },
      include: { team: { include: { members: true } } },
    });

    if (!notification) return res.status(404).json({ error: "Notification not found." });
    if (notification.toId !== userId) {
      return res.status(403).json({ error: "This notification is not for you." });
    }
    if (notification.status !== "PENDING") {
      return res.status(400).json({ error: "This invite has already been responded to." });
    }

    if (response === "ACCEPTED") {
      // Check if user already has a team in this competition
      const team = notification.team;
      const existingMembership = await prisma.teamMember.findFirst({
        where: { userId, team: { competitionId: team.competitionId } },
      });

      if (existingMembership) {
        // Still update notification status to rejected since they can't join
        await prisma.notification.update({
          where: { id },
          data: { status: "REJECTED" },
        });
        return res.status(409).json({
          error: "You already have a team in this competition. Cannot accept invite.",
        });
      }

      // Transaction: add user to team + update notification
      await prisma.$transaction(async (tx) => {
        await tx.teamMember.create({
          data: { teamId: notification.teamId, userId },
        });
        await tx.notification.update({
          where: { id },
          data: { status: "ACCEPTED" },
        });
      });

      return res.json({ message: "Invite accepted. You have joined the team." });
    } else {
      // Rejected
      await prisma.notification.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      return res.json({ message: "Invite rejected." });
    }
  } catch (err) {
    console.error("Respond to invite error:", err);
    res.status(500).json({ error: "Failed to process invite response." });
  }
};

module.exports = { getMyNotifications, respondToInvite };
