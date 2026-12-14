import { Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { getAllEnquiries, updateEnquiry } from '../api/enquiries'
import type { Enquiry, EnquiryStatus } from '../api/types'
import { StaffNavigation } from '../components/AdminNav'
import { EmptyState, PageTitle } from '../components/store-ui'
import { formatStatusLabel } from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'new',
  'contacted',
  'resolved',
  'closed',
]

function EnquiriesDashboardPage() {
  const { token, loading: authLoading } = useAuth()

  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState<number | null>(null)
  const [notes, setNotes] = useState<Record<number, string>>({})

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
        setNotes(
          Object.fromEntries(
            data.map((enquiry) => [enquiry.id, enquiry.internal_notes ?? '']),
          ),
        )
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load enquiries',
        )
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      void loadEnquiries()
    }
  }, [token, authLoading])

  async function save(
    id: number,
    changes: { status?: string; internal_notes?: string | null },
  ) {
    if (!token) return
    setSavingId(id)
    setError('')

    try {
      const updated = await updateEnquiry(id, changes, token)
      setEnquiries((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
      toast.success(`Enquiry #${id} saved`)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update the enquiry.',
      )
    } finally {
      setSavingId(null)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading enquiries…</div>
      </div>
    )
  }

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Staff workspace"
        title="Enquiries"
        description="Keep contact details and internal follow-up notes together."
      />

      <StaffNavigation />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      {enquiries.length === 0 ? (
        <EmptyState
          title="No enquiries yet"
          description="Enquiries from customers will appear here."
        />
      ) : (
        <div className="shop-table-wrap">
          <table className="shop-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Customer</th>
                <th>Message</th>
                <th>Status</th>
                <th>Internal notes</th>
                <th>Save</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((enquiry) => (
                <tr key={enquiry.id}>
                  <td>{formatStatusLabel(enquiry.service_type)}</td>
                  <td>
                    {enquiry.name}
                    <div className="shop-tiny-note">{enquiry.phone}</div>
                    <div className="shop-tiny-note">
                      Prefers: {enquiry.preferred_contact_time}
                    </div>
                  </td>
                  <td>{enquiry.message}</td>
                  <td>
                    <select
                      className="shop-select"
                      aria-label={`Status for enquiry ${enquiry.id}`}
                      value={enquiry.status}
                      disabled={savingId === enquiry.id}
                      onChange={(event) =>
                        void save(enquiry.id, {
                          status: event.target.value,
                          internal_notes: notes[enquiry.id] ?? '',
                        })
                      }
                    >
                      {ENQUIRY_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {formatStatusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <textarea
                      className="shop-textarea"
                      rows={2}
                      value={notes[enquiry.id] ?? enquiry.internal_notes ?? ''}
                      onChange={(event) =>
                        setNotes((current) => ({
                          ...current,
                          [enquiry.id]: event.target.value,
                        }))
                      }
                    />
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={savingId === enquiry.id}
                      onClick={() =>
                        void save(enquiry.id, {
                          status: enquiry.status,
                          internal_notes: notes[enquiry.id] ?? '',
                        })
                      }
                    >
                      <Save aria-hidden="true" /> Save
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default EnquiriesDashboardPage
