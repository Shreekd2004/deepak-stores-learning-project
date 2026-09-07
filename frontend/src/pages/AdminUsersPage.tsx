import { useCallback, useEffect, useState, type FormEvent } from 'react'

import Navbar from '../components/Navbar'
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
} from '../api/auth'
import { useAuth } from '../context/AuthContext'
import type { User } from '../api/types'

interface FormState {
  email: string
  password: string
  full_name: string
  role: 'customer' | 'staff' | 'admin'
  is_active: boolean
}

const EMPTY_FORM: FormState = {
  email: '',
  password: '',
  full_name: '',
  role: 'staff',
  is_active: true,
}

function AdminUsersPage() {
  const { token, loading: authLoading } = useAuth()

  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  const PAGE_SIZE = 20

  const loadUsers = useCallback(async () => {
    try {
      const data = await getUsers(
        {
          page,
          page_size: PAGE_SIZE,
          search: search || undefined,
          role: roleFilter || undefined,
          is_active: activeFilter === 'all' ? undefined : activeFilter === 'true',
        },
        token as string,
      )

      setUsers(data.items)
      setTotal(data.total)
      setTotalPages(data.total_pages)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load users',
      )
    } finally {
      setLoading(false)
    }
  }, [page, search, roleFilter, activeFilter, token])

  useEffect(() => {
    if (authLoading) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadUsers()
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [authLoading, loadUsers])

  function startEdit(user: User) {
    setEditingId(user.id)
    setForm({
      email: user.email,
      password: '',
      full_name: user.full_name,
      role: user.role as 'customer' | 'staff' | 'admin',
      is_active: user.is_active,
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!token) {
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload = {
        email: form.email.trim(),
        full_name: form.full_name.trim(),
        role: form.role,
        is_active: form.is_active,
      }

      if (editingId === null) {
        if (!form.password) {
          setError('Password is required for new users')
          return
        }
        await createUser({ ...payload, password: form.password }, token)
      } else {
        await updateUser(editingId, payload, token)
      }

      resetForm()
      await loadUsers()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save user',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(user: User) {
    if (!token) {
      return
    }

    if (
      !window.confirm(
        `Deactivate user "${user.email}"? This cannot be undone.`,
      )
    ) {
      return
    }

    try {
      setError('')

      await deleteUser(user.id, token)
      await loadUsers()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete user',
      )
    }
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setPage(1)
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">Loading users...</p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="text-3xl font-bold">Manage Users</h1>

        <p className="mt-2 text-gray-500">
          Create, edit, and manage user accounts and roles.
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-4 rounded-xl border bg-white p-6 shadow-sm"
        >
          <h2 className="text-xl font-semibold">
            {editingId === null ? 'Add User' : 'Edit User'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="user-email"
                className="block text-sm font-medium"
              >
                Email
              </label>
              <input
                id="user-email"
                type="email"
                required
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="user-full-name"
                className="block text-sm font-medium"
              >
                Full Name
              </label>
              <input
                id="user-full-name"
                type="text"
                required
                value={form.full_name}
                onChange={(event) =>
                  setForm({ ...form, full_name: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="user-role"
                className="block text-sm font-medium"
              >
                Role
              </label>
              <select
                id="user-role"
                required
                value={form.role}
                onChange={(event) =>
                  setForm({ ...form, role: event.target.value as FormState['role'] })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              >
                <option value="customer">Customer</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="user-password"
                className="block text-sm font-medium"
              >
                {editingId === null ? 'Password' : 'Password (leave blank to keep current)'}
              </label>
              <input
                id="user-password"
                type="password"
                required={editingId === null}
                value={form.password}
                onChange={(event) =>
                  setForm({ ...form, password: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
                minLength={8}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm({ ...form, is_active: event.target.checked })
                  }
                  className="rounded border-gray-300 text-blue-600"
                />
                <span className="text-sm font-medium">Active</span>
              </label>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingId === null
                  ? 'Create User'
                  : 'Save Changes'}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-6 py-2 font-semibold hover:bg-gray-100"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="mt-10">
          <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="flex-1 min-w-[200px] rounded-lg border px-4 py-2"
            />

            <select
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value)
                setPage(1)
              }}
              className="rounded-lg border px-4 py-2"
            >
              <option value="">All Roles</option>
              <option value="customer">Customer</option>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>

            <select
              value={activeFilter}
              onChange={(event) => {
                setActiveFilter(event.target.value as 'all' | 'true' | 'false')
                setPage(1)
              }}
              className="rounded-lg border px-4 py-2"
            >
              <option value="all">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </form>

          <div className="mt-6 overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold">User</th>
                    <th className="px-6 py-4 text-sm font-semibold">Role</th>
                    <th className="px-6 py-4 text-sm font-semibold">Status</th>
                    <th className="px-6 py-4 text-sm font-semibold">Created</th>
                    <th className="px-6 py-4 text-sm font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {users.length === 0 ? (
                    <tr>
                      <td className="px-6 py-12 text-center text-gray-500" colSpan={5}>
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.id}>
                        <td className="px-6 py-4">
                          <div className="font-semibold">{user.email}</div>
                          <div className="text-sm text-gray-500">{user.full_name}</div>
                          <div className="text-xs text-gray-400">ID: {user.id}</div>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              user.role === 'admin'
                                ? 'bg-purple-100 text-purple-800'
                                : user.role === 'staff'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {user.role}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              user.is_active
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            {user.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(user.created_at).toLocaleDateString()}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-3 text-sm font-medium">
                            <button
                              type="button"
                              onClick={() => startEdit(user)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(user)}
                              className="text-red-600 hover:text-red-800"
                              disabled={user.id === parseInt(localStorage.getItem('user_id') || '0')}
                            >
                              Deactivate
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="border-t bg-gray-50 px-6 py-4 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Page {page} of {totalPages} ({total} total)
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default AdminUsersPage