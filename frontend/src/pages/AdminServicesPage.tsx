import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { toast } from 'sonner'

import {
  createService,
  deleteService,
  getAllServices,
  updateService,
} from '../api/services'
import type { Service } from '../api/types'
import { AdminNavigation } from '../components/AdminNav'
import {
  EmptyState,
  PageTitle,
  StatusPill,
  Surface,
} from '../components/store-ui'
import {
  formatRupees,
  formatStatusLabel,
  paiseFromRupees,
} from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

const FLOW_TYPES = [
  'printing',
  'binding',
  'photocopying',
  'tshirt',
  'enquiry',
  'fixed_price',
]

interface FormState {
  name: string
  slug: string
  flow_type: string
  description: string
  instructions: string
  starting_price: string
  is_active: boolean
}

const EMPTY_FORM: FormState = {
  name: '',
  slug: '',
  flow_type: 'printing',
  description: '',
  instructions: '',
  starting_price: '',
  is_active: true,
}

function AdminServicesPage() {
  const { token, loading: authLoading } = useAuth()

  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const loadServices = useCallback(async () => {
    if (!token) {
      setLoading(false)
      return
    }
    try {
      setServices(await getAllServices(token))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load services')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (authLoading) return
    const timeoutId = window.setTimeout(() => {
      void loadServices()
    }, 0)
    return () => window.clearTimeout(timeoutId)
  }, [authLoading, loadServices])

  function startEdit(service: Service) {
    setEditingId(service.id)
    setForm({
      name: service.name,
      slug: service.slug,
      flow_type: service.flow_type,
      description: service.description ?? '',
      instructions: service.instructions ?? '',
      starting_price:
        service.starting_price !== null
          ? (service.starting_price / 100).toFixed(2)
          : '',
      is_active: service.is_active,
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return

    const startingPrice = paiseFromRupees(form.starting_price)
    if (form.starting_price.trim() !== '' && startingPrice === null) {
      setError('Enter a valid starting price.')
      return
    }

    try {
      setSaving(true)
      setError('')
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        flow_type: form.flow_type,
        description: form.description.trim() || null,
        instructions: form.instructions.trim() || null,
        starting_price: startingPrice,
        is_active: form.is_active,
      }

      if (editingId === null) {
        await createService(payload, token)
      } else {
        await updateService(editingId, payload, token)
      }

      toast.success(
        editingId === null ? 'Service created' : 'Service updated',
      )
      resetForm()
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(service: Service) {
    if (!token) return
    try {
      setError('')
      await updateService(
        service.id,
        { is_active: !service.is_active },
        token,
      )
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update service')
    }
  }

  async function handleDelete(service: Service) {
    if (!token) return
    if (
      !window.confirm(
        `Delete service "${service.name}"? This cannot be undone.`,
      )
    ) {
      return
    }

    try {
      setError('')
      await deleteService(service.id, token)
      await loadServices()
      toast.success('Service deleted')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete service')
    }
  }

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading services…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Admin"
        title="Manage services"
        description="Set customer instructions, quote flow, and starting prices."
      />

      <AdminNavigation />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      <Surface>
        <h2>{editingId === null ? 'Add service' : 'Edit service'}</h2>
        <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
          <div className="shop-form-grid">
            <div className="shop-field">
              <label htmlFor="service-name">Name</label>
              <input
                id="service-name"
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
              <label htmlFor="service-slug">Slug</label>
              <input
                id="service-slug"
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

            <div className="shop-field">
              <label htmlFor="service-flow">Flow type</label>
              <select
                id="service-flow"
                className="shop-select"
                required
                value={form.flow_type}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    flow_type: event.target.value,
                  }))
                }
              >
                {FLOW_TYPES.map((flow) => (
                  <option key={flow} value={flow}>
                    {formatStatusLabel(flow)}
                  </option>
                ))}
              </select>
            </div>

            <div className="shop-field">
              <label htmlFor="service-price">Starting price (₹)</label>
              <input
                id="service-price"
                className="shop-input"
                type="number"
                min="0"
                step="0.01"
                value={form.starting_price}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    starting_price: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <label className="shop-inline-meta">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  is_active: event.target.checked,
                }))
              }
            />
            <span>Active</span>
          </label>

          <div className="shop-field">
            <label htmlFor="service-description">Description</label>
            <textarea
              id="service-description"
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

          <div className="shop-field">
            <label htmlFor="service-instructions">Customer instructions</label>
            <textarea
              id="service-instructions"
              className="shop-textarea"
              rows={3}
              value={form.instructions}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  instructions: event.target.value,
                }))
              }
            />
          </div>

          <div className="shop-form-actions">
            <Button type="submit" disabled={saving}>
              {saving
                ? 'Saving…'
                : editingId === null
                  ? 'Create service'
                  : 'Save service'}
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
        {services.length === 0 ? (
          <EmptyState
            title="No services yet"
            description="Create the first shop service above."
          />
        ) : (
          <div className="shop-table-wrap">
            <table className="shop-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Flow</th>
                  <th>Starting price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((service) => (
                  <tr key={service.id}>
                    <td>
                      <strong>{service.name}</strong>
                      <div className="shop-tiny-note">{service.slug}</div>
                    </td>
                    <td>{formatStatusLabel(service.flow_type)}</td>
                    <td>
                      {service.starting_price === null
                        ? 'By quote'
                        : formatRupees(service.starting_price)}
                    </td>
                    <td>
                      <StatusPill
                        tone={service.is_active ? 'good' : 'neutral'}
                      >
                        {service.is_active ? 'Active' : 'Inactive'}
                      </StatusPill>
                    </td>
                    <td>
                      <div className="shop-actions-cell">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEdit(service)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleToggleActive(service)}
                        >
                          {service.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleDelete(service)}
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

export default AdminServicesPage
