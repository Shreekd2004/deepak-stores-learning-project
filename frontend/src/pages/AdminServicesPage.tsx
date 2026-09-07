import { useCallback, useEffect, useState, type FormEvent } from 'react'

import Navbar from '../components/Navbar'
import {
  createService,
  deleteService,
  getAllServices,
  updateService,
} from '../api/services'
import { useAuth } from '../context/AuthContext'
import type { Service } from '../api/types'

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
  flow_type: '',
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
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load services',
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (authLoading) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadServices()
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!token) {
      return
    }

    let startingPrice: number | null = null

    if (form.starting_price.trim() !== '') {
      startingPrice = Math.round(
        Number.parseFloat(form.starting_price) * 100,
      )

      if (!Number.isFinite(startingPrice) || startingPrice < 0) {
        setError('Please enter a valid starting price in rupees.')
        return
      }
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

      resetForm()
      await loadServices()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save service',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(service: Service) {
    if (!token) {
      return
    }

    try {
      setError('')

      await updateService(
        service.id,
        { is_active: !service.is_active },
        token,
      )

      await loadServices()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update service',
      )
    }
  }

  async function handleDelete(service: Service) {
    if (!token) {
      return
    }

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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete service',
      )
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">Loading services...</p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="text-3xl font-bold">Manage Services</h1>

        <p className="mt-2 text-gray-500">
          Create, edit, and deactivate shop services.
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
            {editingId === null ? 'Add Service' : 'Edit Service'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="service-name"
                className="block text-sm font-medium"
              >
                Name
              </label>
              <input
                id="service-name"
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
                htmlFor="service-slug"
                className="block text-sm font-medium"
              >
                Slug
              </label>
              <input
                id="service-slug"
                type="text"
                required
                value={form.slug}
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="service-flow-type"
                className="block text-sm font-medium"
              >
                Flow Type
              </label>
              <select
                id="service-flow-type"
                required
                value={form.flow_type}
                onChange={(event) =>
                  setForm({
                    ...form,
                    flow_type: event.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              >
                <option value="">Select a flow type</option>
                {FLOW_TYPES.map((flowType) => (
                  <option key={flowType} value={flowType}>
                    {flowType}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="service-starting-price"
                className="block text-sm font-medium"
              >
                Starting Price (₹, optional)
              </label>
              <input
                id="service-starting-price"
                type="number"
                min="0"
                step="0.01"
                value={form.starting_price}
                onChange={(event) =>
                  setForm({
                    ...form,
                    starting_price: event.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm({
                    ...form,
                    is_active: event.target.checked,
                  })
                }
              />
              Active
            </label>
          </div>

          <div>
            <label
              htmlFor="service-description"
              className="block text-sm font-medium"
            >
              Description
            </label>
            <textarea
              id="service-description"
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

          <div>
            <label
              htmlFor="service-instructions"
              className="block text-sm font-medium"
            >
              Customer Instructions
            </label>
            <textarea
              id="service-instructions"
              rows={3}
              value={form.instructions}
              onChange={(event) =>
                setForm({
                  ...form,
                  instructions: event.target.value,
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
                  ? 'Create Service'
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
            <table className="w-full min-w-[800px] text-left">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Service
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Flow Type
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Starting Price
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
                {services.map((service) => (
                  <tr key={service.id}>
                    <td className="px-6 py-4">
                      <div className="font-semibold">
                        {service.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {service.slug}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm">
                      {service.flow_type}
                    </td>

                    <td className="px-6 py-4">
                      {service.starting_price !== null
                        ? `₹${(service.starting_price / 100).toFixed(2)}`
                        : '—'}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-sm ${
                          service.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {service.is_active
                          ? 'Active'
                          : 'Inactive'}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex gap-3 text-sm font-medium">
                        <button
                          type="button"
                          onClick={() => startEdit(service)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleActive(service)
                          }
                          className="text-gray-600 hover:text-gray-800"
                        >
                          {service.is_active
                            ? 'Deactivate'
                            : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(service)}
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

export default AdminServicesPage
