import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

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

function MyServiceRequestsPage() {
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

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">
            Loading service requests...
          </p>
        </main>
      </div>
    )
  }

  if (!user || !token) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-xl border bg-white p-10 text-center shadow-sm">
            <h1 className="text-2xl font-bold">
              Login required
            </h1>

            <p className="mt-2 text-gray-500">
              Please log in to view your service requests.
            </p>

            <Link
              to="/login"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white"
            >
              Log In
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">
              My Service Requests
            </h1>

            <p className="mt-2 text-gray-500">
              View your service request history and status.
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
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {requests.length === 0 ? (
          <div className="mt-10 rounded-xl border bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold">
              No service requests yet
            </h2>

            <p className="mt-2 text-gray-500">
              Your service request history will appear here.
            </p>

            <Link
              to="/services"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white"
            >
              Browse Services
            </Link>
          </div>
        ) : (
          <div className="mt-10 overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold">
                      Request
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Service
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Date
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Status
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Quoted Amount
                    </th>

                    <th className="px-6 py-4 text-sm font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {requests.map((request) => (
                    <tr key={request.id}>
                      <td className="px-6 py-5 font-semibold">
                        #{request.id}
                      </td>

                      <td className="px-6 py-5">
                        Service #{request.service_id}
                      </td>

                      <td className="px-6 py-5 text-gray-600">
                        {new Date(request.created_at).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-5">
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-sm">
                          {formatStatus(request.status)}
                        </span>
                      </td>

                      <td className="px-6 py-5 font-medium">
                        {request.quoted_amount ? (
                          <>
                            ₹
                            {(request.quoted_amount / 100).toFixed(2)}
                          </>
                        ) : (
                          <span className="text-gray-500">Not quoted yet</span>
                        )}
                      </td>

                      <td className="px-6 py-5">
                        <Link
                          to={`/services/${request.service_id}/request`}
                          className="font-medium text-blue-600 hover:text-blue-700"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default MyServiceRequestsPage