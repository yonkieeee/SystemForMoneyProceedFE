import { useState, type FormEvent } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import type { IdentityLoginResponse, LoginRequest } from './types'

interface LoginProps {
  onLogin: (token: string, userId: string, email: string) => void
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const baseUrl = localStorage.getItem('baseUrl') || 'http://localhost:5001'
  const isRegistered = searchParams.get('registered') === 'true'

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!email || !password) {
      setError('Email and password are required')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`${baseUrl}/login?useCookies=false`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
        } as LoginRequest),
      })

      if (!response.ok) {
        const details = await response.text()
        throw new Error(details || `HTTP ${response.status}`)
      }

      const data = (await response.json()) as IdentityLoginResponse

      if (!data.accessToken) {
        throw new Error('No access token returned by API')
      }

      localStorage.setItem('accessToken', data.accessToken)
      localStorage.setItem('email', email)
      localStorage.setItem('userId', '')

      onLogin(data.accessToken, '', email)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Sign In</h1>

        {isRegistered ? <p className="success-text">Account created. Please sign in.</p> : null}
        {error ? <p className="error-text">{error}</p> : null}

        <form onSubmit={handleLogin}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              disabled={isLoading}
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="password"
              disabled={isLoading}
            />
          </div>

          <button type="submit" className="load-btn" disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-link">
          Do not have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  )
}
