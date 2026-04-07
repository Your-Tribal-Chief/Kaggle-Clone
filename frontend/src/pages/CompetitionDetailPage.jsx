// ============================================================
// pages/CompetitionDetailPage.jsx
// ============================================================
import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { formatDate, isExpired } from '../utils/formatters'
import Leaderboard from '../components/Leaderboard'

export default function CompetitionDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [competition, setCompetition] = useState(null)
  const [myTeam, setMyTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await api.get(`/competitions/${id}`)
        setCompetition(data)

        // If participant, check if they have a team
        if (user?.role === 'PARTICIPANT') {
          try {
            const { data: team } = await api.get(`/teams/my-team/${id}`)
            setMyTeam(team)
          } catch (_) { /* not joined yet */ }
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [id, user])

  const handleJoin = async () => {
    setJoining(true)
    setJoinError(null)
    try {
      await api.post('/teams/join', { competitionId: id })
      const { data: team } = await api.get(`/teams/my-team/${id}`)
      setMyTeam(team)
    } catch (err) {
      setJoinError(err.response?.data?.error || 'Failed to join.')
    } finally {
      setJoining(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!competition) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Competition not found.</p>
      </div>
    )
  }

  const expired = isExpired(competition.deadline)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Competition Info */}
        <div className="lg:col-span-1 space-y-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Back button */}
            <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-slate-500 hover:text-white text-sm mb-6 transition-colors group">
              <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            <div className="glass-card p-6 space-y-5">
              {/* Status */}
              <div className="flex items-center justify-between">
                <span className={expired ? 'pill-closed' : 'pill-active'}>
                  {expired ? '🔒 Closed' : '🟢 Active'}
                </span>
                <span className="text-xs text-slate-500">{competition._count?.teams || 0} teams</span>
              </div>

              {/* Title */}
              <div>
                <h1 className="text-2xl font-black text-white leading-tight">{competition.title}</h1>
                <p className="text-slate-400 text-sm mt-2 leading-relaxed">{competition.description}</p>
              </div>

              {/* Meta */}
              <div className="space-y-3 pt-2 border-t border-white/5">
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-slate-400">Hosted by <span className="text-white font-medium">{competition.host?.name}</span></span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-slate-400">Deadline: <span className={`font-medium ${expired ? 'text-red-400' : 'text-white'}`}>{formatDate(competition.deadline)}</span></span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span className="text-slate-400">{competition._count?.submissions || 0} total submissions</span>
                </div>
              </div>

              {/* Actions */}
              {user?.role === 'PARTICIPANT' && (
                <div className="space-y-3 pt-2">
                  {myTeam ? (
                    <>
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                        <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-emerald-400 text-sm font-medium">Joined as <strong>{myTeam.name}</strong></span>
                      </div>
                      <Link to={`/competitions/${id}/team`} className="btn-secondary w-full text-center block text-sm py-2.5">
                        Team Dashboard →
                      </Link>
                      {!expired && (
                        <Link to={`/competitions/${id}/submit`} className="btn-primary w-full text-center block text-sm py-2.5" id="submit-btn">
                          Submit Prediction →
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      {joinError && <p className="text-red-400 text-xs">{joinError}</p>}
                      <button
                        id="join-competition-btn"
                        onClick={handleJoin}
                        disabled={joining || expired}
                        className="btn-primary w-full disabled:opacity-50"
                      >
                        {joining ? 'Joining...' : expired ? 'Competition Closed' : 'Join Competition'}
                      </button>
                    </>
                  )}
                </div>
              )}

              {!user && (
                <Link to="/register" className="btn-primary w-full text-center block">
                  Sign up to compete
                </Link>
              )}
            </div>
          </motion.div>
        </div>

        {/* Right: Leaderboard */}
        <motion.div
          className="lg:col-span-2"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Leaderboard competitionId={id} currentTeamId={myTeam?.id} />
        </motion.div>
      </div>
    </div>
  )
}
