import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getAllEnquiries, updateEnquiry } from '../api/enquiries'
import { useAuth } from '../context/AuthContext'
import type { Enquiry, EnquiryStatus } from '../api/types'

const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'new',
  'contacted',
  'resolved',
  'closed',
]

function formatLabel(value: string) {
  return value
    .split('_')
    .map(
      (word) => word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ')
}

function EnquiriesDashboardPage() {
  const { token, loading: authLoading } = useAuth()

  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(
    null,
  )
  const [notesDrafts, setNotesDrafts] = useState<
    Record<number, string>
  >({})

  useEffect(() => {
    async function loadEnquiries() {
      if (!token) {
        setLoading(false)
        return
      }

      try {
        setError('')

        const data = await getAllEnquiries(token)

        setEnquiries(data)
        setNotesDrafts(
          Object.fromEntries(
            data.map((enquiry) => [
              enquiry.id,
              enquiry.internal_notes ?? '',
            ]),
          ),
        )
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

  async function handleUpdate(
    enquiryId: number,
    changes: { status?: string; internal_notes?: string | null },
  ) {
    if (!token) {
      return
    }

    try {
      setUpdatingId(enquiryId)
      setError('')

      const updated = await updateEnquiry(
        enquiryId,
        changes,
        token,
      )

      setEnquiries((current) =>
        current.map((enquiry) =>
          enquiry.id === updated.id ? updated : enquiry,
        ),
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update enquiry',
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
          <p className="text-gray-500">Loading enquiries...</p>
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
              Enquiries Dashboard
            </h1>

            <p className="mt-2 text-gray-500">
              View and manage customer enquiries for recharge,
              bank, and insurance services.
            </p>
          </div>

          <Link
            to="/dashboard"
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Order Dashboard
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
              Customer enquiries will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-10 overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold">
                      Enquiry
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold">
                      Customer
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold">
                      Message
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold">
                      Status
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold">
                      Internal Notes
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {enquiries.map((enquiry) => (
                    <tr key={enquiry.id}>
                      <td className="px-6 py-5">
                        <div className="font-semibold">
                          #{enquiry.id}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatLabel(enquiry.service_type)}
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <div>{enquiry.name}</div>
                        <div className="text-sm text-gray-500">
                          {enquiry.phone}
                        </div>
                        <div className="text-sm text-gray-500">
                          Prefers:{' '}
                          {enquiry.preferred_contact_time}
                        </div>
                      </td>

                      <td className="max-w-xs px-6 py-5 text-sm">
                        {enquiry.message}
                      </td>

                      <td className="px-6 py-5">
                        <select
                          value={enquiry.status}
                          disabled={updatingId === enquiry.id}
                          onChange={(event) =>
                            handleUpdate(enquiry.id, {
                              status: event.target.value,
                            })
                          }
                          className="rounded-lg border px-3 py-2 text-sm"
                        >
                          {ENQUIRY_STATUSES.map((status) => (
                            <option
                              key={status}
                              value={status}
                            >
                              {formatLabel(status)}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-2">
                          <textarea
                            rows={2}
                            value={
                              notesDrafts[enquiry.id] ?? ''
                            }
                            onChange={(event) =>
                              setNotesDrafts((drafts) => ({
                                ...drafts,
                                [enquiry.id]:
                                  event.target.value,
                              }))
                            }
                            className="w-56 rounded-lg border px-3 py-2 text-sm"
                          />

                          <button
                            type="button"
                            disabled={
                              updatingId === enquiry.id
                            }
                            onClick={() =>
                              handleUpdate(enquiry.id, {
                                internal_notes:
                                  notesDrafts[enquiry.id] ??
                                  '',
                              })
                            }
                            className="self-start rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
                          >
                            Save Notes
                          </button>
                        </div>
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

export default EnquiriesDashboardPage
