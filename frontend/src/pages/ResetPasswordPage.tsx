import { Check, LockKeyhole } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { resetPassword } from '../api/auth'
import { Button } from '../components/ui/button'

function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (password !== confirmation) {
      setError('The passwords do not match.')
      return
    }

    if (!token) {
      setError('Invalid or missing reset token.')
      return
    }

    try {
      setSaving(true)
      setError('')
      await resetPassword({ token, password })
      setSaved(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'The password could not be updated. Request a new reset link and try again.',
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
            You can now sign in with your new password.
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
        <h1>Choose a new password</h1>

        {!token ? (
          <>
            <p className="shop-page-description">
              Open the password-reset link from your email to continue.
            </p>
            <Button asChild className="shop-section">
              <Link to="/forgot-password">Request a new link</Link>
            </Button>
          </>
        ) : (
          <>
            {error ? (
              <div className="shop-form-error shop-section" role="alert">
                {error}
              </div>
            ) : null}

            <form
              className="shop-form-stack shop-section"
              onSubmit={handleSubmit}
            >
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
          </>
        )}
      </section>
    </div>
  )
}

export default ResetPasswordPage
