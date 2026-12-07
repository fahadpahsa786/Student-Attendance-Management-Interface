import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2, LogOut } from 'lucide-react'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import MarkAttendance from './pages/MarkAttendance'
import Records from './pages/Records'
import Reports from './pages/Reports'
import Profile from './pages/Profile'
import About from './pages/About'
import Login from './pages/Login'
import type { ReactNode } from 'react'

function Protected({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin' && user.role !== 'teacher') {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-xl font-bold text-ink">Access denied</h1>
          <p className="mt-2 text-sm text-muted">Only teachers and administrators can manage attendance.</p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </div>
    )
  }
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                element={
                  <Protected>
                    <DataProvider>
                      <Layout />
                    </DataProvider>
                  </Protected>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="students" element={<Students />} />
                <Route path="attendance" element={<MarkAttendance />} />
                <Route path="records" element={<Records />} />
                <Route path="reports" element={<Reports />} />
                <Route path="profile" element={<Profile />} />
                <Route path="about" element={<About />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
