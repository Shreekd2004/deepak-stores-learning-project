import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

import Navbar from '../components/Navbar'
import {
  getAllServiceRequests,
  updateServiceRequest,
} from '../api/services'
import { useAuth } from '../context/AuthContext'
import type { ServiceRequest } from '../api/types'

const REQUEST_STATUSES = [
  'submitted',
  'reviewing',
  'quoted',
  'in_progress',
  'ready',
  'completed',
  'cancelled',
]

function formatStatus(status: string) {
  return status
    .split('_')
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ')
}

function ServiceRequestsDashboardPage() {
  const { user, token, loading: authLoading } = useAuth()

  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(
    null,
  )

  useEffect(() => {
    async function loadRequests() {
      if (!token || !user) {
        setLoading(false)
        return
      }

      try {
        setError('')

        /*
         * The current backend endpoint is customer-scoped.
         * Until a staff-list endpoint exists, do not pretend
         * this endpoint returns every customer's request.
         */
        if (user.role !== 'staff' && user.role !== 'admin') {
          setLoading(false)
          return
        }

        const data = await getAllServiceRequests(token)

        setRequests(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load service requests',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      loadRequests()
    }
  }, [token, user, authLoading])

  async function handleUpdate(
    request: ServiceRequest,
    status: string,
    quotedAmount: string,
    staffNotes: string,
  ) {
    if (!token) {
      return
    }

    try {
      setUpdatingId(request.id)
      setError('')

      const updated = await updateServiceRequest(
        request.id,
        {
          status,
          quoted_amount:
            quotedAmount.trim() === ''
              ? null
              : Math.round(
                  Number(quotedAmount) * 100,
                ),
          staff_notes: staffNotes.trim() || null,
        },
        token,
      )

      setRequests((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update service request',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">
            Loading service requests...
          </p>
        </main>
      </div>
    )
  }

  if (!user || !token) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== 'staff' && user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <div>
          <h1 className="text-3xl font-bold">
            Service Requests
          </h1>

          <p className="mt-2 text-gray-500">
            Review and manage customer service requests.
          </p>
        </div>

        <Link
          to="/dashboard"
          className="font-medium text-blue-600 hover:text-blue-700"
        >
          Orders Dashboard
        </Link>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {requests.length === 0 ? (
          <div className="mt-10 rounded-xl border bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-bold">
              No service requests
            </h2>

            <p className="mt-2 text-gray-500">
              There are currently no requests available.
            </p>
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            {requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                updating={updatingId === request.id}
                onUpdate={handleUpdate}
              />
            ))}
          </div>
        )}

        <Link
          to="/"
          className="mt-8 inline-block font-medium text-blue-600 hover:text-blue-700"
        >
          ← Back to Store
        </Link>
      </main>
    </div>
  )
}

function RequestCard({
  request,
  updating,
  onUpdate,
}: {
  request: ServiceRequest
  updating: boolean
  onUpdate: (
    request: ServiceRequest,
    status: string,
    quotedAmount: string,
    staffNotes: string,
  ) => Promise<void>
}) {
  const [status, setStatus] = useState(request.status)
  const [quotedAmount, setQuotedAmount] = useState(
    request.quoted_amount === null
      ? ''
      : (request.quoted_amount / 100).toFixed(2),
  )
  const [staffNotes, setStaffNotes] = useState(
    request.staff_notes ?? '',
  )

  return (
    <article className="rounded-xl border bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <p className="text-sm text-gray-500">
            Request #{request.id}
          </p>

          <h2 className="mt-1 text-xl font-bold">
            Service #{request.service_id}
          </h2>
        </div>

        <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
          {formatStatus(request.status)}
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="font-semibold">
            Customer
          </h3>

          <div className="mt-2 text-sm text-gray-600">
            <p>{request.customer_name}</p>
            <p>{request.phone}</p>

            {request.email && (
              <p>{request.email}</p>
            )}
          </div>
        </div>

        <div>
          <h3 className="font-semibold">
            Requirements
          </h3>

          <p className="mt-2 whitespace-pre-line text-sm text-gray-600">
            {request.requirements}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 border-t pt-6 md:grid-cols-3">
        <div>
          <label
            htmlFor={`status-${request.id}`}
            className="block text-sm font-semibold"
          >
            Status
          </label>

          <select
            id={`status-${request.id}`}
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
            className="mt-2 w-full rounded-lg border px-3 py-2"
          >
            {REQUEST_STATUSES.map((item) => (
              <option key={item} value={item}>
                {formatStatus(item)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`quote-${request.id}`}
            className="block text-sm font-semibold"
          >
            Quote (₹)
          </label>

          <input
            id={`quote-${request.id}`}
            type="number"
            min="0"
            step="0.01"
            value={quotedAmount}
            onChange={(event) =>
              setQuotedAmount(event.target.value)
            }
            className="mt-2 w-full rounded-lg border px-3 py-2"
            placeholder="e.g. 150"
          />
        </div>

        <div>
          <label
            htmlFor={`notes-${request.id}`}
            className="block text-sm font-semibold"
          >
            Staff Notes
          </label>

          <textarea
            id={`notes-${request.id}`}
            value={staffNotes}
            onChange={(event) =>
              setStaffNotes(event.target.value)
            }
            rows={3}
            className="mt-2 w-full rounded-lg border px-3 py-2"
            placeholder="Internal/customer-facing notes..."
          />
        </div>
      </div>

      <button
        type="button"
        disabled={updating}
        onClick={() =>
          onUpdate(
            request,
            status,
            quotedAmount,
            staffNotes,
          )
        }
        className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
      >
        {updating ? 'Saving...' : 'Save Changes'}
      </button>
    </article>
  )
}

export default ServiceRequestsDashboardPage