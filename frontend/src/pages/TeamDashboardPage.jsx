// ============================================================
// pages/TeamDashboardPage.jsx — Full team profile & management
// ============================================================
import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { formatScore, timeAgo, formatDate } from '../utils/formatters'

export default function TeamDashboardPage() {
  const { id: competitionId } = useParams()
  const { user } = useAuth()

  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Form states
  const [newName, setNewName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [newLeaderId, setNewLeaderId] = useState('')

  // Action feedback
  const [actionMsg, setActionMsg] = useState(null) // { type: 'success'|'error', text: string }
  const [actionLoading, setActionLoading] = useState(false)

  const fetchTeam = useCallback(async () => {
    try {
      const { data } = await api.get(`/teams/my-team/${competitionId}`)
      setTeam(data)
      setError(null)
    } catch (err) {
      setError('Failed to load team. Make sure you have joined this competition.')
    } finally {
      setLoading(false)
    }
  }, [competitionId])

  useEffect(() => { fetchTeam() }, [fetchTeam])

  const showMsg = (type, text) => {
    setActionMsg({ type, text })
    setTimeout(() => setActionMsg(null), 4000)
  }

  const isLeader = team?.leaderId === user?.id

  const handleRename = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    setActionLoading(true)
    try {
      await api.patch('/teams/rename', { teamId: team.id, newName: newName.trim() })
      await fetchTeam()
      setNewName('')
      showMsg('success', `Team renamed to "${newName.trim()}"`)
    } catch (err) {
      showMsg('error', err.response?.data?.error || 'Rename failed.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleInvite = async (e) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setActionLoading(true)
    try {
      await api.post('/teams/invite', { teamId: team.id, inviteeEmail: inviteEmail.trim() })
      setInviteEmail('')
      showMsg('success', `Invite sent to ${inviteEmail.trim()}!`)
    } catch (err) {
      showMsg('error', err.response?.data?.error || 'Failed to send invite.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleTransferLeader = async (e) => {
    e.preventDefault()
    if (!newLeaderId) return
    setActionLoading(true)
    try {
      await api.patch('/teams/transfer-leader', { teamId: team.id, newLeaderId })
      await fetchTeam()
      setNewLeaderId('')
      showMsg('success', 'Leadership transferred successfully.')
    } catch (err) {
      showMsg('error', err.response?.data?.error || 'Transfer failed.')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  }

  if (error || !team) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <div className="text-5xl">😕</div>
          <p className="text-slate-400">{error}</p>
          <Link to={`/competitions/${competitionId}`} className="btn-primary inline-block">
            Go to Competition
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between flex-wrap gap-4"
      >
        <div>
          <Link to={`/competitions/${competitionId}`}
            className="text-sm text-slate-500 hover:text-brand-300 flex items-center gap-1 mb-2 transition-colors">
            ← Back to Competition
          </Link>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            {team.name}
            {isLeader && (
              <span className="text-xs px-2 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                Leader
              </span>
            )}
          </h1>
          <p className="text-slate-400 text-sm mt-1">{team.members.length} member{team.members.length !== 1 ? 's' : ''} · {team.submissionCount} submissions</p>
        </div>

        <div className="text-right">
          <div className="text-4xl font-black gradient-text">{formatScore(team.score)}%</div>
          <div className="text-xs text-slate-500 mt-0.5">Best Score</div>
        </div>
      </motion.div>

      {/* Action Feedback */}
      <AnimatePresence>
        {actionMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`px-4 py-3 rounded-xl text-sm font-medium border ${
              actionMsg.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-red-500/10 text-red-400 border-red-500/20'
            }`}
          >
            {actionMsg.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Members Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <span>👥</span> Team Members
          </h2>
          <div className="space-y-3">
            {team.members.map(({ user: member, joinedAt }) => (
              <div key={member.id}
                className="flex items-center justify-between p-3 rounded-xl bg-dark-600/50 border border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center">
                    <span className="text-white text-xs font-bold">{member.name.charAt(0).toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white flex items-center gap-1.5">
                      {member.name}
                      {member.id === team.leaderId && (
                        <span className="text-xs text-amber-400">👑</span>
                      )}
                      {member.id === user.id && (
                        <span className="text-xs text-brand-400">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">Joined {timeAgo(joinedAt)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Invite Form (leader only) */}
          {isLeader && (
            <form onSubmit={handleInvite} className="mt-5 pt-5 border-t border-white/5 space-y-3">
              <h3 className="text-sm font-semibold text-white">Invite Member</h3>
              <div className="flex gap-2">
                <input
                  type="email"
                  id="invite-email-input"
                  placeholder="member@example.com"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  className="form-input flex-1 py-2 text-sm"
                  required
                />
                <button
                  type="submit"
                  id="send-invite-btn"
                  disabled={actionLoading}
                  className="btn-primary py-2 px-4 text-sm disabled:opacity-50"
                >
                  Invite
                </button>
              </div>
            </form>
          )}
        </motion.div>

        {/* Management Panel (Leader only) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          {isLeader && (
            <>
              {/* Rename Team */}
              <div className="glass-card p-6">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <span>✏️</span> Rename Team
                </h2>
                <form onSubmit={handleRename} className="space-y-3">
                  <input
                    type="text"
                    id="rename-team-input"
                    placeholder={`Current: ${team.name}`}
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    className="form-input"
                    required
                    minLength={1}
                    maxLength={50}
                  />
                  <button
                    type="submit"
                    id="rename-team-btn"
                    disabled={actionLoading}
                    className="btn-primary w-full disabled:opacity-50"
                  >
                    Save New Name
                  </button>
                </form>
              </div>

              {/* Transfer Leadership */}
              {team.members.length > 1 && (
                <div className="glass-card p-6">
                  <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <span>👑</span> Transfer Leadership
                  </h2>
                  <form onSubmit={handleTransferLeader} className="space-y-3">
                    <select
                      id="transfer-leader-select"
                      value={newLeaderId}
                      onChange={e => setNewLeaderId(e.target.value)}
                      className="form-input"
                      required
                    >
                      <option value="">Select new leader...</option>
                      {team.members
                        .filter(m => m.user.id !== user.id)
                        .map(m => (
                          <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
                        ))
                      }
                    </select>
                    <button
                      type="submit"
                      id="transfer-leader-btn"
                      disabled={actionLoading || !newLeaderId}
                      className="btn-danger w-full disabled:opacity-50"
                    >
                      Transfer Leadership
                    </button>
                  </form>
                </div>
              )}
            </>
          )}

          {/* Team Stats */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span>📊</span> Team Stats
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Best Score', value: `${formatScore(team.score)}%`, color: 'text-brand-400' },
                { label: 'Submissions', value: team.submissionCount, color: 'text-white' },
                { label: 'Members', value: team.members.length, color: 'text-white' },
                { label: 'Best At', value: team.bestSubmissionAt ? timeAgo(team.bestSubmissionAt) : '—', color: 'text-slate-300' },
              ].map(stat => (
                <div key={stat.label} className="bg-dark-600 rounded-xl p-3 text-center">
                  <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Submission History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card p-6"
      >
        <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
          <span>📜</span> Submission History
        </h2>

        {team.submissions.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-400 text-sm">No submissions yet.</p>
            <Link to={`/competitions/${competitionId}/submit`} className="btn-primary inline-block mt-4 text-sm">
              Make First Submission
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                  <th className="pb-3 pr-4">#</th>
                  <th className="pb-3 pr-4">Score</th>
                  <th className="pb-3 pr-4">Correct / Total</th>
                  <th className="pb-3 pr-4">Submitted By</th>
                  <th className="pb-3">Time</th>
                </tr>
              </thead>
              <tbody className="space-y-1">
                {team.submissions.map((sub, i) => (
                  <tr key={sub.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 pr-4 text-slate-500">{i + 1}</td>
                    <td className="py-3 pr-4">
                      <span className={`font-bold ${sub.score >= 80 ? 'text-emerald-400' : sub.score >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                        {formatScore(sub.score)}%
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{sub.correctRows} / {sub.totalRows}</td>
                    <td className="py-3 pr-4 text-slate-400">{sub.user?.name}</td>
                    <td className="py-3 text-slate-500">{timeAgo(sub.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  )
}
