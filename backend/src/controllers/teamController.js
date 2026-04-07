// ============================================================
// teamController.js — Team management (join, rename, invite, transfer)
// ============================================================
const prisma = require("../prismaClient");

// ── POST /api/teams/join — Join competition, auto-create team ─
const joinCompetition = async (req, res) => {
  try {
    const { competitionId } = req.body;
    const userId = req.user.id;

    if (!competitionId) {
      return res.status(400).json({ error: "competitionId is required." });
    }

    // Verify competition exists
    const competition = await prisma.competition.findUnique({
      where: { id: competitionId },
    });
    if (!competition) {
      return res.status(404).json({ error: "Competition not found." });
    }

    // Check if user already has a team in this competition
    const existingMembership = await prisma.teamMember.findFirst({
      where: {
        userId,
        team: { competitionId },
      },
      include: { team: true },
    });

    if (existingMembership) {
      return res.status(409).json({
        error: "You already have a team in this competition.",
        team: existingMembership.team,
      });
    }

    // Create team (default name = user's name, ensure uniqueness)
    let teamName = req.user.name;
    const nameConflict = await prisma.team.findUnique({
      where: { competitionId_name: { competitionId, name: teamName } },
    });
    if (nameConflict) {
      teamName = `${req.user.name}_${Date.now()}`;
    }

    // Use a transaction to create team + add leader as member
    const team = await prisma.$transaction(async (tx) => {
      const newTeam = await tx.team.create({
        data: {
          name: teamName,
          competitionId,
          leaderId: userId,
        },
      });
      await tx.teamMember.create({
        data: { teamId: newTeam.id, userId },
      });
      return newTeam;
    });

    res.status(201).json({ message: "Joined competition successfully.", team });
  } catch (err) {
    console.error("Join competition error:", err);
    res.status(500).json({ error: "Failed to join competition." });
  }
};

// ── GET /api/teams/my-team/:competitionId — Get user's team ──
const getMyTeam = async (req, res) => {
  try {
    const { competitionId } = req.params;
    const userId = req.user.id;

    const membership = await prisma.teamMember.findFirst({
      where: { userId, team: { competitionId } },
      include: {
        team: {
          include: {
            leader: { select: { id: true, name: true, email: true } },
            members: {
              include: {
                user: { select: { id: true, name: true, email: true } },
              },
            },
            submissions: {
              orderBy: { createdAt: "desc" },
              take: 10,
              include: { user: { select: { name: true } } },
            },
          },
        },
      },
    });

    if (!membership) {
      return res.status(404).json({ error: "You have not joined this competition." });
    }

    res.json(membership.team);
  } catch (err) {
    console.error("Get my team error:", err);
    res.status(500).json({ error: "Failed to fetch team." });
  }
};

// ── PATCH /api/teams/rename — Rename team (leader only) ───────
const renameTeam = async (req, res) => {
  try {
    const { teamId, newName } = req.body;
    const userId = req.user.id;

    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) return res.status(404).json({ error: "Team not found." });
    if (team.leaderId !== userId) {
      return res.status(403).json({ error: "Only the team leader can rename the team." });
    }

    // Check name uniqueness within competition
    const conflict = await prisma.team.findUnique({
      where: { competitionId_name: { competitionId: team.competitionId, name: newName } },
    });
    if (conflict && conflict.id !== teamId) {
      return res.status(409).json({ error: "Team name already taken in this competition." });
    }

    const updated = await prisma.team.update({
      where: { id: teamId },
      data: { name: newName },
    });

    res.json({ message: "Team renamed successfully.", team: updated });
  } catch (err) {
    console.error("Rename team error:", err);
    res.status(500).json({ error: "Failed to rename team." });
  }
};

// ── PATCH /api/teams/transfer-leader — Transfer leadership ────
const transferLeadership = async (req, res) => {
  try {
    const { teamId, newLeaderId } = req.body;
    const userId = req.user.id;

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { members: true },
    });
    if (!team) return res.status(404).json({ error: "Team not found." });
    if (team.leaderId !== userId) {
      return res.status(403).json({ error: "Only the current leader can transfer leadership." });
    }

    // Verify new leader is a team member
    const isMember = team.members.some((m) => m.userId === newLeaderId);
    if (!isMember) {
      return res.status(400).json({ error: "New leader must be a current team member." });
    }

    const updated = await prisma.team.update({
      where: { id: teamId },
      data: { leaderId: newLeaderId },
    });

    res.json({ message: "Leadership transferred successfully.", team: updated });
  } catch (err) {
    console.error("Transfer leadership error:", err);
    res.status(500).json({ error: "Failed to transfer leadership." });
  }
};

// ── POST /api/teams/invite — Invite user to team ─────────────
const inviteUser = async (req, res) => {
  try {
    const { teamId, inviteeEmail } = req.body;
    const leaderId = req.user.id;

    // Verify team and leader
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { members: true },
    });
    if (!team) return res.status(404).json({ error: "Team not found." });
    if (team.leaderId !== leaderId) {
      return res.status(403).json({ error: "Only the team leader can send invites." });
    }

    // Find invitee
    const invitee = await prisma.user.findUnique({ where: { email: inviteeEmail } });
    if (!invitee) {
      return res.status(404).json({ error: "User with that email not found." });
    }

    // Prevent inviting self
    if (invitee.id === leaderId) {
      return res.status(400).json({ error: "You cannot invite yourself." });
    }

    // Check if already a member
    const alreadyMember = team.members.some((m) => m.userId === invitee.id);
    if (alreadyMember) {
      return res.status(409).json({ error: "User is already a team member." });
    }

    // Check for existing pending invite
    const existingInvite = await prisma.notification.findFirst({
      where: { teamId, toId: invitee.id, status: "PENDING" },
    });
    if (existingInvite) {
      return res.status(409).json({ error: "A pending invite already exists for this user." });
    }

    // Check if invitee already in a team for this competition
    const existingTeamMembership = await prisma.teamMember.findFirst({
      where: { userId: invitee.id, team: { competitionId: team.competitionId } },
      include: { team: { include: { members: true } } },
    });
    if (existingTeamMembership) {
      if (existingTeamMembership.team.members.length > 1) {
        return res.status(409).json({ error: "User is already in a team with other members. They must leave their team first." });
      }
      // If length === 1, we allow the invite to merge the team later
    }

    const notification = await prisma.notification.create({
      data: {
        type: "INVITE",
        fromId: leaderId,
        toId: invitee.id,
        teamId,
      },
    });

    res.status(201).json({ message: "Invite sent successfully.", notification });
  } catch (err) {
    console.error("Invite user error:", err);
    res.status(500).json({ error: "Failed to send invite." });
  }
};

module.exports = { joinCompetition, getMyTeam, renameTeam, transferLeadership, inviteUser };
