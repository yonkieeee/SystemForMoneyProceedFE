import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { MeResponseDto, UpdateMonthlyIncomeRequestDto } from './types'

interface MeProps {
  accessToken: string | null
  onLogout: () => void
  sidebarOpen: boolean
}

export default function Me({ accessToken, onLogout, sidebarOpen }: MeProps) {
  const [profile, setProfile] = useState<MeResponseDto | null>(null)
  const [monthlyIncomeAmount, setMonthlyIncomeAmount] = useState('')
  const [comment, setComment] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userId')
    localStorage.removeItem('email')
    onLogout()
    navigate('/login')
  }

  const loadProfile = async () => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('http://localhost:5001/api/me', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      if (response.status === 401) {
        handleLogout()
        return
      }

      if (!response.ok) {
        const details = await response.text()
        throw new Error(details || `Request failed with status ${response.status}`)
      }

      const data = (await response.json()) as MeResponseDto
      setProfile(data)
      setMonthlyIncomeAmount(data.monthlyIncomeAmount.toString())
      setComment(data.monthlyIncomeComment ?? '')
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load profile: ${message}`)
      setProfile(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (accessToken) {
      void loadProfile()
    }
  }, [accessToken])

  const handleSaveMonthlyIncome = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const payload: UpdateMonthlyIncomeRequestDto = {
        baseIncomeAmount: Number(monthlyIncomeAmount),
        comment: comment.trim() || null,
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
        handleLogout()
        return
      }

      if (!response.ok) {
        const details = await response.text()
        throw new Error(details || `Request failed with status ${response.status}`)
      }

      const data = (await response.json()) as MeResponseDto
      setProfile(data)
      setMonthlyIncomeAmount(data.monthlyIncomeAmount.toString())
      setComment(data.monthlyIncomeComment ?? '')
      setSuccess('Monthly income updated successfully.')
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to update monthly income: ${message}`)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="dashboard-shell" style={{ marginLeft: sidebarOpen ? 'calc(260px + (100vw - 260px - 1120px) / 2)' : 'calc((100vw - 1120px) / 2)' }}>
      <header className="hero-panel reveal-1">
        <div className="header-top">
          <div>
            <p className="eyebrow">SystemForMoneyProceedFE</p>
            <h1>My Profile</h1>
          </div>
          <div className="user-section">
            <button className="load-btn" onClick={handleLogout} style={{ minWidth: '120px' }}>
              Logout
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
        {success ? <p className="success-text">{success}</p> : null}
      </header>

      <section className="panel reveal-2">
        <div className="panel-header">
          <h2>Personal Information</h2>
        </div>

        {isLoading ? (
          <p className="placeholder-text">Loading profile...</p>
        ) : profile ? (
          <div className="categories-list" style={{ display: 'grid', gap: '16px' }}>
            <div className="category-card" style={{ padding: '20px' }}>
              <div className="category-content" style={{ display: 'grid', gap: '10px' }}>
                <p><strong>Email:</strong> {profile.email ?? '-'}</p>
                <p><strong>User ID:</strong> {profile.userId}</p>
                <p><strong>Currency:</strong> {profile.defaultCurrency}</p>
                <p><strong>Time zone:</strong> {profile.timeZone}</p>
                <p><strong>Created:</strong> {new Date(profile.createdAtUtc).toLocaleString('uk-UA')}</p>
                <p><strong>Monthly income period:</strong> {profile.currentMonth.toString().padStart(2, '0')}/{profile.currentYear}</p>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <section className="panel reveal-3">
        <div className="panel-header">
          <h2>Monthly Salary</h2>
        </div>

        <form className="transaction-form" onSubmit={handleSaveMonthlyIncome}>
          <label className="field">
            <span>Base income amount</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={monthlyIncomeAmount}
              onChange={(event) => setMonthlyIncomeAmount(event.target.value)}
              required
            />
          </label>

          <label className="field field-wide">
            <span>Comment</span>
            <textarea
              rows={3}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Optional note"
            />
          </label>

          <button type="submit" className="load-btn" disabled={isSaving} style={{ alignSelf: 'flex-start' }}>
            {isSaving ? 'Saving...' : 'Save Monthly Salary'}
          </button>
        </form>
      </section>
    </main>
  )
}
