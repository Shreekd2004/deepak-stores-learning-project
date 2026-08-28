import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getMyServiceRequests } from '../api/services'
import { useAuth } from '../context/AuthContext'
import type { ServiceRequest } from '../api/types'

function formatStatus(status: string) {
  return status
    .split('_')
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ')
}

function formatAmount(amount: number | null) {
  if (amount === null) {
    return 'Not quoted yet'
  }

  return `₹${(amount / 100).toFixed(2)}`
}

function ServiceRequestsPage() {
  const { user, token, loading: authLoading } = useAuth()

  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadRequests() {
      if (!token || !user) {
        setLoading(false)
        return
      }

      try {
        setError('')

        const data = await getMyServiceRequests(token)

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

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-5xl px-6 py-12">
          <p className="text-gray-500">
            Loading your service requests...
          </p>
        </main>
      </div>
    )
  }

  if (!user || !token) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">
              My Service Requests
            </h1>

            <p className="mt-2 text-gray-500">
              Track requests you have submitted to Deepak
              Stores.
            </p>
          </div>

          <Link
            to="/services"
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Browse Services
          </Link>
        </div>

        {error && (
          <div className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {!error && requests.length === 0 && (
          <div className="mt-10 rounded-xl border bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-bold">
              No service requests yet
            </h2>

            <p className="mt-2 text-gray-500">
              Once you submit a service request, it will
              appear here.
            </p>

            <Link
              to="/services"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Explore Services
            </Link>
          </div>
        )}

        {!error && requests.length > 0 && (
          <div className="mt-10 space-y-6">
            {requests.map((request) => (
              <article
                key={request.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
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

                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-500">
                      Requirements
                    </p>

                    <p className="mt-1 whitespace-pre-line">
                      {request.requirements}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-500">
                      Quote
                    </p>

                    <p className="mt-1 font-semibold">
                      {formatAmount(
                        request.quoted_amount,
                      )}
                    </p>
                  </div>
                </div>

                {request.staff_notes && (
                  <div className="mt-6 rounded-lg bg-gray-50 p-4">
                    <p className="text-sm font-semibold">
                      Staff notes
                    </p>

                    <p className="mt-1 whitespace-pre-line text-gray-600">
                      {request.staff_notes}
                    </p>
                  </div>
                )}

                <div className="mt-6 border-t pt-4 text-sm text-gray-500">
                  Submitted{' '}
                  {new Date(
                    request.created_at,
                  ).toLocaleString()}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default ServiceRequestsPage