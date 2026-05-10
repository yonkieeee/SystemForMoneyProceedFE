export interface RegisterRequest {
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface IdentityLoginResponse {
  tokenType?: string
  accessToken: string
  expiresIn?: number
  refreshToken?: string
}

export interface UserStatisticsResponseDto {
  totalIncome: number
  totalExpense: number
  balance: number
  currentMonthIncomeAmount: number
  expensesByCategory: Array<{
    categoryId: string
    categoryName: string
    amount: number
  }>
}

export interface ExpenseResponseDto {
  id: string
  date: string
  amount: number
  expenseCategoryId: string
  expenseCategoryName: string
  description?: string
  paymentMethod?: string
  year: number
  month: number
  createdAtUtc: string
}

export interface CreateIncomeRequestDto {
  date?: string | null
  amount: number
  incomeSourceId?: string | null
  description?: string | null
}

export interface CreateExpenseRequestDto {
  date?: string | null
  amount: number
  expenseCategoryId: string
  description?: string | null
  paymentMethod?: number | null
}

export interface CreateIncomeSourceRequestDto {
  name: string
}

export interface CreateExpenseCategoryRequestDto {
  name: string
  type?: number | null
}

export interface IncomeResponseDto {
  id: string
  date: string
  amount: number
  incomeSourceId?: string
  incomeSourceName?: string
  description?: string
  transactionType: string
  year: number
  month: number
  createdAtUtc: string
}

export interface TransactionResponseDto {
  id: string
  date: string
  amount: number
  description?: string
  year: number
  month: number
  transactionType: string
  incomeSourceName?: string
  expenseCategoryId?: string
  expenseCategoryName?: string
  paymentMethod?: string
  createdAtUtc: string
}

export interface PagedResultDto<T> {
  items: T[]
  total: number
  offset: number
  limit: number
}

export interface CategoryWithExpensesDto {
  categoryId: string
  categoryName: string
  totalAmount: number
  expenses: PagedResultDto<ExpenseResponseDto>
}

export interface IncomeSourceWithIncomesDto {
  incomeSourceId: string
  incomeSourceName: string
  totalAmount: number
  incomes: PagedResultDto<IncomeResponseDto>
}

export interface IncomeSourceResponseDto {
  id: string
  name: string
  isSystem: boolean
}

export interface ExpenseCategoryResponseDto {
  id: string
  name: string
  type: number
  isSystem: boolean
}

export interface PeriodAnalysisDto {
  totalExpenses: number
  monthlyIncome: number
  additionalIncome: number
  totalIncome: number
}

export interface CategoryExpenseStatDto {
  categoryId: string
  categoryName: string
  amount: number
}

export interface IncomeSourceStatDto {
  incomeSourceId?: string | null
  incomeSourceName: string
  amount: number
  isMonthlyIncome: boolean
}

export interface MeResponseDto {
  userId: string
  email?: string | null
  firstName?: string | null
  lastName?: string | null
  defaultCurrency: string
  timeZone: string
  createdAtUtc: string
  currentYear: number
  currentMonth: number
  monthlyIncomeAmount: number
  monthlyIncomeComment?: string | null
}

export interface UpdateMonthlyIncomeRequestDto {
  year?: number | null
  month?: number | null
  baseIncomeAmount: number
  comment?: string | null
}

export type ExpensesResponseDto = Record<string, CategoryWithExpensesDto>
export type IncomesResponseDto = Record<string, IncomeSourceWithIncomesDto>

export interface ExpenseSumsResponseDto {
  categorySums: CategoryExpenseStatDto[]
  totalIncome: number
}
