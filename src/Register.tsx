import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import type { IdentityLoginResponse, LoginRequest, RegisterRequest } from './types'

interface RegisterProps {
  onLogin: (token: string, userId: string, email: string) => void
}

export default function Register({ onLogin }: RegisterProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const baseUrl = localStorage.getItem('baseUrl') || 'http://localhost:5001'

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!email || !password || !confirmPassword) {
      setError('All fields are required')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setIsLoading(true)

    try {
      const registerResponse = await fetch(`${baseUrl}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
        } as RegisterRequest),
      })

      if (!registerResponse.ok) {
        const details = await registerResponse.text()
        throw new Error(details || `Registration failed with status ${registerResponse.status}`)
      }

      const loginResponse = await fetch(`${baseUrl}/login?useCookies=false`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
        } as LoginRequest),
      })

      if (!loginResponse.ok) {
        throw new Error('Registration succeeded, but auto-login failed. Please sign in manually.')
      }

      const data = (await loginResponse.json()) as IdentityLoginResponse

      if (!data.accessToken) {
        throw new Error('No access token returned by API')
      }

      localStorage.setItem('accessToken', data.accessToken)
      localStorage.setItem('email', email)
      localStorage.setItem('userId', '')

      onLogin(data.accessToken, '', email)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Create Account</h1>
        {error ? <p className="error-text">{error}</p> : null}

        <form onSubmit={handleRegister}>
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

          <div className="field">
            <label htmlFor="confirm">Confirm Password</label>
            <input
              id="confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="password"
              disabled={isLoading}
            />
          </div>

          <button type="submit" className="load-btn" disabled={isLoading}>
            {isLoading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="auth-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
