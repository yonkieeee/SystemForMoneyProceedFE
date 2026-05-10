import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import type { CategoryExpenseStatDto, IncomeSourceStatDto, PeriodAnalysisDto } from './types'

interface AnalysisProps {
  accessToken: string | null
  onLogout: () => void
  sidebarOpen: boolean
}

const COLORS: { [key: string]: string } = {
  totalExpenses: '#EF4444',
  monthlyIncome: '#10B981',
  additionalIncome: '#F59E0B',
}

const CATEGORY_COLORS = [
  '#2563EB', '#16A34A', '#EA580C', '#DC2626', '#7C3AED', '#0891B2',
  '#DB2777', '#CA8A04', '#0F766E', '#9333EA', '#4F46E5', '#65A30D',
  '#C2410C', '#BE185D', '#1D4ED8', '#059669', '#A16207', '#7E22CE',
]

const toDateInputValue = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function Analysis({ accessToken, onLogout, sidebarOpen }: AnalysisProps) {
  const [analysis, setAnalysis] = useState<PeriodAnalysisDto | null>(null)
  const [expenseSums, setExpenseSums] = useState<CategoryExpenseStatDto[]>([])
  const [totalIncomeForPeriod, setTotalIncomeForPeriod] = useState<number>(0)
  const [incomeSums, setIncomeSums] = useState<IncomeSourceStatDto[]>([])
  const [visibleExpenseCategories, setVisibleExpenseCategories] = useState<Set<string>>(new Set())
  const [visibleIncomeSources, setVisibleIncomeSources] = useState<Set<string>>(new Set())
  const [fadingExpenseCategories, setFadingExpenseCategories] = useState<Set<string>>(new Set())
  const [fadingIncomeSources, setFadingIncomeSources] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [activeTab, setActiveTab] = useState<'overview' | 'expenses' | 'income'>('overview')
  const [visibleFields, setVisibleFields] = useState<Set<string>>(new Set(['totalExpenses', 'monthlyIncome', 'additionalIncome', 'remaining']))
  const navigate = useNavigate()
  const fadeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Set default dates (current month)
  useEffect(() => {
    const now = new Date()
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)

    setStartDate(toDateInputValue(firstDay))
    setEndDate(toDateInputValue(now))
  }, [])

  const todayDate = toDateInputValue(new Date())

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userId')
    localStorage.removeItem('email')
    onLogout()
    navigate('/login')
  }

  const loadAnalysis = async () => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    if (!startDate || !endDate) {
      return
    }

    setError('')

    try {
      const params = new URLSearchParams({
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        includeAdditionalIncome: 'true',
      })

      const response = await fetch(`http://localhost:5001/api/statistics/analysis?${params}`, {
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

      const data = (await response.json()) as PeriodAnalysisDto
      setAnalysis(data)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load analysis: ${message}`)
      setAnalysis(null)
    }
  }

  const loadExpenseSums = async () => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    setError('')

    try {
      const params = new URLSearchParams({
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
      })

      const response = await fetch(`http://localhost:5001/api/statistics/expense-sums?${params}`, {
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

      const data = (await response.json()) as import('./types').ExpenseSumsResponseDto
      setExpenseSums(data.categorySums)
      setTotalIncomeForPeriod(data.totalIncome)
      setVisibleExpenseCategories(new Set(data.categorySums.map((item) => item.categoryId)))
      setFadingExpenseCategories(new Set())
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load expenses: ${message}`)
      setExpenseSums([])
      setVisibleExpenseCategories(new Set())
      setFadingExpenseCategories(new Set())
    }
  }

  const loadIncomeSums = async () => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    if (!startDate || !endDate) {
      return
    }

    setError('')

    try {
      const params = new URLSearchParams({
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
      })

      const response = await fetch(`http://localhost:5001/api/statistics/income-sums?${params}`, {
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

      const data = (await response.json()) as IncomeSourceStatDto[]
      setIncomeSums(data)
      setVisibleIncomeSources(new Set(data.map((item) => getIncomeItemKey(item))))
      setFadingIncomeSources(new Set())
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load income: ${message}`)
      setIncomeSums([])
      setVisibleIncomeSources(new Set())
      setFadingIncomeSources(new Set())
    }
  }

  useEffect(() => {
    return () => {
      if (fadeTimeoutRef.current) {
        clearTimeout(fadeTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (startDate && endDate) {
      void loadAnalysis()
    }
  }, [startDate, endDate])

  useEffect(() => {
    if (activeTab === 'expenses' && accessToken && startDate && endDate) {
      void loadExpenseSums()
    }
  }, [activeTab, accessToken, startDate, endDate])

  useEffect(() => {
    if (activeTab === 'income' && accessToken) {
      void loadIncomeSums()
    }
  }, [activeTab, accessToken, startDate, endDate])

  const toggleField = (field: string) => {
    const newVisible = new Set(visibleFields)
    if (newVisible.has(field)) {
      newVisible.delete(field)
    } else {
      newVisible.add(field)
    }
    setVisibleFields(newVisible)
  }

  const toggleExpenseCategory = (categoryId: string) => {
    if (!visibleExpenseCategories.has(categoryId)) {
      setVisibleExpenseCategories((currentVisible) => {
        const updated = new Set(currentVisible)
        updated.add(categoryId)
        return updated
      })

      setFadingExpenseCategories((currentFading) => {
        const updated = new Set(currentFading)
        updated.delete(categoryId)
        return updated
      })

      return
    }

    setFadingExpenseCategories((currentFading) => {
      const updated = new Set(currentFading)
      updated.add(categoryId)
      return updated
    })

    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current)
    }

    fadeTimeoutRef.current = setTimeout(() => {
      setVisibleExpenseCategories((currentVisible) => {
        const updated = new Set(currentVisible)
        updated.delete(categoryId)
        return updated
      })

      setFadingExpenseCategories((currentFading) => {
        const updated = new Set(currentFading)
        updated.delete(categoryId)
        return updated
      })
    }, 220)
  }

  const getIncomeItemKey = (item: IncomeSourceStatDto) => (item.isMonthlyIncome ? 'monthly-income' : item.incomeSourceId ?? item.incomeSourceName)

  const toggleIncomeSource = (sourceKey: string) => {
    if (!visibleIncomeSources.has(sourceKey)) {
      setVisibleIncomeSources((currentVisible) => {
        const updated = new Set(currentVisible)
        updated.add(sourceKey)
        return updated
      })

      setFadingIncomeSources((currentFading) => {
        const updated = new Set(currentFading)
        updated.delete(sourceKey)
        return updated
      })

      return
    }

    setFadingIncomeSources((currentFading) => {
      const updated = new Set(currentFading)
      updated.add(sourceKey)
      return updated
    })

    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current)
    }

    fadeTimeoutRef.current = setTimeout(() => {
      setVisibleIncomeSources((currentVisible) => {
        const updated = new Set(currentVisible)
        updated.delete(sourceKey)
        return updated
      })

      setFadingIncomeSources((currentFading) => {
        const updated = new Set(currentFading)
        updated.delete(sourceKey)
        return updated
      })
    }, 220)
  }

  const expenseColorMap = useMemo(() => {
    const sortedExpenseSums = [...expenseSums].sort((left, right) => right.amount - left.amount)

    return new Map(
      sortedExpenseSums.map((item, index) => [item.categoryId, CATEGORY_COLORS[index % CATEGORY_COLORS.length]]),
    )
  }, [expenseSums])

  const incomeColorMap = useMemo(() => {
    const sortedIncomeSums = [...incomeSums].sort((left, right) => right.amount - left.amount)

    return new Map(
      sortedIncomeSums.map((item, index) => [
        getIncomeItemKey(item),
        item.isMonthlyIncome ? COLORS.monthlyIncome : CATEGORY_COLORS[index % CATEGORY_COLORS.length],
      ]),
    )
  }, [incomeSums])

  const getPieData = () => {
    if (!analysis) return []

    const data: Array<{ name: string; value: number; key: string }> = []

    if (visibleFields.has('totalExpenses') && analysis.totalExpenses > 0) {
      data.push({ name: 'Total Expenses', value: analysis.totalExpenses, key: 'totalExpenses' })
    }

    if (visibleFields.has('monthlyIncome') && analysis.monthlyIncome > 0) {
      data.push({ name: 'Monthly Income', value: analysis.monthlyIncome, key: 'monthlyIncome' })
    }

    if (visibleFields.has('additionalIncome') && analysis.additionalIncome > 0) {
      data.push({ name: 'Additional Income', value: analysis.additionalIncome, key: 'additionalIncome' })
    }

    return data
  }

  const getExpensePieData = () => {
    if (!expenseSums.length) return []

    const activeCategories = expenseSums.filter((item) => visibleExpenseCategories.has(item.categoryId))

    if (!activeCategories.length) return []

    const sorted = [...activeCategories].sort((left, right) => right.amount - left.amount)
    const topCategoriesLimit = 14
    // Build pie data including a 'Remaining' slice (income - visible expenses only) if positive
    const totalExpenses = sorted.reduce((s, it) => s + it.amount, 0)
    const remaining = Math.max(0, totalIncomeForPeriod - totalExpenses)

    const categorySlices = (() => {
      if (sorted.length <= topCategoriesLimit) {
        return sorted.map((item, index) => ({
          name: item.categoryName,
          value: item.amount,
          key: item.categoryId,
          color: expenseColorMap.get(item.categoryId) ?? CATEGORY_COLORS[index % CATEGORY_COLORS.length],
        }))
      }

      const topItems = sorted.slice(0, topCategoriesLimit)
      const otherTotal = sorted.slice(topCategoriesLimit).reduce((sum, item) => sum + item.amount, 0)

      return [
        ...topItems.map((item, index) => ({
          name: item.categoryName,
          value: item.amount,
          key: item.categoryId,
          color: expenseColorMap.get(item.categoryId) ?? CATEGORY_COLORS[index % CATEGORY_COLORS.length],
        })),
        {
          name: 'Other categories',
          value: otherTotal,
          key: 'other-categories',
          color: '#9CA3AF',
        },
      ]
    })()

    if (remaining > 0 && visibleFields.has('remaining')) {
      return [
        { name: 'Remaining', value: remaining, key: 'remaining', color: COLORS.monthlyIncome },
        ...categorySlices,
      ]
    }

    return categorySlices
  }

  const getIncomePieData = () => {
    if (!incomeSums.length) return []

    const activeIncomeSources = incomeSums.filter((item) => visibleIncomeSources.has(getIncomeItemKey(item)))

    if (!activeIncomeSources.length) return []

    const sorted = [...activeIncomeSources].sort((left, right) => right.amount - left.amount)
    const topCategoriesLimit = 14

    if (sorted.length <= topCategoriesLimit) {
      return sorted.map((item, index) => {
        const key = getIncomeItemKey(item)

        return {
          name: item.incomeSourceName,
          value: item.amount,
          key,
          color: incomeColorMap.get(key) ?? (item.isMonthlyIncome ? COLORS.monthlyIncome : CATEGORY_COLORS[index % CATEGORY_COLORS.length]),
        }
      })
    }

    const topItems = sorted.slice(0, topCategoriesLimit)
    const otherTotal = sorted.slice(topCategoriesLimit).reduce((sum, item) => sum + item.amount, 0)

    return [
      ...topItems.map((item, index) => {
        const key = getIncomeItemKey(item)

        return {
          name: item.incomeSourceName,
          value: item.amount,
          key,
          color: incomeColorMap.get(key) ?? (item.isMonthlyIncome ? COLORS.monthlyIncome : CATEGORY_COLORS[index % CATEGORY_COLORS.length]),
        }
      }),
      {
        name: 'Other income sources',
        value: otherTotal,
        key: 'other-income-sources',
        color: '#9CA3AF',
      },
    ]
  }

  const pieData = getPieData()
  const expensePieData = getExpensePieData()
  const incomePieData = getIncomePieData()

  return (
    <main className="dashboard-shell" style={{ marginLeft: sidebarOpen ? 'calc(260px + (100vw - 260px - 1120px) / 2)' : 'calc((100vw - 1120px) / 2)' }}>
      <header className="hero-panel reveal-1">
        <div className="header-top">
          <div>
            <p className="eyebrow">SystemForMoneyProceedFE</p>
            <h1>Financial Analysis</h1>
          </div>
          <div className="user-section">
            <button className="load-btn" onClick={handleLogout} style={{ minWidth: '120px' }}>
              Logout
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
      </header>

      <section className="panel reveal-2">
        <div className="panel-header">
          <h2>Period Analysis</h2>
        </div>

        <form className="transaction-form" style={{ marginBottom: '1rem' }}>
          <label className="field">
            <span>Start Date</span>
            <input
              type="date"
              value={startDate}
              max={todayDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>End Date</span>
            <input
              type="date"
              value={endDate}
              max={todayDate}
              onChange={(event) => setEndDate(event.target.value)}
              required
            />
          </label>
        </form>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <button
            type="button"
            className="details-btn"
            onClick={() => setActiveTab('overview')}
            style={{
              backgroundColor: activeTab === 'overview' ? '#2f6fed' : 'transparent',
              color: activeTab === 'overview' ? '#fff' : '#6b7280',
              border: '1px solid',
              borderColor: activeTab === 'overview' ? '#2f6fed' : 'transparent',
            }}
          >
            Overview
          </button>
          <button
            type="button"
            className="details-btn"
            onClick={() => setActiveTab('expenses')}
            style={{
              backgroundColor: activeTab === 'expenses' ? '#2f6fed' : 'transparent',
              color: activeTab === 'expenses' ? '#fff' : '#6b7280',
              border: '1px solid',
              borderColor: activeTab === 'expenses' ? '#2f6fed' : 'transparent',
            }}
          >
            Expenses
          </button>
          <button
            type="button"
            className="details-btn"
            onClick={() => setActiveTab('income')}
            style={{
              backgroundColor: activeTab === 'income' ? '#2f6fed' : 'transparent',
              color: activeTab === 'income' ? '#fff' : '#6b7280',
              border: '1px solid',
              borderColor: activeTab === 'income' ? '#2f6fed' : 'transparent',
            }}
          >
            Income
          </button>
        </div>

      </section>

      {activeTab === 'overview' ? (
        analysis ? (
          <section className="panel reveal-3" style={{ padding: '20px' }}>
          <div className="panel-header">
            <h2>Pie Chart</h2>
          </div>

          <div style={{ display: 'flex', gap: '40px', alignItems: 'flex-start', marginTop: '20px' }}>
            {/* Pie Chart */}
            <div style={{ flex: 1, minHeight: '400px' }}>
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value.toFixed(2)}`}
                    outerRadius={110}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry) => (
                      <Cell key={`cell-${entry.key}`} fill={COLORS[entry.key]} opacity={visibleFields.has(entry.key) ? 1 : 0.3} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => value.toFixed(2)} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Interactive Legend */}
            <div style={{ minWidth: '220px', maxHeight: '400px', overflowY: 'auto', paddingRight: '0.25rem' }}>
              <h3>Legend (click to toggle)</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[
                  { key: 'totalExpenses', label: 'Total Expenses', value: analysis.totalExpenses },
                  { key: 'monthlyIncome', label: 'Monthly Income', value: analysis.monthlyIncome },
                  { key: 'additionalIncome', label: 'Additional Income', value: analysis.additionalIncome },
                ].map((item) => (
                  <div
                    key={item.key}
                    onClick={() => toggleField(item.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      padding: '8px',
                      borderRadius: '4px',
                      backgroundColor: visibleFields.has(item.key) ? '#f0f0f0' : '#e0e0e0',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div
                      style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '3px',
                        backgroundColor: visibleFields.has(item.key) ? COLORS[item.key] : '#999',
                      }}
                    />
                    <span style={{ color: visibleFields.has(item.key) ? '#000' : '#999' }}>
                      {item.label}: {item.value.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          </section>
        ) : (
          <section className="panel reveal-3">
            <p className="placeholder-text">No data to display for the selected period.</p>
          </section>
        )
      ) : null}

      {activeTab === 'expenses' ? (
        expenseSums.length === 0 ? (
          <section className="panel reveal-3">
            <p className="placeholder-text">No expense categories returned by endpoint.</p>
          </section>
        ) : (
          <section className="panel reveal-3" style={{ padding: '20px' }}>
            <div className="panel-header">
                    <h2>Expenses</h2>
            </div>

            <div style={{ display: 'flex', gap: '40px', alignItems: 'flex-start', marginTop: '20px' }}>
                  <div style={{ flex: 1, minHeight: '400px' }}>
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={expensePieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value.toFixed(2)}`}
                      outerRadius={110}
                      fill="#8884d8"
                      dataKey="value"
                    >
                          {expensePieData.map((entry) => {
                            const isRemaining = entry.key === 'remaining'
                            const opacity = isRemaining ? (visibleFields.has('remaining') ? 1 : 0.3) : (fadingExpenseCategories.has(entry.key) ? 0 : 1)

                            return (
                              <Cell
                                key={`expense-cell-${entry.key}`}
                                fill={entry.color}
                                opacity={opacity}
                              />
                            )
                          })}
                    </Pie>
                    <Tooltip formatter={(value: number) => value.toFixed(2)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div style={{ minWidth: '220px', maxHeight: '400px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                <h3>Legend (click to toggle)</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Show Remaining as a non-toggleable legend item if present in pie */}
                  {(() => {
                    const visibleExpenses = expenseSums
                      .filter((item) => visibleExpenseCategories.has(item.categoryId))
                      .reduce((s, it) => s + it.amount, 0)
                    const remaining = Math.max(0, totalIncomeForPeriod - visibleExpenses)

                    if (remaining > 0 || visibleExpenseCategories.size > 0) {
                      const isVisible = visibleFields.has('remaining')

                      return (
                        <div
                          key="remaining-legend"
                          onClick={() => toggleField('remaining')}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px',
                            borderRadius: '4px',
                            backgroundColor: isVisible ? '#f0f0f0' : '#e0e0e0',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ width: '16px', height: '16px', borderRadius: '3px', backgroundColor: isVisible ? COLORS.monthlyIncome : '#999' }} />
                          <span style={{ color: isVisible ? '#000' : '#999' }}>Remaining: {remaining.toFixed(2)}</span>
                        </div>
                      )
                    }

                    return null
                  })()}

                  {expenseSums
                    .slice()
                    .sort((left, right) => right.amount - left.amount)
                    .map((item, index) => {
                      const isVisible = visibleExpenseCategories.has(item.categoryId)
                      const isFading = fadingExpenseCategories.has(item.categoryId)
                      const itemColor = expenseColorMap.get(item.categoryId) ?? CATEGORY_COLORS[index % CATEGORY_COLORS.length]

                      return (
                        <div
                          key={item.categoryId}
                          onClick={() => toggleExpenseCategory(item.categoryId)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: 'pointer',
                            padding: '8px',
                            borderRadius: '4px',
                            backgroundColor: isVisible ? '#f0f0f0' : '#e0e0e0',
                            transition: 'all 0.2s ease',
                            opacity: isVisible && !isFading ? 1 : 0.6,
                          }}
                        >
                          <div
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '3px',
                              backgroundColor: isVisible ? itemColor : '#999',
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ color: isVisible ? '#000' : '#999' }}>
                            {item.categoryName}: {item.amount.toFixed(2)}
                          </span>
                        </div>
                      )
                    })}
                </div>
              </div>
            </div>
          </section>
        )
      ) : null}

      {activeTab === 'income' ? (
        incomeSums.length === 0 ? (
          <section className="panel reveal-3">
            <p className="placeholder-text">No income sources returned by endpoint.</p>
          </section>
        ) : (
          <section className="panel reveal-3" style={{ padding: '20px' }}>
            <div className="panel-header">
              <h2>Income</h2>
            </div>

            <div style={{ display: 'flex', gap: '40px', alignItems: 'flex-start', marginTop: '20px' }}>
              <div style={{ flex: 1, minHeight: '400px' }}>
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={incomePieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value.toFixed(2)}`}
                      outerRadius={110}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {incomePieData.map((entry) => (
                        <Cell
                          key={`income-cell-${entry.key}`}
                          fill={entry.color}
                          opacity={fadingIncomeSources.has(entry.key) ? 0 : 1}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => value.toFixed(2)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div style={{ minWidth: '220px', maxHeight: '400px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                <h3>Legend (click to toggle)</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {incomeSums
                    .slice()
                    .sort((left, right) => right.amount - left.amount)
                    .map((item, index) => {
                      const sourceKey = getIncomeItemKey(item)
                      const isVisible = visibleIncomeSources.has(sourceKey)
                      const isFading = fadingIncomeSources.has(sourceKey)
                      const itemColor = incomeColorMap.get(sourceKey) ?? (item.isMonthlyIncome ? COLORS.monthlyIncome : CATEGORY_COLORS[index % CATEGORY_COLORS.length])

                      return (
                        <div
                          key={sourceKey}
                          onClick={() => toggleIncomeSource(sourceKey)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: 'pointer',
                            padding: '8px',
                            borderRadius: '4px',
                            backgroundColor: isVisible ? '#f0f0f0' : '#e0e0e0',
                            transition: 'all 0.2s ease',
                            opacity: isVisible && !isFading ? 1 : 0.6,
                          }}
                        >
                          <div
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '3px',
                              backgroundColor: isVisible ? itemColor : '#999',
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ color: isVisible ? '#000' : '#999' }}>
                            {item.incomeSourceName}: {item.amount.toFixed(2)}
                          </span>
                        </div>
                      )
                    })}
                </div>
              </div>
            </div>
          </section>
        )
      ) : null}
    </main>
  )
}
