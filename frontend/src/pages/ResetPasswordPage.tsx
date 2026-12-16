import { Check, LockKeyhole } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { resetPassword, verifyResetOTP } from '../api/auth'
import { Button } from '../components/ui/button'

interface ResetPasswordState {
  email?: string
}

function ResetPasswordPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const stateEmail = (location.state as ResetPasswordState | null)?.email ?? ''

  const [email, setEmail] = useState(stateEmail)
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleVerifyOTP(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    try {
      setSaving(true)
      const response = await verifyResetOTP({ email: email.trim(), otp })
      setResetToken(response.reset_token)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'The OTP could not be verified.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (password !== confirmation) {
      setError('The passwords do not match.')
      return
    }

    try {
      setSaving(true)
      await resetPassword({ token: resetToken, password })
      setSaved(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'The password could not be updated. Request a new OTP and try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <div className="shop-auth-layout">
        <section className="shop-auth-panel">
          <div className="shop-confirmation-mark">
            <Check aria-hidden="true" />
          </div>
          <h1 className="shop-section">Password updated</h1>
          <p className="mt-2 text-muted-foreground">
            Your previous login sessions have been signed out. Sign in with
            your new password.
          </p>
          <Button
            className="shop-section"
            onClick={() => navigate('/login', { replace: true })}
          >
            Go to sign in
          </Button>
        </section>
      </div>
    )
  }

  return (
    <div className="shop-auth-layout">
      <section className="shop-auth-panel">
        <p className="shop-eyebrow flex items-center gap-1.5">
          <LockKeyhole size={15} aria-hidden="true" /> Account help
        </p>
        <h1>{resetToken ? 'Choose a new password' : 'Verify your reset OTP'}</h1>
        <p className="shop-page-description">
          {resetToken
            ? 'Your OTP is verified. The new password must be at least 8 characters.'
            : 'Enter the 6-digit OTP sent to your email. It expires after 10 minutes.'}
        </p>

        {error ? (
          <div className="shop-form-error shop-section" role="alert">
            {error}
          </div>
        ) : null}

        {!resetToken ? (
          <form
            className="shop-form-stack shop-section"
            onSubmit={handleVerifyOTP}
          >
            <div className="shop-field">
              <label htmlFor="reset-otp-email">Email</label>
              <input
                id="reset-otp-email"
                className="shop-input"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="shop-field">
              <label htmlFor="reset-otp">6-digit OTP</label>
              <input
                id="reset-otp"
                className="shop-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="123456"
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? 'Verifying…' : 'Verify OTP'}
            </Button>
            <Button asChild variant="link">
              <Link to="/forgot-password">Request a new OTP</Link>
            </Button>
          </form>
        ) : (
          <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
            <div className="shop-field">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                className="shop-input"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <div className="shop-field">
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                className="shop-input"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Update password'}
            </Button>
          </form>
        )}
      </section>
    </div>
  )
}

export default ResetPasswordPage
