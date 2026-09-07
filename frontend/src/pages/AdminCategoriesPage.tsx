import { useCallback, useEffect, useState, type FormEvent } from 'react'

import Navbar from '../components/Navbar'
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../api/categories'
import { useAuth } from '../context/AuthContext'
import type { Category } from '../api/types'

interface FormState {
  name: string
  slug: string
  description: string
}

const EMPTY_FORM: FormState = {
  name: '',
  slug: '',
  description: '',
}

function AdminCategoriesPage() {
  const { token, loading: authLoading } = useAuth()

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const loadCategories = useCallback(async () => {
    try {
      const data = await getCategories({ include_inactive: true })
      setCategories(data)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load categories',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadCategories()
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [authLoading, loadCategories])

  function startEdit(category: Category) {
    setEditingId(category.id)
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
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
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || null,
      }

      if (editingId === null) {
        await createCategory(payload, token)
      } else {
        await updateCategory(editingId, payload, token)
      }

      resetForm()
      await loadCategories()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save category',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(category: Category) {
    if (!token) {
      return
    }

    try {
      setError('')

      await updateCategory(
        category.id,
        { is_active: !category.is_active },
        token,
      )

      await loadCategories()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update category',
      )
    }
  }

  async function handleDelete(category: Category) {
    if (!token) {
      return
    }

    if (
      !window.confirm(
        `Delete category "${category.name}"? This cannot be undone.`,
      )
    ) {
      return
    }

    try {
      setError('')

      await deleteCategory(category.id, token)
      await loadCategories()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete category',
      )
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">Loading categories...</p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-3xl font-bold">Manage Categories</h1>

        <p className="mt-2 text-gray-500">
          Create, edit, and deactivate catalogue categories.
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
            {editingId === null
              ? 'Add Category'
              : 'Edit Category'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="category-name"
                className="block text-sm font-medium"
              >
                Name
              </label>
              <input
                id="category-name"
                type="text"
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="category-slug"
                className="block text-sm font-medium"
              >
                Slug
              </label>
              <input
                id="category-slug"
                type="text"
                required
                value={form.slug}
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="category-description"
              className="block text-sm font-medium"
            >
              Description
            </label>
            <textarea
              id="category-description"
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm({
                  ...form,
                  description: event.target.value,
                })
              }
              className="mt-1 w-full rounded-lg border px-4 py-2"
            />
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
                  ? 'Create Category'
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

        <div className="mt-10 overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Name
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Slug
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Status
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td className="px-6 py-4 font-semibold">
                      {category.name}
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-500">
                      {category.slug}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-sm ${
                          category.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {category.is_active
                          ? 'Active'
                          : 'Inactive'}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex gap-3 text-sm font-medium">
                        <button
                          type="button"
                          onClick={() => startEdit(category)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleActive(category)
                          }
                          className="text-gray-600 hover:text-gray-800"
                        >
                          {category.is_active
                            ? 'Deactivate'
                            : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(category)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}

export default AdminCategoriesPage
