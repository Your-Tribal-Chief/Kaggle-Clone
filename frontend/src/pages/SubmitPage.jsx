// ============================================================
// pages/SubmitPage.jsx — Drag-and-drop prediction CSV upload
// ============================================================
import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { formatScore, timeAgo } from '../utils/formatters'
import CsvDropzone from '../components/CsvDropzone'

export default function SubmitPage() {
  const { id: competitionId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [competition, setCompetition] = useState(null)
  const [myTeam, setMyTeam] = useState(null)
  const [recentSubmissions, setRecentSubmissions] = useState([])
  const [lastResult, setLastResult] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const load = async () => {
      try {
        const [compRes, teamRes] = await Promise.all([
          api.get(`/competitions/${competitionId}`),
          api.get(`/teams/my-team/${competitionId}`),
        ])
        setCompetition(compRes.data)
        setMyTeam(teamRes.data)

        // Fetch team's submission history
        const histRes = await api.get(`/submissions/history/${teamRes.data.id}`)
        setRecentSubmissions(histRes.data.slice(0, 5))
      } catch (err) {
        if (err.response?.status === 404) {
          navigate(`/competitions/${competitionId}`)
        }
        setError('Failed to load page.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [competitionId, navigate])

  /**
   * Upload handler — uses XMLHttpRequest so CsvDropzone can track progress
   */
  const handleUpload = (file, onProgress) => {
    return new Promise((resolve, reject) => {
      setUploading(true)
      setError(null)

      const formData = new FormData()
      formData.append('prediction', file)
      formData.append('competitionId', competitionId)

      const xhr = new XMLHttpRequest()

      // Track upload progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 85) // Up to 85% for upload
          onProgress(pct)
        }
      })

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText)
          onProgress(100)
          setLastResult(data.submission)
          // Refresh recent submissions
          api.get(`/submissions/history/${myTeam.id}`)
            .then(r => setRecentSubmissions(r.data.slice(0, 5)))
            .catch(() => {})
          setUploading(false)
          resolve(data)
        } else {
          const err = JSON.parse(xhr.responseText)
          setUploading(false)
          reject(new Error(err.error || 'Submission failed.'))
        }
      })

      xhr.addEventListener('error', () => {
        setUploading(false)
        reject(new Error('Network error. Please try again.'))
      })

      const token = localStorage.getItem('token')
      const BASE_URL = import.meta.env.VITE_API_URL || ''
      xhr.open('POST', `${BASE_URL}/api/submissions/submit`)
      xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      xhr.send(formData)
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-slate-500 hover:text-white text-sm mb-8 transition-colors group">
        <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Competition
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Upload */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <div>
            <h1 className="text-2xl font-bold text-white">Submit Prediction</h1>
            <p className="text-slate-400 text-sm mt-1">
              Competing as <span className="text-white font-semibold">{myTeam?.name}</span> in{' '}
              <span className="text-brand-300 font-medium">{competition?.title}</span>
            </p>
          </div>

          {/* Instructions card */}
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span>📋</span> Submission Guidelines
            </h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <span className="text-brand-400 mt-0.5">•</span>
                CSV must have a <code className="px-1.5 py-0.5 rounded bg-dark-600 text-brand-300 font-mono">label</code> column matching the ground truth format
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-400 mt-0.5">•</span>
                Row count must exactly match the ground truth CSV
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-400 mt-0.5">•</span>
                Score = (Correct Rows / Total Rows) × 100
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-400 mt-0.5">•</span>
                Your best score is used for leaderboard ranking
              </li>
            </ul>
          </div>

          <div className="glass-card p-6">
            <CsvDropzone onUpload={handleUpload} uploading={uploading} />
          </div>

          {/* Latest result */}
          {lastResult && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-5 space-y-3 border-brand-500/20"
            >
              <h3 className="text-sm font-semibold text-white">Latest Submission Result</h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Score', value: `${formatScore(lastResult.score)}%`, highlight: true },
                  { label: 'Correct', value: lastResult.correctRows },
                  { label: 'Total', value: lastResult.totalRows },
                ].map(item => (
                  <div key={item.label} className="bg-dark-600 rounded-xl p-3 text-center">
                    <p className={`text-xl font-bold ${item.highlight ? 'gradient-text' : 'text-white'}`}>{item.value}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Right: Submission History */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-white mb-5">Recent Submissions</h2>

            {recentSubmissions.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-3">📤</div>
                <p className="text-slate-400 text-sm">No submissions yet.<br />Upload your first prediction!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentSubmissions.map((sub, i) => (
                  <motion.div
                    key={sub.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-center justify-between p-3 rounded-xl bg-dark-600/50 border border-white/5"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-white">{formatScore(sub.score)}%</p>
                      <p className="text-xs text-slate-500">by {sub.user?.name} · {timeAgo(sub.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">{sub.correctRows}/{sub.totalRows}</p>
                      <p className="text-xs text-slate-600">rows correct</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            <div className="mt-5 pt-5 border-t border-white/5 flex gap-3">
              <Link to={`/competitions/${competitionId}/team`} className="btn-secondary flex-1 text-center text-sm py-2.5">
                Team Dashboard
              </Link>
              <Link to={`/competitions/${competitionId}`} className="btn-secondary flex-1 text-center text-sm py-2.5">
                Leaderboard
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
