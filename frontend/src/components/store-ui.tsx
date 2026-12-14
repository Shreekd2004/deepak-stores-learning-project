import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { Button } from './ui/button'

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="shop-page-title">
      <div>
        {eyebrow ? <p className="shop-eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {description ? (
          <p className="shop-page-description">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shop-page-action">{action}</div> : null}
    </div>
  )
}

export function SectionTitle({
  title,
  action,
}: {
  title: string
  action?: ReactNode
}) {
  return (
    <div className="shop-section-title">
      <h2>{title}</h2>
      {action}
    </div>
  )
}

export function Surface({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <section className={`shop-surface ${className}`}>{children}</section>
}

export function StatusPill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'good' | 'warning' | 'danger'
}) {
  return <span className={`shop-status shop-status-${tone}`}>{children}</span>
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: {
    label: string
    to: '/catalogue' | '/services' | '/' | '/enquiries'
  }
}) {
  return (
    <div className="shop-empty">
      <h2>{title}</h2>
      <p>{description}</p>
      {action ? (
        <Button asChild className="mt-5">
          <Link to={action.to}>{action.label}</Link>
        </Button>
      ) : null}
    </div>
  )
}

export function RoleNotice({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="shop-loading" role="status">
        Checking account…
      </div>
    )
  }
  if (!user) {
    return (
      <Surface>
        <h2>Sign in required</h2>
        <p>Sign in with your shop account to continue.</p>
        <Button asChild className="mt-5">
          <Link to="/login">Sign in</Link>
        </Button>
      </Surface>
    )
  }
  return <>{children}</>
}
