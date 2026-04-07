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
      const team = notification.team;
      const existingMembership = await prisma.teamMember.findFirst({
        where: { userId, team: { competitionId: team.competitionId } },
        include: { team: { include: { members: true } } },
      });

      // Transaction: add user to team + update/merge everything
      try {
        await prisma.$transaction(async (tx) => {
          if (existingMembership) {
            const oldTeam = existingMembership.team;
            if (oldTeam.members.length > 1) {
              throw new Error("ALREADY_IN_TEAM");
            }

            // Migrate previous submissions to the new team
            await tx.submission.updateMany({
              where: { teamId: oldTeam.id },
              data: { teamId: notification.teamId },
            });

            // Delete any pending notifications linked to the old team
            await tx.notification.deleteMany({
              where: { teamId: oldTeam.id },
            });

            // Delete old team membership
            await tx.teamMember.delete({
              where: { id: existingMembership.id },
            });

            // Delete the old 1-person team
            await tx.team.delete({
              where: { id: oldTeam.id },
            });
          }

          // Add user to the new team
          await tx.teamMember.create({
            data: { teamId: notification.teamId, userId },
          });

          // Update notification
          await tx.notification.update({
            where: { id },
            data: { status: "ACCEPTED" },
          });
        });
        
        return res.json({ message: "Invite accepted. You have joined the team." });
      } catch (error) {
        if (error.message === "ALREADY_IN_TEAM") {
          // Still update notification status to rejected since they can't join
          await prisma.notification.update({
             where: { id },
             data: { status: "REJECTED" },
          });
          return res.status(409).json({
            error: "You are already in a team with multiple members. You must leave it first.",
          });
        }
        throw error;
      }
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
