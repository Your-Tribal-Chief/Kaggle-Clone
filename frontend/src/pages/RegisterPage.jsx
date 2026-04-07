// ============================================================
// pages/RegisterPage.jsx
// ============================================================
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { register, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'PARTICIPANT' })
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    const result = await register(form.name, form.email, form.password, form.role)
    if (result.success) {
      navigate('/')
    } else {
      setError(result.error)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-20 pb-12">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center mb-4 shadow-xl shadow-brand-900/40">
              <span className="text-white font-black text-xl">C</span>
            </div>
            <h1 className="text-3xl font-bold text-white">Join CompeteIQ</h1>
            <p className="text-slate-400 mt-2 text-sm">Create your account to start competing</p>
          </div>

          <div className="glass-card p-8 space-y-6">
            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
              >
                {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role Toggle */}
              <div>
                <label className="form-label">I want to</label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-dark-600 rounded-xl">
                  {['PARTICIPANT', 'HOST'].map(role => (
                    <button
                      key={role}
                      type="button"
                      id={`role-${role.toLowerCase()}-btn`}
                      onClick={() => setForm(f => ({ ...f, role }))}
                      className={`py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                        form.role === role
                          ? 'bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow-lg'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {role === 'PARTICIPANT' ? '🏁 Compete' : '🏆 Host'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-600 mt-1.5 text-center">
                  {form.role === 'PARTICIPANT' ? 'Join competitions and submit predictions' : 'Create and manage competitions'}
                </p>
              </div>

              <div>
                <label htmlFor="reg-name" className="form-label">Full name</label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  placeholder="Alex Johnson"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="form-label">Email address</label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="form-label">Password</label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                  className="form-input"
                  value={form.password}
                  onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                />
              </div>

              <button
                type="submit"
                id="register-submit-btn"
                disabled={loading}
                className="btn-primary w-full mt-2"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating account...
                  </span>
                ) : 'Create Account'}
              </button>
            </form>

            <div className="text-center text-sm text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
                Sign in
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
