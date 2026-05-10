import { useEffect, useMemo, useState } from 'react'
import { useLocation, Link, useNavigate } from 'react-router-dom'
import type { MeResponseDto, UpdateMonthlyIncomeRequestDto } from './types'

interface SidebarProps {
  accessToken: string | null
  email: string | null
  onLogout: () => void
  onToggleSidebar: () => void
  isSidebarOpen: boolean
}

export default function Sidebar({ accessToken, email, onLogout, onToggleSidebar, isSidebarOpen }: SidebarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [profile, setProfile] = useState<MeResponseDto | null>(null)
  const [isProfileLoading, setIsProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [isEditingSalary, setIsEditingSalary] = useState(false)
  const [salaryValue, setSalaryValue] = useState('')
  const [isSavingSalary, setIsSavingSalary] = useState(false)

  const firstNameFallback = useMemo(() => {
    if (profile?.firstName) {
      return profile.firstName
    }

    const localPart = email?.split('@')[0] ?? ''
    const segments = localPart.split(/[._-]+/).filter(Boolean)
    if (segments.length > 0) {
      return segments[0].replace(/^[a-z]/, (match) => match.toUpperCase())
    }

    return '-'
  }, [email, profile?.firstName])

  const lastNameFallback = useMemo(() => {
    if (profile?.lastName) {
      return profile.lastName
    }

    const localPart = email?.split('@')[0] ?? ''
    const segments = localPart.split(/[._-]+/).filter(Boolean)
    if (segments.length > 1) {
      return segments.slice(1).join(' ').replace(/^[a-z]/, (match) => match.toUpperCase())
    }

    const numericPart = localPart.match(/[0-9]+$/)?.[0]
    if (numericPart) {
      return numericPart
    }

    return '-'
  }, [email, profile?.lastName])

  const isActive = (path: string) => location.pathname === path

  const loadProfile = async () => {
    if (!accessToken) {
      setProfileError('Access token is missing. Please sign in again.')
      return
    }

    setIsProfileLoading(true)
    setProfileError('')

    try {
      const response = await fetch('http://localhost:5001/api/me', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      if (response.status === 401) {
        onLogout()
        navigate('/login')
        return
      }

      if (!response.ok) {
        const details = await response.text()
        throw new Error(details || `Request failed with status ${response.status}`)
      }

      const data = (await response.json()) as MeResponseDto
      setProfile(data)
      setSalaryValue(data.monthlyIncomeAmount.toString())
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setProfileError(`Failed to load profile: ${message}`)
    } finally {
      setIsProfileLoading(false)
    }
  }

  useEffect(() => {
    if (isProfileOpen && !profile) {
      void loadProfile()
    }
  }, [isProfileOpen, profile, accessToken])

  const handleSaveSalary = async () => {
    if (!accessToken) {
      setProfileError('Access token is missing. Please sign in again.')
      return
    }

    setIsSavingSalary(true)
    setProfileError('')

    try {
      const payload: UpdateMonthlyIncomeRequestDto = {
        baseIncomeAmount: Number(salaryValue),
        comment: profile?.monthlyIncomeComment ?? null,
      }

      const response = await fetch('http://localhost:5001/api/me/monthly-income', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (response.status === 401) {
        onLogout()
        navigate('/login')
        return
      }

      if (!response.ok) {
        const details = await response.text()
        throw new Error(details || `Request failed with status ${response.status}`)
      }

      const data = (await response.json()) as MeResponseDto
      setProfile(data)
      setSalaryValue(data.monthlyIncomeAmount.toString())
      setIsEditingSalary(false)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setProfileError(`Failed to update salary: ${message}`)
    } finally {
      setIsSavingSalary(false)
    }
  }

  return (
    <aside className={`sidebar ${!isSidebarOpen ? 'collapsed' : ''}`}>
      <button className="sidebar-toggle" onClick={onToggleSidebar} title={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}>
        {isSidebarOpen ? '◀' : '▶'}
      </button>

      <div className="sidebar-header">
        <h2 className="sidebar-title">Money</h2>
        <p className="sidebar-subtitle">Manager</p>
      </div>

      <nav className="sidebar-nav">
        <Link
          to="/dashboard"
          className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
        >
          <span className="nav-icon">📊</span>
          <span className="nav-label">Dashboard</span>
        </Link>

        <Link
          to="/expenses"
          className={`nav-link ${isActive('/expenses') ? 'active' : ''}`}
        >
          <span className="nav-icon">💰</span>
          <span className="nav-label">Expenses</span>
        </Link>

        <Link
          to="/incomes"
          className={`nav-link ${isActive('/incomes') ? 'active' : ''}`}
        >
          <span className="nav-icon">📥</span>
          <span className="nav-label">Incomes</span>
        </Link>

        <Link
          to="/transactions"
          className={`nav-link ${isActive('/transactions') ? 'active' : ''}`}
        >
          <span className="nav-icon">📝</span>
          <span className="nav-label">Transactions</span>
        </Link>

        <Link
          to="/analysis"
          className={`nav-link ${isActive('/analysis') ? 'active' : ''}`}
        >
          <span className="nav-icon">📈</span>
          <span className="nav-label">Analysis</span>
        </Link>
      </nav>

      <div className="sidebar-footer">
        <button type="button" className="user-info user-profile-trigger" onClick={() => setIsProfileOpen((current) => !current)}>
          <div className="user-avatar">👤</div>
          <div className="user-details">
            <p className="user-email">Profile</p>
            <p className="user-email-muted">{email ?? 'User'}</p>
          </div>
        </button>

        {isProfileOpen ? (
          <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setIsProfileOpen(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Profile</h2>
                <button type="button" className="icon-btn" onClick={() => setIsProfileOpen(false)}>✕</button>
              </div>

              {isProfileLoading ? (
                <p className="placeholder-text">Loading profile...</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.6rem' }}>
                  <div className="sidebar-profile-row">
                    <span className="sidebar-profile-label">Name</span>
                    <span className="sidebar-profile-value">{profile?.firstName ?? firstNameFallback}</span>
                  </div>
                  <div className="sidebar-profile-row">
                    <span className="sidebar-profile-label">Surname</span>
                    <span className="sidebar-profile-value">{profile?.lastName ?? lastNameFallback}</span>
                  </div>
                  <div className="sidebar-profile-row">
                    <span className="sidebar-profile-label">Email</span>
                    <span className="sidebar-profile-value sidebar-profile-email">{profile?.email ?? email ?? '-'}</span>
                  </div>
                  <div className="sidebar-profile-row sidebar-profile-salary-row">
                    <span className="sidebar-profile-label">Salary</span>
                    <div className="sidebar-profile-salary-controls">
                      {isEditingSalary ? (
                        <input
                          className="sidebar-profile-input"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={salaryValue}
                          onChange={(event) => setSalaryValue(event.target.value)}
                        />
                      ) : (
                        <span className="sidebar-profile-value">{(profile?.monthlyIncomeAmount ?? 0).toFixed(2)}</span>
                      )}
                      <button
                        type="button"
                        className="sidebar-profile-change"
                        onClick={() => {
                          if (isEditingSalary) {
                            void handleSaveSalary()
                            return
                          }

                          setIsEditingSalary(true)
                          setSalaryValue((profile?.monthlyIncomeAmount ?? 0).toFixed(2))
                        }}
                        disabled={isSavingSalary}
                      >
                        {isEditingSalary ? (isSavingSalary ? 'Saving...' : 'Save') : 'Change'}
                      </button>
                    </div>
                  </div>
                  {profileError ? <p className="error-text" style={{ margin: '0.25rem 0 0' }}>{profileError}</p> : null}
                </div>
              )}
            </div>
          </div>
        ) : null}

        <button className="sidebar-logout" onClick={onLogout}>
          <span>🚪</span>
          Logout
        </button>
      </div>
    </aside>
  )
}
