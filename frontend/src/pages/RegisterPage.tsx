import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { getCurrentUser, register } from '../api/auth'
import { EmailOtpForm } from '../components/EmailOtpForm'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

function RegisterPage() {
  const navigate = useNavigate()
  const { login: saveLogin } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    try {
      setSaving(true)
      const created = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      })
      setRegisteredEmail(created.email)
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

  async function handleVerified(accessToken: string) {
    const user = await getCurrentUser(accessToken)
    saveLogin(accessToken, user)
    navigate('/', { replace: true })
  }

  return (
    <div className="shop-auth-layout">
      <section className="shop-auth-panel">
        <p className="shop-eyebrow">Customer account</p>
        <h1>{registeredEmail ? 'Verify your email' : 'Create an account'}</h1>
        <p className="shop-page-description">
          {registeredEmail
            ? `Enter the 6-digit OTP sent to ${registeredEmail} to finish creating your account.`
            : 'Use your account to place pickup orders and follow service requests. Complete every field, then generate your verification OTP.'}
        </p>

        {error ? (
          <div className="shop-form-error shop-section" role="alert">
            {error}
          </div>
        ) : null}

        {registeredEmail ? (
          <EmailOtpForm
            email={registeredEmail}
            idPrefix="register-verify"
            initialResendCooldown={60}
            verifyLabel="Verify and sign in"
            onVerified={handleVerified}
          />
        ) : (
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
              <div className="shop-inline-actions">
                <input
                  id="register-email"
                  className="shop-input flex-1"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <Button type="submit" disabled={saving}>
                  {saving ? 'Sending OTP…' : 'Generate OTP'}
                </Button>
              </div>
              <span className="shop-field-hint">
                The first OTP is generated after the complete form passes validation.
              </span>
            </div>

            <div className="shop-field">
              <label htmlFor="register-phone">Phone number</label>
              <input
                id="register-phone"
                className="shop-input"
                type="tel"
                autoComplete="tel"
                required
                maxLength={20}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="98765 43210"
              />
              <span className="shop-field-hint">
                Use a 10-digit Indian number or include your country code.
              </span>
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
          </form>
        )}

        <p className="shop-auth-footer">
          Already registered?{' '}
          <Link className="shop-text-link" to="/login">
            Sign in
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

export default RegisterPage
