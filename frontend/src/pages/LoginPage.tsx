import { UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { getCurrentUser, login } from '../api/auth'
import { ApiError } from '../api/client'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login: saveLogin } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await login({
        email: email.trim(),
        password,
      })

      const user = await getCurrentUser(response.access_token)
      saveLogin(response.access_token, user)

      const redirectTo =
        (location.state as { from?: string } | null)?.from ||
        (user.role !== 'customer' ? '/dashboard' : '/')

      navigate(redirectTo, { replace: true })
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        err.message === 'Please verify your email before signing in'
      ) {
        navigate('/verify-email', {
          state: { email: email.trim(), otpSent: false },
        })
        return
      }
      setError(err instanceof Error ? err.message : 'Unable to login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="shop-auth-layout">
      <section className="shop-auth-panel">
        <p className="shop-eyebrow flex items-center gap-1.5">
          <UserRound size={15} aria-hidden="true" /> Customer account
        </p>
        <h1>Welcome back</h1>
        <p className="shop-page-description">
          Sign in to place pickup orders and follow your requests.
        </p>

        {(location.state as { message?: string } | null)?.message ? (
          <div className="shop-form-success shop-section" role="status">
            {(location.state as { message: string }).message}
          </div>
        ) : null}

        {error ? (
          <div className="shop-form-error shop-section" role="alert">
            {error}
          </div>
        ) : null}

        <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
          <div className="shop-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="shop-input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="shop-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="shop-input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <div className="shop-inline-actions">
            <Button type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Login'}
            </Button>
            <Button asChild variant="link">
              <Link to="/forgot-password">Forgot password?</Link>
            </Button>
          </div>
        </form>

        <p className="shop-auth-footer">
          New to the shop?{' '}
          <Link className="shop-text-link" to="/register">
            Create an account
          </Link>
          {' · '}
          <Link className="shop-text-link" to="/verify-email">
            Verify email
          </Link>
        </p>
      </section>
    </div>
  )
}

export default LoginPage
