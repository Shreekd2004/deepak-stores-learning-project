import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { getCurrentUser } from '../api/auth'
import { EmailOtpForm } from '../components/EmailOtpForm'
import { useAuth } from '../context/AuthContext'

interface VerifyEmailState {
  email?: string
  otpSent?: boolean
}

function VerifyEmailPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login: saveLogin } = useAuth()
  const verificationState = location.state as VerifyEmailState | null
  const stateEmail = verificationState?.email ?? ''

  const [email, setEmail] = useState(stateEmail)

  async function handleVerified(accessToken: string) {
    const user = await getCurrentUser(accessToken)
    saveLogin(accessToken, user)
    navigate(user.role === 'customer' ? '/' : '/dashboard', { replace: true })
  }

  return (
    <div className="shop-auth-layout">
      <section className="shop-auth-panel">
        <p className="shop-eyebrow flex items-center gap-1.5">
          <MailCheck size={15} aria-hidden="true" /> Email verification
        </p>
        <h1>Verify your email</h1>
        <p className="shop-page-description">
          Enter the 6-digit OTP sent to your email. It expires after 10 minutes.
          If you do not have a code, request one below.
        </p>

        <EmailOtpForm
          email={email}
          idPrefix="verify-email"
          initialResendCooldown={verificationState?.otpSent ? 60 : 0}
          verifyLabel="Verify and sign in"
          onEmailChange={setEmail}
          onVerified={handleVerified}
        />

        <p className="shop-auth-footer">
          Already verified?{' '}
          <Link className="shop-text-link" to="/login">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  )
}

export default VerifyEmailPage
