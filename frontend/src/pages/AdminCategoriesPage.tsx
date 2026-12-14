import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { toast } from 'sonner'

import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../api/categories'
import type { Category } from '../api/types'
import { AdminNavigation } from '../components/AdminNav'
import {
  EmptyState,
  PageTitle,
  StatusPill,
  Surface,
} from '../components/store-ui'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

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
        err instanceof Error ? err.message : 'Unable to load categories',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    const timeoutId = window.setTimeout(() => {
      void loadCategories()
    }, 0)
    return () => window.clearTimeout(timeoutId)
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return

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

      toast.success(
        editingId === null ? 'Category created' : 'Category updated',
      )
      resetForm()
      await loadCategories()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(category: Category) {
    if (!token) return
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
        err instanceof Error ? err.message : 'Unable to update category',
      )
    }
  }

  async function handleDelete(category: Category) {
    if (!token) return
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
      toast.success('Category deleted')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete category',
      )
    }
  }

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading categories…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Admin"
        title="Manage categories"
        description="Create categories and control which ones appear in the shop."
      />

      <AdminNavigation />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      <Surface>
        <h2>{editingId === null ? 'Add category' : 'Edit category'}</h2>
        <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
          <div className="shop-form-grid">
            <div className="shop-field">
              <label htmlFor="category-name">Name</label>
              <input
                id="category-name"
                className="shop-input"
                required
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </div>

            <div className="shop-field">
              <label htmlFor="category-slug">Slug</label>
              <input
                id="category-slug"
                className="shop-input"
                required
                value={form.slug}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    slug: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="shop-field">
            <label htmlFor="category-description">Description</label>
            <textarea
              id="category-description"
              className="shop-textarea"
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </div>

          <div className="shop-form-actions">
            <Button type="submit" disabled={saving}>
              {saving
                ? 'Saving…'
                : editingId === null
                  ? 'Create category'
                  : 'Save category'}
            </Button>
            {editingId !== null ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </Surface>

      <section className="shop-section">
        {categories.length === 0 ? (
          <EmptyState
            title="No categories yet"
            description="Create the first category above."
          />
        ) : (
          <div className="shop-table-wrap">
            <table className="shop-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Slug</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <strong>{category.name}</strong>
                      {category.description ? (
                        <div className="shop-tiny-note">
                          {category.description}
                        </div>
                      ) : null}
                    </td>
                    <td>{category.slug}</td>
                    <td>
                      <StatusPill
                        tone={category.is_active ? 'good' : 'neutral'}
                      >
                        {category.is_active ? 'Active' : 'Inactive'}
                      </StatusPill>
                    </td>
                    <td>
                      <div className="shop-actions-cell">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEdit(category)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleToggleActive(category)}
                        >
                          {category.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleDelete(category)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminCategoriesPage
