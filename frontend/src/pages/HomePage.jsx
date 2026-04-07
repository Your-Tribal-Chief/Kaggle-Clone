// ============================================================
// pages/HomePage.jsx — Competition listing
// ============================================================
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { formatDate, isExpired, truncate } from '../utils/formatters'

const CompetitionCard = ({ competition, index }) => {
  const expired = isExpired(competition.deadline)

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <Link to={`/competitions/${competition.id}`} className="block group">
        <div className="glass-card p-6 h-full flex flex-col gap-4 hover:border-brand-600/30 transition-all duration-300">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500/20 to-violet-500/20 flex items-center justify-center shrink-0 border border-brand-500/10">
              <span className="text-xl">🏆</span>
            </div>
            <span className={expired ? 'pill-closed' : 'pill-active'}>
              {expired ? 'Closed' : 'Active'}
            </span>
          </div>

          {/* Content */}
          <div className="flex-1 space-y-2">
            <h3 className="font-bold text-white text-lg leading-tight group-hover:text-brand-300 transition-colors">
              {competition.title}
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              {truncate(competition.description, 120)}
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {competition.host?.name}
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {competition._count?.teams || 0} teams
              </span>
              <span className="flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {formatDate(competition.deadline)}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const [competitions, setCompetitions] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.get('/competitions')
      .then(({ data }) => setCompetitions(data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filtered = competitions.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.description.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-16"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-300 text-sm font-medium mb-6"
        >
          <span className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-pulse" />
          {competitions.filter(c => !isExpired(c.deadline)).length} Active Competitions
        </motion.div>

        <h1 className="text-5xl md:text-6xl font-black text-white mb-4 leading-tight">
          Compete. Learn.{' '}
          <span className="gradient-text text-shadow-glow">Dominate.</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
          Join machine learning competitions, upload your predictions, and battle for the top spot on live leaderboards.
        </p>

        {!user && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <Link to="/register" className="btn-primary text-base px-8 py-3.5">
              Start Competing →
            </Link>
            <Link to="/login" className="btn-secondary text-base px-8 py-3.5">
              Sign In
            </Link>
          </div>
        )}
      </motion.div>

      {/* Search Bar */}
      <div className="max-w-xl mx-auto mb-10">
        <div className="relative">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            id="competition-search"
            placeholder="Search competitions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pl-10"
          />
        </div>
      </div>

      {/* Competition Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card p-6 h-56 animate-pulse">
              <div className="h-4 bg-dark-500 rounded w-3/4 mb-3" />
              <div className="h-3 bg-dark-500 rounded w-full mb-2" />
              <div className="h-3 bg-dark-500 rounded w-5/6" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24">
          <div className="text-5xl mb-4">🔍</div>
          <p className="text-slate-400 text-lg">No competitions found.</p>
          {user?.role === 'HOST' && (
            <Link to="/create-competition" className="btn-primary inline-block mt-6">
              Create First Competition
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((competition, index) => (
            <CompetitionCard key={competition.id} competition={competition} index={index} />
          ))}
        </div>
      )}
    </div>
  )
}
