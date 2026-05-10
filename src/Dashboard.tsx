import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { UserStatisticsResponseDto } from './types'

interface DashboardProps {
  accessToken: string | null
  onLogout: () => void
  sidebarOpen: boolean
}

export default function Dashboard({ accessToken, onLogout, sidebarOpen }: DashboardProps) {
  const [summary, setSummary] = useState<UserStatisticsResponseDto | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<string>('')
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userId')
    localStorage.removeItem('email')
    onLogout()
    navigate('/login')
  }

  const loadSummary = async () => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('http://localhost:5001/api/statistics/summary', {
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

      const data = (await response.json()) as UserStatisticsResponseDto
      setSummary(data)
      setLastUpdated(new Date().toLocaleString('uk-UA'))
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load summary: ${message}`)
      setSummary(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (accessToken) {
      void loadSummary()
    }
  }, [])

  return (
    <main className="dashboard-shell" style={{ marginLeft: sidebarOpen ? 'calc(260px + (100vw - 260px - 1120px) / 2)' : 'calc((100vw - 1120px) / 2)' }}>
      <header className="hero-panel reveal-1">
        <div className="header-top">
          <div>
            <p className="eyebrow">SystemForMoneyProceedFE</p>
            <h1>Statistics Summary</h1>
            {lastUpdated ? <p className="hero-subtitle">Last update: {lastUpdated}</p> : null}
          </div>
          <div className="user-section">
            <button className="load-btn" onClick={loadSummary} disabled={isLoading}>
              {isLoading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
      </header>

      <section className="summary-grid reveal-2">
        <article className="metric-card income">
          <h2>totalIncome</h2>
          <p className="metric-value">{summary?.totalIncome ?? 0}</p>
        </article>

        <article className="metric-card expense">
          <h2>totalExpense</h2>
          <p className="metric-value">{summary?.totalExpense ?? 0}</p>
          <p className="metric-meta">
            Expense % of Income:{' '}
            {summary && Number(summary.totalIncome) > 0
              ? `${((Number(summary.totalExpense) / Number(summary.totalIncome)) * 100).toFixed(1)}%`
              : '0%'}
          </p>
        </article>

        <article className="metric-card balance">
          <h2>balance</h2>
          <p className="metric-value">{summary?.balance ?? 0}</p>
        </article>
      </section>

      <section className="panel reveal-3">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h2>Expenses Summary</h2>
            <div className="info-tooltip">
              <span className="info-icon">?</span>
              <div className="tooltip-content">
                <div className="tooltip-item">
                  <span className="color-dot" style={{ backgroundColor: '#05a26d' }}></span>
                  <span>0-20%: Low expense</span>
                </div>
                <div className="tooltip-item">
                  <span className="color-dot" style={{ backgroundColor: '#2f6fed' }}></span>
                  <span>20-40%: Medium expense</span>
                </div>
                <div className="tooltip-item">
                  <span className="color-dot" style={{ backgroundColor: '#f59e0b' }}></span>
                  <span>40-60%: High expense</span>
                </div>
                <div className="tooltip-item">
                  <span className="color-dot" style={{ backgroundColor: '#e05283' }}></span>
                  <span>60%+: Very high expense</span>
                </div>
              </div>
            </div>
          </div>
          <button
            className="details-btn"
            onClick={() => navigate('/expenses')}
            aria-label="More details about expenses"
            style={{ marginLeft: 'auto' }}
          >
            More &gt;
          </button>
        </div>

        {summary && summary.expensesByCategory.length > 0 ? (
          <ul className="clean-list">
            {summary.expensesByCategory.slice(0, 4).map((item, index) => {
              // Percent is now calculated relative to monthly income (TotalIncome)
              const percent =
                summary.totalIncome > 0 ? (Number(item.amount) / Number(summary.totalIncome)) * 100 : 0
              // Bar width is capped to 100% for visual consistency but numeric percent shows actual value
              const width = Math.max(4, Math.min(100, Math.round(percent)))
              
              // Determine color based on percentage
              let barColor = '#05a26d' // green - default
              if (percent < 20) {
                barColor = '#05a26d' // green - low
              } else if (percent < 40) {
                barColor = '#2f6fed' // blue - medium
              } else if (percent < 60) {
                barColor = '#f59e0b' // amber - high
              } else {
                barColor = '#e05283' // red/pink - very high
              }

              return (
                <li key={`${item.categoryName}-${index}`} className="expense-row">
                  <div className="expense-top">
                    <span>{item.categoryName}</span>
                    <strong>{percent.toFixed(1)}%</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${width}%`, backgroundColor: barColor }}></div>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="placeholder-text">No category rows returned by endpoint.</p>
        )}
      </section>
    </main>
  )
}
