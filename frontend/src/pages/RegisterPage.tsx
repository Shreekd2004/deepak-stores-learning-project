import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { getCurrentUser, login, register } from '../api/auth'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

function RegisterPage() {
  const navigate = useNavigate()
  const { login: saveLogin } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    try {
      setSaving(true)

      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      })

      const tokenRes = await login({
        email: email.trim(),
        password,
      })

      const user = await getCurrentUser(tokenRes.access_token)
      saveLogin(tokenRes.access_token, user)
      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Your account could not be created.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="shop-auth-layout">
      <section className="shop-auth-panel">
        <p className="shop-eyebrow">Customer account</p>
        <h1>Create an account</h1>
        <p className="shop-page-description">
          Use your account to place pickup orders and follow service requests.
        </p>

        {error ? (
          <div className="shop-form-error shop-section" role="alert">
            {error}
          </div>
        ) : null}

        <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
          <div className="shop-field">
            <label htmlFor="register-name">Full name</label>
            <input
              id="register-name"
              className="shop-input"
              autoComplete="name"
              required
              maxLength={150}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </div>

          <div className="shop-field">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              className="shop-input"
              type="email"
              autoComplete="email"
              required
              maxLength={255}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="shop-field">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              className="shop-input"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <span className="shop-field-hint">At least 8 characters.</span>
          </div>

          <div className="shop-field">
            <label htmlFor="register-confirm-password">Confirm password</label>
            <input
              id="register-confirm-password"
              className="shop-input"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <p className="shop-auth-footer">
          Already registered?{' '}
          <Link className="shop-text-link" to="/login">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  )
}

export default RegisterPage
