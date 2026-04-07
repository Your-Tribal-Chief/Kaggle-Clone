// ============================================================
// components/Navbar.jsx — Top navigation bar
// ============================================================
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [notifCount, setNotifCount] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  // Detect scroll to add background blur
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Poll notification count
  useEffect(() => {
    if (!user || user.role !== 'PARTICIPANT') return
    const fetchCount = async () => {
      try {
        const { data } = await api.get('/notifications/my')
        const pending = data.filter(n => n.status === 'PENDING').length
        setNotifCount(pending)
      } catch (_) { /* silent */ }
    }
    fetchCount()
    const interval = setInterval(fetchCount, 30000)
    return () => clearInterval(interval)
  }, [user])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navLinks = user?.role === 'HOST'
    ? [{ label: 'Competitions', to: '/' }, { label: 'Create Competition', to: '/create-competition' }]
    : [{ label: 'Competitions', to: '/' }]

  return (
    <motion.nav
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-dark-900/90 backdrop-blur-xl border-b border-white/5 shadow-xl shadow-black/20' 
                 : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-lg shadow-brand-900/40 group-hover:shadow-brand-700/50 transition-shadow">
              <span className="text-white font-black text-sm">C</span>
            </div>
            <span className="font-bold text-lg gradient-text">CompeteIQ</span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  location.pathname === link.to
                    ? 'bg-brand-600/20 text-brand-300'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right Section */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                {/* Notifications */}
                {user.role === 'PARTICIPANT' && (
                  <Link to="/notifications" className="relative">
                    <button className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                    </button>
                    <AnimatePresence>
                      {notifCount > 0 && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          className="notif-badge"
                        >
                          {notifCount}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Link>
                )}

                {/* User badge */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-dark-700 border border-white/5">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center">
                    <span className="text-white text-xs font-bold">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm text-slate-300 font-medium">{user.name}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${
                    user.role === 'HOST' 
                      ? 'bg-violet-500/20 text-violet-300' 
                      : 'bg-brand-500/20 text-brand-300'
                  }`}>
                    {user.role}
                  </span>
                </div>

                <button onClick={handleLogout} className="btn-secondary py-1.5 text-xs">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2 text-sm">Login</Link>
                <Link to="/register" className="btn-primary py-2 text-sm">Sign Up</Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-white/5 py-4 space-y-2"
            >
              {navLinks.map(link => (
                <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/5">
                  {link.label}
                </Link>
              ))}
              {user ? (
                <>
                  <Link to="/notifications" onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/5">
                    Notifications {notifCount > 0 && <span className="ml-2 text-xs bg-red-500 text-white px-1.5 py-0.5 rounded-full">{notifCount}</span>}
                  </Link>
                  <button onClick={() => { handleLogout(); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10">
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-slate-300">Login</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-brand-300">Sign Up</Link>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  )
}
