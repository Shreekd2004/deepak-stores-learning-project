import { useEffect, useState, type FormEvent } from 'react'

import { resendVerification, verifyEmail } from '../api/auth'
import { ApiError } from '../api/client'
import { Button } from './ui/button'

interface EmailOtpFormProps {
  email: string
  idPrefix: string
  onVerified: (accessToken: string) => Promise<void> | void
  onEmailChange?: (email: string) => void
  initialResendCooldown?: number
  verifyLabel?: string
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.status === 429) {
    return 'Too many OTP requests. Please wait before trying again.'
  }
  return error instanceof Error ? error.message : fallback
}

export function EmailOtpForm({
  email,
  idPrefix,
  onVerified,
  onEmailChange,
  initialResendCooldown = 0,
  verifyLabel = 'Verify email',
}: EmailOtpFormProps) {
  const [otp, setOtp] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(initialResendCooldown)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const normalizedEmail = email.trim().toLowerCase()

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => Math.max(0, seconds - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCooldown])

  function handleEmailChange(value: string) {
    onEmailChange?.(value)
    setOtp('')
    setError('')
    setMessage('')
    setResendCooldown(0)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (verifying) return

    setError('')
    setMessage('')

    try {
      setVerifying(true)
      const response = await verifyEmail({ email: normalizedEmail, otp })
      await onVerified(response.access_token)
    } catch (err) {
      setError(errorMessage(err, 'The OTP could not be verified.'))
    } finally {
      setVerifying(false)
    }
  }

  async function handleResend() {
    if (resending || resendCooldown > 0 || !normalizedEmail) return

    setError('')
    setMessage('')

    try {
      setResending(true)
      await resendVerification({ email: normalizedEmail })
      setMessage(
        'If the account still needs verification, a new OTP has been requested.',
      )
      setResendCooldown(60)
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setResendCooldown(60)
      }
      setError(errorMessage(err, 'Unable to resend the OTP.'))
    } finally {
      setResending(false)
    }
  }

  return (
    <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
      <div className="shop-field">
        <label htmlFor={`${idPrefix}-email`}>Email</label>
        <input
          id={`${idPrefix}-email`}
          className="shop-input"
          type="email"
          autoComplete="email"
          required
          maxLength={255}
          readOnly={!onEmailChange}
          value={email}
          onChange={
            onEmailChange
              ? (event) => handleEmailChange(event.target.value)
              : undefined
          }
        />
      </div>

      <div className="shop-field">
        <label htmlFor={`${idPrefix}-otp`}>6-digit OTP</label>
        <input
          id={`${idPrefix}-otp`}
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
        <span className="shop-field-hint">
          The code expires after 10 minutes.
        </span>
      </div>

      {error ? (
        <div className="shop-form-error" role="alert">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="shop-form-success" role="status">
          {message}
        </div>
      ) : null}

      <div className="shop-form-actions">
        <Button type="submit" disabled={verifying || resending}>
          {verifying ? 'Verifying…' : verifyLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={resending || verifying || resendCooldown > 0 || !normalizedEmail}
          onClick={() => void handleResend()}
        >
          {resending
            ? 'Requesting…'
            : resendCooldown > 0
              ? `Resend OTP in ${resendCooldown}s`
              : 'Resend OTP'}
        </Button>
      </div>
    </form>
  )
}
