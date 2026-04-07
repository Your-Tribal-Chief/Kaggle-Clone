// ============================================================
// components/Leaderboard.jsx
// Real-time polling leaderboard with Framer Motion layout animations
// Sort: Score DESC → bestSubmissionAt ASC → submissionCount ASC
// ============================================================
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { formatScore, timeAgo } from '../utils/formatters'

const POLL_INTERVAL_MS = 5000 // 5 second refresh

const RankBadge = ({ rank }) => {
  const classes =
    rank === 1 ? 'rank-gold' :
    rank === 2 ? 'rank-silver' :
    rank === 3 ? 'rank-bronze' : 'rank-default'

  const icon = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null

  return (
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${classes}`}>
      {icon || `#${rank}`}
    </div>
  )
}

const ScoreBar = ({ score }) => (
  <div className="score-bar-track w-24">
    <motion.div
      className="score-bar-fill"
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(score, 100)}%` }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
    />
  </div>
)

export default function Leaderboard({ competitionId, currentTeamId }) {
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [error, setError] = useState(null)
  const [isPolling, setIsPolling] = useState(true)

  const fetchLeaderboard = useCallback(async () => {
    try {
      const { data } = await api.get(`/submissions/leaderboard/${competitionId}`)
      setTeams(data)
      setLastUpdated(new Date())
      setError(null)
    } catch (err) {
      setError('Failed to load leaderboard.')
    } finally {
      setLoading(false)
    }
  }, [competitionId])

  // Initial fetch + polling
  useEffect(() => {
    fetchLeaderboard()
    if (!isPolling) return
    const interval = setInterval(fetchLeaderboard, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [fetchLeaderboard, isPolling])

  if (loading) {
    return (
      <div className="glass-card p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-400 text-sm">Loading leaderboard...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card p-8 text-center">
        <p className="text-red-400 text-sm">{error}</p>
        <button onClick={fetchLeaderboard} className="btn-secondary mt-4 text-xs py-2">
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
            <span className="text-lg">🏆</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Leaderboard</h2>
            {lastUpdated && (
              <p className="text-xs text-slate-500">
                Updated {timeAgo(lastUpdated)}
              </p>
            )}
          </div>
        </div>

        {/* Live indicator */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPolling(p => !p)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              isPolling
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-dark-600 text-slate-400 border border-white/5'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isPolling ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            {isPolling ? 'LIVE' : 'Paused'}
          </button>
          <button
            onClick={fetchLeaderboard}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
            title="Refresh now"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Leaderboard Table */}
      {teams.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="text-4xl mb-3">📊</div>
          <p className="text-slate-400">No submissions yet. Be the first!</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          {/* Column headers */}
          <div className="grid grid-cols-12 gap-4 px-5 py-3 border-b border-white/5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <div className="col-span-1">Rank</div>
            <div className="col-span-4">Team</div>
            <div className="col-span-3">Score</div>
            <div className="col-span-2 text-center">Submissions</div>
            <div className="col-span-2 text-right">Best At</div>
          </div>

          {/* Animated rows */}
          <AnimatePresence mode="popLayout">
            {teams.map((team, index) => {
              const isMyTeam = currentTeamId && team.id === currentTeamId
              return (
                <motion.div
                  key={team.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.35, ease: 'easeInOut', delay: index * 0.04 }}
                  className={`grid grid-cols-12 gap-4 px-5 py-4 items-center border-b border-white/5 last:border-0 transition-colors ${
                    isMyTeam
                      ? 'bg-brand-600/10 border-l-2 border-l-brand-500'
                      : 'hover:bg-white/[0.02]'
                  }`}
                >
                  {/* Rank */}
                  <div className="col-span-1">
                    <RankBadge rank={team.rank} />
                  </div>

                  {/* Team name & leader */}
                  <div className="col-span-4">
                    <div className="flex items-center gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-white text-sm">{team.name}</span>
                          {isMyTeam && (
                            <span className="text-xs px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 font-semibold">You</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {team.leader?.name} · {team.memberCount} member{team.memberCount !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Score */}
                  <div className="col-span-3">
                    <div className="space-y-1.5">
                      <div className="flex items-baseline gap-1">
                        <span className={`text-base font-bold ${
                          team.rank === 1 ? 'text-amber-400' :
                          team.rank === 2 ? 'text-slate-300' :
                          team.rank === 3 ? 'text-orange-400' : 'text-white'
                        }`}>
                          {formatScore(team.score)}
                        </span>
                        <span className="text-xs text-slate-500">%</span>
                      </div>
                      <ScoreBar score={team.score} />
                    </div>
                  </div>

                  {/* Submission count */}
                  <div className="col-span-2 text-center">
                    <span className="text-sm font-semibold text-slate-300">{team.submissionCount}</span>
                  </div>

                  {/* Best submission time */}
                  <div className="col-span-2 text-right">
                    <span className="text-xs text-slate-500">
                      {team.bestSubmissionAt ? timeAgo(team.bestSubmissionAt) : '—'}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Sort legend */}
      <p className="text-xs text-slate-600 text-center">
        Ranked by: <span className="text-slate-500">Score ↓</span> · <span className="text-slate-500">Time ↑</span> · <span className="text-slate-500">Submissions ↑</span>
      </p>
    </div>
  )
}
