import { KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { forgotPassword } from '../api/auth'
import { Button } from '../components/ui/button'

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      await forgotPassword({ email: email.trim() })
      setSent(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'We could not send a reset link. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="shop-auth-layout">
      <section className="shop-auth-panel">
        <p className="shop-eyebrow flex items-center gap-1.5">
          <KeyRound size={15} aria-hidden="true" /> Account help
        </p>
        <h1>Reset your password</h1>
        <p className="shop-page-description">
          Enter the email address linked to your shop account.
        </p>

        {sent ? (
          <div className="shop-form-success shop-section">
            If an account exists for {email}, a reset link has been sent.
          </div>
        ) : null}

        {error ? (
          <div className="shop-form-error shop-section" role="alert">
            {error}
          </div>
        ) : null}

        {!sent ? (
          <form
            className="shop-form-stack shop-section"
            onSubmit={handleSubmit}
          >
            <div className="shop-field">
              <label htmlFor="reset-email">Email</label>
              <input
                id="reset-email"
                className="shop-input"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        ) : null}

        <p className="shop-auth-footer">
          <Link className="shop-text-link" to="/login">
            Back to sign in
          </Link>
        </p>
      </section>
    </div>
  )
}

export default ForgotPasswordPage
