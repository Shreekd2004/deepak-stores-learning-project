import { KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { changePassword } from '../api/auth'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

function ChangePasswordPage() {
  const navigate = useNavigate()
  const { token, logout } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('Your session has expired. Please sign in again.')
      return
    }
    if (newPassword !== confirmation) {
      setError('The new passwords do not match.')
      return
    }

    try {
      setSaving(true)
      await changePassword(
        {
          current_password: currentPassword,
          new_password: newPassword,
        },
        token,
      )
      logout()
      navigate('/login', {
        replace: true,
        state: {
          message:
            'Password updated. All devices were signed out; please sign in again.',
        },
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update your password.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="shop-auth-layout">
      <section className="shop-auth-panel">
        <p className="shop-eyebrow flex items-center gap-1.5">
          <KeyRound size={15} aria-hidden="true" /> Account security
        </p>
        <h1>Change password</h1>
        <p className="shop-page-description">
          Confirm your current password. Changing it signs out every device,
          including this one.
        </p>

        {error ? (
          <div className="shop-form-error shop-section" role="alert">
            {error}
          </div>
        ) : null}

        <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
          <div className="shop-field">
            <label htmlFor="current-password">Current password</label>
            <input
              id="current-password"
              className="shop-input"
              type="password"
              autoComplete="current-password"
              minLength={8}
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </div>

          <div className="shop-field">
            <label htmlFor="change-new-password">New password</label>
            <input
              id="change-new-password"
              className="shop-input"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <span className="shop-field-hint">At least 8 characters.</span>
          </div>

          <div className="shop-field">
            <label htmlFor="change-confirm-password">Confirm new password</label>
            <input
              id="change-confirm-password"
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
            {saving ? 'Updating…' : 'Update password'}
          </Button>
          <Button asChild variant="link">
            <Link to="/">Cancel</Link>
          </Button>
        </form>
      </section>
    </div>
  )
}

export default ChangePasswordPage
