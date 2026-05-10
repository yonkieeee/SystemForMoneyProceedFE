import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type {
  CreateExpenseCategoryRequestDto,
  CreateExpenseRequestDto,
  ExpenseCategoryResponseDto,
  ExpensesResponseDto,
} from './types'

interface ExpensesProps {
  accessToken: string | null
  onLogout: () => void
  sidebarOpen: boolean
}

const PAYMENT_METHODS = [
  { value: 1, label: 'Cash' },
  { value: 2, label: 'Card' },
  { value: 3, label: 'Transfer' },
  { value: 4, label: 'Other' },
]

export default function Expenses({ accessToken, onLogout, sidebarOpen }: ExpensesProps) {
  const [expenses, setExpenses] = useState<ExpensesResponseDto | null>(null)
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategoryResponseDto[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingCategories, setIsLoadingCategories] = useState(false)
  const [error, setError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [useCustomExpenseCategory, setUseCustomExpenseCategory] = useState(false)
  const [createDate, setCreateDate] = useState('')
  const [createAmount, setCreateAmount] = useState('')
  const [createDescription, setCreateDescription] = useState('')
  const [createExpenseCategoryId, setCreateExpenseCategoryId] = useState('')
  const [createExpenseCategoryName, setCreateExpenseCategoryName] = useState('')
  const [createPaymentMethod, setCreatePaymentMethod] = useState('')
  const [offset, setOffset] = useState(0)
  const [limit] = useState(10)
  const navigate = useNavigate()

  const createDateTimeLocalValue = () => {
    const now = new Date()
    const pad = (value: number) => value.toString().padStart(2, '0')

    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(
      now.getMinutes()
    )}`
  }

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userId')
    localStorage.removeItem('email')
    onLogout()
    navigate('/login')
  }

  const loadExpenses = async () => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch(
        `http://localhost:5001/api/expenses?offset=${offset}&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      )

      if (response.status === 401) {
        handleLogout()
        return
      }

      if (!response.ok) {
        const details = await response.text()
        throw new Error(details || `Request failed with status ${response.status}`)
      }

      const data = (await response.json()) as ExpensesResponseDto
      setExpenses(data)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load expenses: ${message}`)
      setExpenses(null)
    } finally {
      setIsLoading(false)
    }
  }

  const loadExpenseCategories = async () => {
    if (!accessToken) {
      return
    }

    setIsLoadingCategories(true)

    try {
      const response = await fetch('http://localhost:5001/api/sources/expenses', {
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

      const data = (await response.json()) as ExpenseCategoryResponseDto[]
      setExpenseCategories(data)

      if (data.length > 0 && !useCustomExpenseCategory) {
        setCreateExpenseCategoryId((current) => current || data[0].id)
      }

      if (data.length === 0) {
        setUseCustomExpenseCategory(true)
      }
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setSubmitError(`Failed to load expense categories: ${message}`)
      setExpenseCategories([])
    } finally {
      setIsLoadingCategories(false)
    }
  }

  useEffect(() => {
    if (accessToken) {
      void loadExpenses()
    }
  }, [offset, limit])

  useEffect(() => {
    if (isCreateOpen) {
      setCreateDate(createDateTimeLocalValue())
      void loadExpenseCategories()
    }
  }, [isCreateOpen])

  useEffect(() => {
    if (!isCreateOpen || !expenses) {
      return
    }

    if (!createExpenseCategoryId) {
      const firstCategoryId = Object.values(expenses)[0]?.categoryId ?? ''
      setCreateExpenseCategoryId(firstCategoryId)
    }
  }, [isCreateOpen, expenses, createExpenseCategoryId])

  const toggleCategory = (categoryName: string) => {
    setExpandedCategory(expandedCategory === categoryName ? null : categoryName)
  }

  const openCreateModal = () => {
    setSubmitError('')
    setIsCreateOpen(true)
  }

  const closeCreateModal = () => {
    setIsCreateOpen(false)
    setSubmitError('')
    setCreateDate('')
    setCreateAmount('')
    setCreateDescription('')
    setCreateExpenseCategoryId('')
    setCreateExpenseCategoryName('')
    setUseCustomExpenseCategory(false)
    setCreatePaymentMethod('')
  }

  const ensureExpenseCategoryId = async () => {
    if (!useCustomExpenseCategory) {
      return createExpenseCategoryId
    }

    const categoryName = createExpenseCategoryName.trim()
    if (!categoryName) {
      throw new Error('Please enter an expense category name.')
    }

    const requestPayload: CreateExpenseCategoryRequestDto = {
      name: categoryName,
    }

    const response = await fetch('http://localhost:5001/api/sources/expenses', {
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

    const created = (await response.json()) as ExpenseCategoryResponseDto
    setExpenseCategories((current) => [created, ...current])
    return created.id
  }

  const handleCreateExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!accessToken) {
      setSubmitError('Access token is missing. Please sign in again.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      const expenseCategoryId = await ensureExpenseCategoryId()

      if (!expenseCategoryId) {
        throw new Error('Please select an expense category.')
      }

      const payload: CreateExpenseRequestDto = {
        date: createDate ? new Date(createDate).toISOString() : null,
        amount: Number(createAmount),
        expenseCategoryId,
        description: createDescription.trim() || null,
        paymentMethod: createPaymentMethod ? Number(createPaymentMethod) : null,
      }

      const response = await fetch('http://localhost:5001/api/expenses', {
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
      void loadExpenses()
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setSubmitError(`Failed to create expense: ${message}`)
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
            <h1>All Expenses</h1>
          </div>
          <div className="user-section">
            <button className="load-btn" onClick={openCreateModal} disabled={isLoading || isSubmitting}>
              Create Expense
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
      </header>

      {isCreateOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={closeCreateModal}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-expense-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2 id="create-expense-title">Create Expense</h2>
              <button type="button" className="icon-btn" onClick={closeCreateModal} aria-label="Close create expense form">
                ×
              </button>
            </div>

            {submitError ? <p className="error-text">{submitError}</p> : null}

            <form className="transaction-form" onSubmit={handleCreateExpense}>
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
                <span>Category</span>
                {useCustomExpenseCategory ? (
                  <input
                    type="text"
                    value={createExpenseCategoryName}
                    onChange={(event) => setCreateExpenseCategoryName(event.target.value)}
                    placeholder="Enter new category"
                    required
                    style={{width: '100%'}}
                  />
                ) : (
                  <select
                    value={createExpenseCategoryId}
                    onChange={(event) => setCreateExpenseCategoryId(event.target.value)}
                    required
                    disabled={isLoadingCategories}
                  >
                    <option value="">{isLoadingCategories ? 'Loading categories...' : 'Select category'}</option>
                    {expenseCategories.map((option) => (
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
                  checked={useCustomExpenseCategory}
                  onChange={(event) => {
                    setUseCustomExpenseCategory(event.target.checked)
                    setCreateExpenseCategoryId('')
                  }}
                  style={{marginLeft: '8px', flex: '0 0 auto', width: '18px', height: '18px'}}
                />
              </label>

              <label className="field">
                <span>Payment Method (optional)</span>
                <select
                  value={createPaymentMethod}
                  onChange={(event) => setCreatePaymentMethod(event.target.value)}
                >
                  <option value="">Select payment method</option>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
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
                  {isSubmitting ? 'Creating...' : 'Create Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <section className="panel reveal-3">
        <div className="panel-header">
          <h2>Expenses by Category</h2>
        </div>

        {expenses && Object.keys(expenses).length > 0 ? (
          <div className="categories-list">
            {Object.entries(expenses).map(([categoryName, category]) => (
              <div key={categoryName} className="category-card">
                <button
                  className="category-header"
                  onClick={() => toggleCategory(categoryName)}
                >
                  <span className="category-title">{categoryName}</span>
                  <span className="category-info">
                    <strong>{category.totalAmount.toFixed(2)}</strong>
                    <span className="expand-icon">{expandedCategory === categoryName ? '▼' : '▶'}</span>
                  </span>
                </button>

                {expandedCategory === categoryName && (
                  <div className="category-content">
                    {category.expenses.items.length > 0 ? (
                      <div className="transactions-table">
                        <div className="table-header">
                          <div className="col-date">Date</div>
                          <div className="col-amount">Amount</div>
                          <div className="col-description">Description</div>
                          <div className="col-method">Payment</div>
                        </div>
                        {category.expenses.items.map((expense) => (
                          <div key={expense.id} className="table-row">
                            <div className="col-date">
                              {new Date(expense.date).toLocaleDateString('uk-UA')}
                            </div>
                            <div className="col-amount">
                              <strong>{expense.amount.toFixed(2)}</strong>
                            </div>
                            <div className="col-description">{expense.description || '-'}</div>
                            <div className="col-method">{expense.paymentMethod || '-'}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="placeholder-text">No transactions in this category.</p>
                    )}

                    {category.expenses.total > limit && (
                      <div className="pagination-controls">
                        <button
                          onClick={() => setOffset(Math.max(0, offset - limit))}
                          disabled={offset === 0}
                          className="pagination-btn"
                        >
                          Previous
                        </button>
                        <span className="pagination-info">
                          {offset + 1}-{Math.min(offset + limit, category.expenses.total)} of{' '}
                          {category.expenses.total}
                        </span>
                        <button
                          onClick={() => {
                            if (offset + limit < category.expenses.total) {
                              setOffset(offset + limit)
                            }
                          }}
                          disabled={offset + limit >= category.expenses.total}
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
          <p className="placeholder-text">No expenses found.</p>
        )}
      </section>
    </main>
  )
}
