// ============================================================
// pages/NotificationsPage.jsx — Invite notifications
// ============================================================
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/axios'
import { timeAgo } from '../utils/formatters'

const statusStyles = {
  PENDING: 'pill-pending',
  ACCEPTED: 'pill-active',
  REJECTED: 'pill-closed',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState(null) // notification id being responded to

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications/my')
      setNotifications(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchNotifications() }, [])

  const handleRespond = async (notifId, response) => {
    setResponding(notifId + response)
    try {
      await api.patch(`/notifications/${notifId}/respond`, { response })
      await fetchNotifications()
    } catch (err) {
      console.error(err)
    } finally {
      setResponding(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-28 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Notifications</h1>
            <p className="text-slate-400 text-sm mt-1">
              {notifications.filter(n => n.status === 'PENDING').length} pending invite{notifications.filter(n => n.status === 'PENDING').length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={fetchNotifications}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        {notifications.length === 0 ? (
          <div className="glass-card p-16 text-center">
            <div className="text-5xl mb-4">🔔</div>
            <p className="text-slate-400">No notifications yet.</p>
            <p className="text-slate-600 text-sm mt-2">Team invites will appear here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {notifications.map((notif, index) => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass-card p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shrink-0">
                        <span className="text-white text-sm font-bold">
                          {notif.from?.name.charAt(0).toUpperCase()}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 space-y-1">
                        <p className="text-sm text-white">
                          <span className="font-semibold">{notif.from?.name}</span>
                          {' '}invited you to join team{' '}
                          <span className="font-semibold text-brand-300">{notif.team?.name}</span>
                          {' '}in{' '}
                          <span className="text-slate-300">{notif.team?.competition?.title}</span>
                        </p>
                        <p className="text-xs text-slate-500">{timeAgo(notif.createdAt)}</p>
                      </div>
                    </div>

                    {/* Status / Actions */}
                    <div className="shrink-0">
                      {notif.status === 'PENDING' ? (
                        <div className="flex gap-2">
                          <button
                            id={`accept-invite-${notif.id}`}
                            onClick={() => handleRespond(notif.id, 'ACCEPTED')}
                            disabled={responding === notif.id + 'ACCEPTED'}
                            className="btn-success py-2 px-4 text-xs disabled:opacity-50"
                          >
                            {responding === notif.id + 'ACCEPTED' ? '...' : 'Accept'}
                          </button>
                          <button
                            id={`reject-invite-${notif.id}`}
                            onClick={() => handleRespond(notif.id, 'REJECTED')}
                            disabled={responding === notif.id + 'REJECTED'}
                            className="btn-danger py-2 px-4 text-xs disabled:opacity-50"
                          >
                            {responding === notif.id + 'REJECTED' ? '...' : 'Reject'}
                          </button>
                        </div>
                      ) : (
                        <span className={statusStyles[notif.status]}>
                          {notif.status.charAt(0) + notif.status.slice(1).toLowerCase()}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </div>
  )
}
