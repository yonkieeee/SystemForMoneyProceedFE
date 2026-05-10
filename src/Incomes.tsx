import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type {
  CreateIncomeRequestDto,
  CreateIncomeSourceRequestDto,
  IncomeSourceResponseDto,
  IncomesResponseDto,
} from './types'

interface IncomesProps {
  accessToken: string | null
  onLogout: () => void
  sidebarOpen: boolean
}

const createDateTimeLocalValue = () => {
  const now = new Date()
  const pad = (value: number) => value.toString().padStart(2, '0')

  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(
    now.getMinutes()
  )}`
}

export default function Incomes({ accessToken, onLogout, sidebarOpen }: IncomesProps) {
  const [incomes, setIncomes] = useState<IncomesResponseDto | null>(null)
  const [incomeSources, setIncomeSources] = useState<IncomeSourceResponseDto[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingSources, setIsLoadingSources] = useState(false)
  const [error, setError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [expandedSource, setExpandedSource] = useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [useCustomIncomeSource, setUseCustomIncomeSource] = useState(false)
  const [createDate, setCreateDate] = useState('')
  const [createAmount, setCreateAmount] = useState('')
  const [createDescription, setCreateDescription] = useState('')
  const [createIncomeSourceId, setCreateIncomeSourceId] = useState('')
  const [createIncomeSourceName, setCreateIncomeSourceName] = useState('')
  const [offset, setOffset] = useState(0)
  const [limit] = useState(10)
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userId')
    localStorage.removeItem('email')
    onLogout()
    navigate('/login')
  }

  const loadIncomes = async () => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch(`http://localhost:5001/api/incomes?offset=${offset}&limit=${limit}`, {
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

      const data = (await response.json()) as IncomesResponseDto
      setIncomes(data)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load incomes: ${message}`)
      setIncomes(null)
    } finally {
      setIsLoading(false)
    }
  }

  const loadIncomeSources = async () => {
    if (!accessToken) {
      return
    }

    setIsLoadingSources(true)

    try {
      const response = await fetch('http://localhost:5001/api/sources/income', {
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

      const data = (await response.json()) as IncomeSourceResponseDto[]
      setIncomeSources(data)

      if (data.length > 0 && !useCustomIncomeSource) {
        setCreateIncomeSourceId((current) => current || data[0].id)
      }

      if (data.length === 0) {
        setUseCustomIncomeSource(true)
      }
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setSubmitError(`Failed to load income sources: ${message}`)
      setIncomeSources([])
    } finally {
      setIsLoadingSources(false)
    }
  }

  useEffect(() => {
    if (accessToken) {
      void loadIncomes()
    }
  }, [offset, limit])

  useEffect(() => {
    if (isCreateOpen) {
      setCreateDate(createDateTimeLocalValue())
      void loadIncomeSources()
    }
  }, [isCreateOpen])

  const toggleSource = (sourceName: string) => {
    setExpandedSource(expandedSource === sourceName ? null : sourceName)
  }

  const openCreateModal = () => {
    setSubmitError('')
    setIsCreateOpen(true)
    setCreateDate(createDateTimeLocalValue())
  }

  const closeCreateModal = () => {
    setIsCreateOpen(false)
    setSubmitError('')
    setCreateDate('')
    setCreateAmount('')
    setCreateDescription('')
    setCreateIncomeSourceId('')
    setCreateIncomeSourceName('')
    setUseCustomIncomeSource(false)
  }

  const ensureIncomeSourceId = async () => {
    if (!useCustomIncomeSource) {
      return createIncomeSourceId
    }

    const sourceName = createIncomeSourceName.trim()
    if (!sourceName) {
      throw new Error('Please enter an income source name.')
    }

    const requestPayload: CreateIncomeSourceRequestDto = {
      name: sourceName,
    }

    const response = await fetch('http://localhost:5001/api/sources/income', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestPayload),
    })

    if (!response.ok) {
      const details = await response.text()
      throw new Error(details || `Request failed with status ${response.status}`)
    }

    const created = (await response.json()) as IncomeSourceResponseDto
    setIncomeSources((current) => [created, ...current])
    return created.id
  }

  const handleCreateIncome = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!accessToken) {
      setSubmitError('Access token is missing. Please sign in again.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      const incomeSourceId = await ensureIncomeSourceId()

      const payload: CreateIncomeRequestDto = {
        date: createDate ? new Date(createDate).toISOString() : null,
        amount: Number(createAmount),
        incomeSourceId: incomeSourceId || null,
        description: createDescription.trim() || null,
      }

      const response = await fetch('http://localhost:5001/api/incomes', {
        method: 'POST',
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

      closeCreateModal()
      void loadIncomes()
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setSubmitError(`Failed to create income: ${message}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="dashboard-shell" style={{ marginLeft: sidebarOpen ? 'calc(260px + (100vw - 260px - 1120px) / 2)' : 'calc((100vw - 1120px) / 2)' }}>
      <header className="hero-panel reveal-1">
        <div className="header-top">
          <div>
            <p className="eyebrow">SystemForMoneyProceedFE</p>
            <h1>All Incomes</h1>
          </div>
          <div className="user-section">
            <button className="load-btn" onClick={openCreateModal} disabled={isLoading || isSubmitting}>
              Create Income
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
      </header>

      {isCreateOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={closeCreateModal}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-income-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2 id="create-income-title">Create Income</h2>
              <button type="button" className="icon-btn" onClick={closeCreateModal} aria-label="Close create income form">
                ×
              </button>
            </div>

            {submitError ? <p className="error-text">{submitError}</p> : null}

            <form className="transaction-form" onSubmit={handleCreateIncome}>
              <label className="field">
                <span>Date (optional)</span>
                <input
                  type="datetime-local"
                  value={createDate}
                  onChange={(event) => setCreateDate(event.target.value)}
                />
              </label>

              <label className="field">
                <span>Amount</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={createAmount}
                  onChange={(event) => setCreateAmount(event.target.value)}
                  required
                />
              </label>

              <label className="field field-wide">
                <span>Income Source</span>
                {useCustomIncomeSource ? (
                  <input
                    type="text"
                    value={createIncomeSourceName}
                    onChange={(event) => setCreateIncomeSourceName(event.target.value)}
                    placeholder="Enter new source"
                    required
                    style={{width: '100%'}}
                  />
                ) : (
                  <select
                    value={createIncomeSourceId}
                    onChange={(event) => setCreateIncomeSourceId(event.target.value)}
                    disabled={isLoadingSources}
                  >
                    <option value="">No source</option>
                    {incomeSources.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              <label
                className="field field-wide field-inline"
                style={{display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap'}}
              >
                <span style={{whiteSpace: 'nowrap', flex: '0 0 auto'}}>Another category</span>
                <input
                  type="checkbox"
                  checked={useCustomIncomeSource}
                  onChange={(event) => {
                    setUseCustomIncomeSource(event.target.checked)
                    setCreateIncomeSourceId('')
                  }}
                  style={{marginLeft: '8px', flex: '0 0 auto', width: '18px', height: '18px'}}
                />
              </label>

              <label className="field field-wide">
                <span>Description</span>
                <textarea
                  rows={3}
                  value={createDescription}
                  onChange={(event) => setCreateDescription(event.target.value)}
                  placeholder="Optional note"
                />
              </label>

              <div className="modal-actions">
                <button type="button" className="pagination-btn" onClick={closeCreateModal}>
                  Cancel
                </button>
                <button type="submit" className="load-btn" disabled={isSubmitting}>
                  {isSubmitting ? 'Creating...' : 'Create Income'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <section className="panel reveal-3">
        <div className="panel-header">
          <h2>Incomes by Source</h2>
        </div>

        {incomes && Object.keys(incomes).length > 0 ? (
          <div className="categories-list">
            {Object.entries(incomes).map(([sourceName, source]) => (
              <div key={sourceName} className="category-card">
                <button className="category-header" onClick={() => toggleSource(sourceName)}>
                  <span className="category-title">{sourceName}</span>
                  <span className="category-info">
                    <strong>{source.totalAmount.toFixed(2)}</strong>
                    <span className="expand-icon">{expandedSource === sourceName ? '▼' : '▶'}</span>
                  </span>
                </button>

                {expandedSource === sourceName && (
                  <div className="category-content">
                    {source.incomes.items.length > 0 ? (
                      <div className="transactions-table">
                        <div className="table-header">
                          <div className="col-date">Date</div>
                          <div className="col-amount">Amount</div>
                          <div className="col-description">Description</div>
                          <div className="col-method">Source</div>
                        </div>
                        {source.incomes.items.map((income) => (
                          <div key={income.id} className="table-row">
                            <div className="col-date">{new Date(income.date).toLocaleDateString('uk-UA')}</div>
                            <div className="col-amount income-amount">
                              <strong>+{income.amount.toFixed(2)}</strong>
                            </div>
                            <div className="col-description">{income.description || '-'}</div>
                            <div className="col-method">{income.incomeSourceName || '-'}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="placeholder-text">No transactions in this source.</p>
                    )}

                    {source.incomes.total > limit && (
                      <div className="pagination-controls">
                        <button
                          onClick={() => setOffset(Math.max(0, offset - limit))}
                          disabled={offset === 0}
                          className="pagination-btn"
                        >
                          Previous
                        </button>
                        <span className="pagination-info">
                          {offset + 1}-{Math.min(offset + limit, source.incomes.total)} of {source.incomes.total}
                        </span>
                        <button
                          onClick={() => {
                            if (offset + limit < source.incomes.total) {
                              setOffset(offset + limit)
                            }
                          }}
                          disabled={offset + limit >= source.incomes.total}
                          className="pagination-btn"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="placeholder-text">No incomes found.</p>
        )}
      </section>
    </main>
  )
}
