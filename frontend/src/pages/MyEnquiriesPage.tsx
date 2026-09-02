import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getMyEnquiries } from '../api/enquiries'
import { useAuth } from '../context/AuthContext'
import type { Enquiry } from '../api/types'

function formatLabel(value: string) {
  return value
    .split('_')
    .map(
      (word) => word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ')
}

function MyEnquiriesPage() {
  const { token, loading: authLoading } = useAuth()

  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadEnquiries() {
      if (!token) {
        setLoading(false)
        return
      }

      try {
        setError('')

        const data = await getMyEnquiries(token)

        setEnquiries(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load enquiries',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      loadEnquiries()
    }
  }, [token, authLoading])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">Loading enquiries...</p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Enquiries</h1>

            <p className="mt-2 text-gray-500">
              Track the enquiries you have submitted to our staff.
            </p>
          </div>

          <Link
            to="/enquiries"
            className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
          >
            New Enquiry
          </Link>
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {enquiries.length === 0 ? (
          <div className="mt-10 rounded-xl border bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold">
              No enquiries yet
            </h2>

            <p className="mt-2 text-gray-500">
              Submit an enquiry for recharge, bank, or insurance
              assistance and it will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-10 space-y-4">
            {enquiries.map((enquiry) => (
              <div
                key={enquiry.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">
                    {formatLabel(enquiry.service_type)}
                  </h2>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-sm">
                    {formatLabel(enquiry.status)}
                  </span>
                </div>

                <p className="mt-2 text-gray-600">
                  {enquiry.message}
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  Preferred contact time:{' '}
                  {enquiry.preferred_contact_time} · Submitted{' '}
                  {new Date(
                    enquiry.created_at,
                  ).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default MyEnquiriesPage
