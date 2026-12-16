import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { toast } from 'sonner'

import {
  createUser,
  getUsers,
  updateUser,
} from '../api/auth'
import type { User } from '../api/types'
import { AdminNavigation } from '../components/AdminNav'
import { EmailOtpForm } from '../components/EmailOtpForm'
import {
  EmptyState,
  PageTitle,
  StatusPill,
  Surface,
} from '../components/store-ui'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

interface FormState {
  email: string
  password: string
  full_name: string
  role: 'staff' | 'admin'
  is_active: boolean
}

const EMPTY_FORM: FormState = {
  email: '',
  password: '',
  full_name: '',
  role: 'staff',
  is_active: true,
}

function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function AdminUsersPage() {
  const { user: currentUser, token, loading: authLoading } = useAuth()

  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>(
    'all',
  )
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  const PAGE_SIZE = 20

  const loadUsers = useCallback(async () => {
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const data = await getUsers(
        {
          page,
          page_size: PAGE_SIZE,
          search: search || undefined,
          role: roleFilter || undefined,
          is_active:
            activeFilter === 'all' ? undefined : activeFilter === 'true',
        },
        token,
      )
      setUsers(data.items)
      setTotal(data.total)
      setTotalPages(data.total_pages)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users')
    } finally {
      setLoading(false)
    }
  }, [page, search, roleFilter, activeFilter, token])

  useEffect(() => {
    if (authLoading) return
    const timeoutId = window.setTimeout(() => {
      void loadUsers()
    }, 0)
    return () => window.clearTimeout(timeoutId)
  }, [authLoading, loadUsers])

  function startEdit(target: User) {
    if (target.role === 'customer') return

    setPendingEmail(null)
    setEditingId(target.id)
    setForm({
      email: target.email,
      password: '',
      full_name: target.full_name,
      role: target.role as 'staff' | 'admin',
      is_active: target.is_active,
    })
  }

  function resetForm() {
    setPendingEmail(null)
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || saving) return

    try {
      setSaving(true)
      setError('')
      setMessage('')

      if (editingId === null) {
        if (!form.password || form.password.length < 8) {
          setError('Password of at least 8 characters is required.')
          return
        }
        const created = await createUser(
          {
            email: form.email.trim(),
            full_name: form.full_name.trim(),
            role: form.role,
            password: form.password,
          },
          token,
        )
        setPendingEmail(created.email)
        setMessage(
          `OTP sent to ${created.email}. Verify it now to finish creating the ${created.role} account.`,
        )
        toast.success('Verification OTP sent')
        await loadUsers()
        return
      }

      await updateUser(
        editingId,
        {
          email: form.email.trim(),
          full_name: form.full_name.trim(),
          role: form.role,
          is_active: form.is_active,
        },
        token,
      )
      setMessage(`Updated ${form.email.trim()}.`)
      toast.success('User updated')
      resetForm()
      await loadUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save user')
    } finally {
      setSaving(false)
    }
  }

  async function handleVerified() {
    if (!pendingEmail) return

    const verifiedEmail = pendingEmail
    // The verified account's token must not replace the current admin session.
    resetForm()
    setError('')
    setMessage(`${verifiedEmail} is verified and ready to sign in.`)
    toast.success('Account verified')
    await loadUsers()
  }

  async function changeRole(userId: number, newRole: 'staff' | 'admin') {
    if (!token) return
    try {
      setError('')
      await updateUser(userId, { role: newRole }, token)
      await loadUsers()
      toast.success('Role updated')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role')
    }
  }

  async function toggleActive(target: User) {
    if (!token || target.role === 'customer' || target.id === currentUser?.id) {
      return
    }
    try {
      setError('')
      await updateUser(target.id, { is_active: !target.is_active }, token)
      await loadUsers()
      toast.success(
        target.is_active ? 'Account deactivated' : 'Account activated',
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update account.',
      )
    }
  }

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading users…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Admin"
        title="Manage users"
        description="Create and verify staff or admin accounts. Customer accounts are self-registered and read-only here."
      />

      <AdminNavigation />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="shop-form-success mb-4" role="status">
          {message}
        </div>
      ) : null}

      <Surface>
        <h2>
          {pendingEmail
            ? 'Verify new account'
            : editingId === null
              ? 'Add staff / admin account'
              : 'Edit staff / admin account'}
        </h2>
        {pendingEmail ? (
          <EmailOtpForm
            email={pendingEmail}
            idPrefix="admin-user-verify"
            initialResendCooldown={60}
            onVerified={handleVerified}
          />
        ) : (
          <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
          <div className="shop-form-grid">
            <div className="shop-field">
              <label htmlFor="user-full-name">Full name</label>
              <input
                id="user-full-name"
                className="shop-input"
                required
                maxLength={150}
                value={form.full_name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    full_name: event.target.value,
                  }))
                }
              />
            </div>

            <div className="shop-field">
              <label htmlFor="user-email">Email</label>
              <div className="shop-inline-actions">
                <input
                  id="user-email"
                  className="shop-input flex-1"
                  type="email"
                  required
                  maxLength={255}
                  value={form.email}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                />
                {editingId === null ? (
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Sending OTP…' : 'Generate OTP'}
                  </Button>
                ) : null}
              </div>
              {editingId === null ? (
                <span className="shop-field-hint">
                  Complete all fields before generating the first OTP.
                </span>
              ) : null}
            </div>

            <div className="shop-field">
              <label htmlFor="user-role">Role</label>
              <select
                id="user-role"
                className="shop-select"
                value={form.role}
                disabled={editingId !== null && editingId === currentUser?.id}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    role: event.target.value as FormState['role'],
                  }))
                }
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {editingId === null ? (
              <div className="shop-field">
                <label htmlFor="user-password">Password</label>
                <input
                  id="user-password"
                  className="shop-input"
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                />
                <span className="shop-field-hint">At least 8 characters.</span>
              </div>
            ) : (
              <label className="shop-inline-meta self-end pb-2">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  disabled={editingId !== null && editingId === currentUser?.id}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      is_active: event.target.checked,
                    }))
                  }
                />
                <span>Active account</span>
              </label>
            )}
          </div>

          {editingId !== null ? (
            <div className="shop-form-actions">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          ) : null}
          </form>
        )}
      </Surface>

      <section className="shop-section">
        <div className="shop-section-title">
          <h2>Accounts</h2>
          <span className="shop-tiny-note">{total} accounts</span>
        </div>

        <div className="shop-search-row">
          <input
            className="shop-input"
            aria-label="Search by name or email"
            placeholder="Search by name or email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
          <select
            className="shop-select"
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value)
              setPage(1)
            }}
          >
            <option value="">All roles</option>
            <option value="customer">Customer</option>
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
          <select
            className="shop-select"
            aria-label="Filter by status"
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value as 'all' | 'true' | 'false')
              setPage(1)
            }}
          >
            <option value="all">All status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>

        {users.length === 0 ? (
          <EmptyState
            title="No accounts found"
            description="Customer and staff accounts will appear here."
          />
        ) : (
          <>
            <div className="shop-table-wrap">
              <table className="shop-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Account</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((managed) => (
                    <tr key={managed.id}>
                      <td>
                        <strong>{managed.full_name || 'No name'}</strong>
                        <div className="shop-tiny-note">{managed.email}</div>
                      </td>
                      <td>
                        {managed.role === 'customer' ? (
                          <span>Customer</span>
                        ) : (
                          <select
                            className="shop-select"
                            aria-label={`Role for ${managed.email}`}
                            value={managed.role as 'staff' | 'admin'}
                            disabled={managed.id === currentUser?.id}
                            onChange={(event) =>
                              void changeRole(
                                managed.id,
                                event.target.value as 'staff' | 'admin',
                              )
                            }
                          >
                            <option value="staff">Staff</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}
                      </td>
                      <td>
                        <div className="shop-inline-actions">
                          <StatusPill
                            tone={managed.is_active ? 'good' : 'neutral'}
                          >
                            {managed.is_active ? 'Active' : 'Inactive'}
                          </StatusPill>
                          <StatusPill
                            tone={managed.email_verified_at ? 'good' : 'neutral'}
                          >
                            {managed.email_verified_at
                              ? 'Email verified'
                              : 'Verification pending'}
                          </StatusPill>
                        </div>
                      </td>
                      <td>{displayDate(managed.created_at)}</td>
                      <td>
                        {managed.role === 'customer' ? (
                          <span className="shop-tiny-note">Read-only</span>
                        ) : (
                          <div className="shop-actions-cell">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => startEdit(managed)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={managed.id === currentUser?.id}
                              onClick={() => void toggleActive(managed)}
                            >
                              {managed.is_active ? 'Deactivate' : 'Activate'}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 ? (
              <div className="shop-section flex items-center justify-between">
                <span className="shop-tiny-note">
                  Page {page} of {totalPages}
                </span>
                <div className="shop-inline-actions">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  )
}

export default AdminUsersPage
