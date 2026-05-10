import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import Register from './Register'
import Login from './Login'
import Dashboard from './Dashboard'
import Expenses from './Expenses'
import Incomes from './Incomes'
import Transactions from './Transactions.tsx'
import Analysis from './Analysis'
import Sidebar from './Sidebar'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    const savedToken = localStorage.getItem('accessToken')
    const savedEmail = localStorage.getItem('email')

    if (savedToken && savedEmail) {
      setAccessToken(savedToken)
      setEmail(savedEmail)
      setIsAuthenticated(true)
    }

    setIsLoading(false)
  }, [])

  const handleLogin = (token: string, _userId: string, userEmail: string) => {
    setAccessToken(token)
    setEmail(userEmail)
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userId')
    localStorage.removeItem('email')
    setAccessToken(null)
    setEmail(null)
    setIsAuthenticated(false)
  }

  if (isLoading) {
    return <div className="loading">Loading...</div>
  }

  return (
    <BrowserRouter>
      {isAuthenticated && <Sidebar accessToken={accessToken} email={email} onLogout={handleLogout} onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} isSidebarOpen={sidebarOpen} />}
      <Routes>
        {isAuthenticated ? (
          <>
            <Route
              path="/dashboard"
              element={<Dashboard accessToken={accessToken} onLogout={handleLogout} sidebarOpen={sidebarOpen} />}
            />
            <Route
              path="/expenses"
              element={<Expenses accessToken={accessToken} onLogout={handleLogout} sidebarOpen={sidebarOpen} />}
            />
            <Route
              path="/incomes"
              element={<Incomes accessToken={accessToken} onLogout={handleLogout} sidebarOpen={sidebarOpen} />}
            />
            <Route
              path="/transactions"
              element={<Transactions accessToken={accessToken} onLogout={handleLogout} sidebarOpen={sidebarOpen} />}
            />
            <Route
              path="/analysis"
              element={<Analysis accessToken={accessToken} onLogout={handleLogout} sidebarOpen={sidebarOpen} />}
            />
            <Route path="/me" element={<Navigate to="/dashboard" replace />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Navigate to="/dashboard" replace />} />
            <Route path="/register" element={<Navigate to="/dashboard" replace />} />
          </>
        ) : (
          <>
            <Route path="/register" element={<Register onLogin={handleLogin} />} />
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/dashboard" element={<Navigate to="/login" replace />} />
            <Route path="/incomes" element={<Navigate to="/login" replace />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  )
}
