// ============================================================
// App.jsx — Route configuration
// ============================================================
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'

// Pages
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import CompetitionDetailPage from './pages/CompetitionDetailPage'
import CreateCompetitionPage from './pages/CreateCompetitionPage'
import TeamDashboardPage from './pages/TeamDashboardPage'
import SubmitPage from './pages/SubmitPage'
import NotificationsPage from './pages/NotificationsPage'

// Protected route wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return children
}

// Public route — redirect authenticated users away from login/register
const PublicRoute = ({ children }) => {
  const { user } = useAuth()
  if (user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <div className="min-h-screen bg-dark-900">
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/" element={<HomePage />} />
        <Route path="/competitions/:id" element={<CompetitionDetailPage />} />

        {/* Auth */}
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Host only */}
        <Route path="/create-competition" element={
          <ProtectedRoute allowedRoles={['HOST']}>
            <CreateCompetitionPage />
          </ProtectedRoute>
        } />

        {/* Participant */}
        <Route path="/competitions/:id/submit" element={
          <ProtectedRoute allowedRoles={['PARTICIPANT']}>
            <SubmitPage />
          </ProtectedRoute>
        } />
        <Route path="/competitions/:id/team" element={
          <ProtectedRoute>
            <TeamDashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/notifications" element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
