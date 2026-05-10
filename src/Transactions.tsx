import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TransactionResponseDto, PagedResultDto } from './types'

interface TransactionsProps {
  accessToken: string | null
  onLogout: () => void
  sidebarOpen: boolean
}

const ITEMS_PER_PAGE = 25

export default function Transactions({ accessToken, onLogout, sidebarOpen }: TransactionsProps) {
  const [transactions, setTransactions] = useState<PagedResultDto<TransactionResponseDto> | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [lastUpdated, setLastUpdated] = useState<string>('')
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userId')
    localStorage.removeItem('email')
    onLogout()
    navigate('/login')
  }

  const loadTransactions = async (page: number) => {
    if (!accessToken) {
      setError('Access token is missing. Please sign in again.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const offset = (page - 1) * ITEMS_PER_PAGE
      const response = await fetch(`http://localhost:5001/api/transactions?offset=${offset}&limit=${ITEMS_PER_PAGE}`, {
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

      const data = (await response.json()) as PagedResultDto<TransactionResponseDto>
      setTransactions(data)
      setCurrentPage(page)
      setLastUpdated(new Date().toLocaleString('uk-UA'))
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Unknown error'
      setError(`Failed to load transactions: ${message}`)
      setTransactions(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (accessToken) {
      void loadTransactions(1)
    }
  }, [])

  const totalPages = transactions ? Math.ceil(transactions.total / ITEMS_PER_PAGE) : 0
  const paginatedTransactions = transactions?.items || []

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('uk-UA')
  }

  const formatAmount = (amount: number, transactionType: string) => {
    const sign = transactionType === 'Income' ? '+' : '-'
    return `${sign}${Math.abs(amount).toFixed(2)}`
  }

  const getCategoryOrSource = (transaction: TransactionResponseDto) => {
    if (transaction.transactionType === 'Income') {
      return transaction.incomeSourceName || 'Unknown Source'
    } else {
      return transaction.expenseCategoryName || 'Unknown Category'
    }
  }

  const handleRefresh = () => {
    void loadTransactions(currentPage)
  }

  const handlePageChange = (newPage: number) => {
    void loadTransactions(newPage)
  }

  return (
    <main className="dashboard-shell" style={{ marginLeft: sidebarOpen ? 'calc(260px + (100vw - 260px - 1120px) / 2)' : 'calc((100vw - 1120px) / 2)' }}>
      <header className="hero-panel reveal-1">
        <div className="header-top">
          <div>
            <p className="eyebrow">SystemForMoneyProceed</p>
            <h1>Transactions</h1>
            {lastUpdated ? <p className="hero-subtitle">Last update: {lastUpdated}</p> : null}
          </div>
          <div className="user-section">
            <button className="load-btn" onClick={handleRefresh} disabled={isLoading}>
              {isLoading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
      </header>

      <section className="panel reveal-2">
        <div className="panel-header">
          <h2>All Transactions ({transactions?.total ?? 0})</h2>
        </div>

        {paginatedTransactions.length > 0 ? (
          <>
            <div className="transactions-table">
              <div className="table-header">
                <div className="col-date">Date</div>
                <div className="col-category">Category / Source</div>
                <div className="col-description">Description</div>
                <div className="col-amount">Amount</div>
              </div>
              <div className="table-body">
                {paginatedTransactions.map((transaction) => (
                  <div key={transaction.id} className="table-row">
                    <div className="col-date">{formatDate(transaction.date)}</div>
                    <div className="col-category">{getCategoryOrSource(transaction)}</div>
                    <div className="col-description">{transaction.description || '—'}</div>
                    <div
                      className={`col-amount ${transaction.transactionType === 'Income' ? 'income-amount' : 'expense-amount'}`}
                    >
                      {formatAmount(transaction.amount, transaction.transactionType)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(1)}
                  disabled={currentPage === 1 || isLoading}
                >
                  ⟨⟨
                </button>
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1 || isLoading}
                >
                  ⟨
                </button>
                <div className="pagination-info">
                  Page {currentPage} of {totalPages}
                </div>
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages || isLoading}
                >
                  ⟩
                </button>
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(totalPages)}
                  disabled={currentPage === totalPages || isLoading}
                >
                  ⟩⟩
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="empty-state">No transactions found</p>
        )}
      </section>
    </main>
  )
}
