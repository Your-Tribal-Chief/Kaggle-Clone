// ============================================================
// pages/CreateCompetitionPage.jsx — HOST only
// ============================================================
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/axios'

export default function CreateCompetitionPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    description: '',
    deadline: '',
  })
  const [groundTruthFile, setGroundTruthFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [dragOver, setDragOver] = useState(false)

  const handleFileChange = (file) => {
    if (file && file.name.endsWith('.csv')) {
      setGroundTruthFile(file)
      setError(null)
    } else {
      setError('Only CSV files are accepted as ground truth.')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!groundTruthFile) {
      setError('Please upload a ground truth CSV file.')
      return
    }
    setLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('title', form.title)
      formData.append('description', form.description)
      formData.append('deadline', form.deadline)
      formData.append('groundTruth', groundTruthFile)

      const token = localStorage.getItem('token')
      const BASE_URL = import.meta.env.VITE_API_URL || ''

      const res = await fetch(`${BASE_URL}/api/competitions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create competition.')
      }

      const competition = await res.json()
      navigate(`/competitions/${competition.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Get min date (tomorrow)
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().slice(0, 16)

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-28 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white">Create Competition</h1>
          <p className="text-slate-400 text-sm mt-2">Set up a new ML competition and upload your ground truth CSV.</p>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
          >
            {error}
          </motion.div>
        )}

        <div className="glass-card p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <label htmlFor="comp-title" className="form-label">Competition Title</label>
              <input
                id="comp-title"
                type="text"
                required
                placeholder="e.g., Sentiment Analysis Challenge 2024"
                className="form-input"
                value={form.title}
                onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
              />
            </div>

            {/* Description */}
            <div>
              <label htmlFor="comp-description" className="form-label">Description</label>
              <textarea
                id="comp-description"
                required
                rows={5}
                placeholder="Describe the problem statement, dataset format, evaluation criteria..."
                className="form-input resize-none"
                value={form.description}
                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>

            {/* Deadline */}
            <div>
              <label htmlFor="comp-deadline" className="form-label">Submission Deadline</label>
              <input
                id="comp-deadline"
                type="datetime-local"
                required
                min={minDate}
                className="form-input"
                value={form.deadline}
                onChange={(e) => setForm(f => ({ ...f, deadline: e.target.value }))}
              />
            </div>

            {/* Ground Truth CSV Upload */}
            <div>
              <label className="form-label">Ground Truth CSV</label>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFileChange(e.dataTransfer.files[0]) }}
                onClick={() => document.getElementById('gt-file-input').click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
                  dragOver ? 'border-brand-500 bg-brand-500/5' :
                  groundTruthFile ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-white/10 hover:border-brand-600/40'
                }`}
              >
                <input
                  id="gt-file-input"
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files[0])}
                />
                {groundTruthFile ? (
                  <div className="space-y-2">
                    <div className="text-3xl">✅</div>
                    <p className="text-emerald-400 font-medium text-sm">{groundTruthFile.name}</p>
                    <p className="text-slate-500 text-xs">{(groundTruthFile.size / 1024).toFixed(1)} KB</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setGroundTruthFile(null) }}
                      className="text-xs text-slate-500 hover:text-red-400 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-3xl">📊</div>
                    <p className="text-white font-medium text-sm">Drop ground truth CSV here</p>
                    <p className="text-slate-500 text-xs">or<span className="text-brand-400 ml-1">browse</span></p>
                    <p className="text-slate-600 text-xs">Must have a <code className="text-brand-400">"label"</code> column</p>
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-2">
                This CSV will be used to evaluate all participant submissions. Keep it secret!
              </p>
            </div>

            <button
              type="submit"
              id="create-competition-btn"
              disabled={loading}
              className="btn-primary w-full text-base py-3.5 disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating Competition...
                </span>
              ) : 'Launch Competition 🚀'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
