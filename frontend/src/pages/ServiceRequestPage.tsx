import { FileText } from 'lucide-react'
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import {
  createServiceRequest,
  getService,
  uploadServiceRequestFile,
} from '../api/services'
import type { Service } from '../api/types'
import { EmptyState, PageTitle, Surface } from '../components/store-ui'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'
import { SERVICE_DETAIL_FIELDS } from '../features/serviceDetailFields'

type DetailValue = string | number | boolean

const SERVICE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="shop-field">
      <span>
        {label}
        {required ? ' *' : ''}
      </span>
      {children}
      {hint ? <span className="shop-field-hint">{hint}</span> : null}
    </label>
  )
}

function ServiceRequestPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { user, token } = useAuth()

  const [service, setService] = useState<Service | null>(null)
  const [customerNameInput, setCustomerNameInput] = useState<string | null>(
    null,
  )
  const [phone, setPhone] = useState('')
  const [emailInput, setEmailInput] = useState<string | null>(null)
  const customerName = customerNameInput ?? user?.full_name ?? ''
  const email = emailInput ?? user?.email ?? ''
  const [requirements, setRequirements] = useState('')
  const [website, setWebsite] = useState('')
  const [desiredCompletionTime, setDesiredCompletionTime] = useState('')
  const [detailValues, setDetailValues] = useState<Record<string, DetailValue>>(
    {},
  )
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const detailFields = service
    ? SERVICE_DETAIL_FIELDS[service.flow_type]
    : undefined

  const supportsFileUpload =
    service?.flow_type === 'printing' ||
    service?.flow_type === 'binding' ||
    service?.flow_type === 'photocopying' ||
    service?.flow_type === 'tshirt'

  useEffect(() => {
    async function loadService() {
      if (!slug) {
        setError('Service not found')
        setLoading(false)
        return
      }

      try {
        const data = await getService(slug)
        setService(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load service',
        )
      } finally {
        setLoading(false)
      }
    }

    void loadService()
  }, [slug])

  function setDetailValue(name: string, value: DetailValue) {
    setDetailValues((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  function validateDetailFields(): string | null {
    if (!detailFields) {
      return null
    }

    for (const field of detailFields) {
      if (!field.required) {
        continue
      }

      const value = detailValues[field.name]

      const missing = value === undefined || value === ''

      if (field.required && missing) {
        return `Please fill in “${field.label}”.`
      }

      if (field.type === 'number' && !missing) {
        const numericValue = Number(value)

        if (!Number.isInteger(numericValue)) {
          return `Please enter a whole number for “${field.label}”.`
        }
        if (field.min !== undefined && numericValue < field.min) {
          return `“${field.label}” must be at least ${field.min}.`
        }
        if (field.max !== undefined && numericValue > field.max) {
          return `“${field.label}” must be no more than ${field.max}.`
        }
      }
    }

    return null
  }

  function buildServiceDetailsPayload():
    | Record<string, DetailValue>
    | undefined {
    if (!detailFields) {
      return undefined
    }

    const payload: Record<string, DetailValue> = {}

    for (const field of detailFields) {
      const raw = detailValues[field.name]

      if (field.type === 'checkbox') {
        payload[field.name] = Boolean(raw)
        continue
      }

      if (raw === undefined || raw === '') {
        continue
      }

      payload[field.name] = field.type === 'number' ? Number(raw) : raw
    }

    return payload
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null

    if (!file) {
      setSelectedFile(null)
      return
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']

    if (!allowedTypes.includes(file.type)) {
      setSelectedFile(null)
      setError('Choose a PDF, JPEG, or PNG file.')
      event.target.value = ''
      return
    }

    if (file.size > SERVICE_UPLOAD_MAX_BYTES) {
      setSelectedFile(null)
      setError('Files must be 10 MB or smaller.')
      event.target.value = ''
      return
    }

    setError('')
    setSelectedFile(file)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!service) {
      return
    }

    if (!customerName.trim() || !phone.trim() || !requirements.trim()) {
      setError('Name, phone, and a description are required.')
      return
    }

    const detailError = validateDetailFields()
    if (detailError) {
      setError(detailError)
      return
    }

    try {
      setSubmitting(true)
      setError('')

      const request = await createServiceRequest(
        {
          service_id: service.id,
          website: website || undefined,
          customer_name: customerName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          requirements: requirements.trim(),
          desired_completion_time: desiredCompletionTime || undefined,
          service_details: buildServiceDetailsPayload(),
        },
        token ?? undefined,
      )

      if (supportsFileUpload && selectedFile) {
        try {
          await uploadServiceRequestFile(
            request.id,
            selectedFile,
            token ?? undefined,
          )
        } catch {
          toast.error('Request saved; file upload needs attention.')
          setError(
            'Your request was saved, but the file could not be attached. Please contact the shop with your request number.',
          )
          return
        }
      }

      navigate(`/services/request-success/${request.id}`, {
        state: {
          serviceName: service.name,
        },
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit your request.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="shop-page shop-page-narrow">
        <div className="shop-loading">Loading service…</div>
      </div>
    )
  }

  if (error && !service) {
    return (
      <div className="shop-page">
        <EmptyState
          title="Service not found"
          description={error || 'This service is not currently listed.'}
          action={{ label: 'Browse services', to: '/services' }}
        />
      </div>
    )
  }

  if (!service) {
    return null
  }

  return (
    <div className="shop-page shop-page-narrow">
      <Link className="shop-text-link" to={`/services/${service.slug}`}>
        ← Back to service
      </Link>

      <section className="shop-section">
        <PageTitle
          eyebrow="Service request"
          title={`Request ${service.name}`}
          description="Share what you need. Staff will review the details and contact you with pricing or next steps."
        />

        <Surface>
          {service.instructions ? (
            <div className="shop-disclaimer">{service.instructions}</div>
          ) : null}

          <form
            className="shop-form-stack shop-section"
            onSubmit={handleSubmit}
          >
            <label className="shop-honeypot" aria-hidden="true">
              Website
              <input
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </label>

            <div className="shop-form-grid">
              <Field label="Name" required>
                <input
                  className="shop-input"
                  autoComplete="name"
                  maxLength={150}
                  value={customerName}
                  onChange={(event) => setCustomerNameInput(event.target.value)}
                  required
                />
              </Field>

              <Field label="Phone" required>
                <input
                  className="shop-input"
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                />
              </Field>

              <Field label="Email" hint="Optional">
                <input
                  className="shop-input"
                  type="email"
                  autoComplete="email"
                  maxLength={255}
                  value={email}
                  onChange={(event) => setEmailInput(event.target.value)}
                />
              </Field>

              <Field label="Preferred completion time" hint="Optional">
                <input
                  className="shop-input"
                  type="datetime-local"
                  value={desiredCompletionTime}
                  onChange={(event) =>
                    setDesiredCompletionTime(event.target.value)
                  }
                />
              </Field>
            </div>

            {detailFields && detailFields.length > 0 ? (
              <div className="shop-panel-soft shop-form-stack">
                <h2>Service details</h2>
                <div className="shop-form-grid">
                  {detailFields.map((field) => (
                    <Field
                      key={field.name}
                      label={field.label}
                      required={field.required}
                    >
                      {field.type === 'checkbox' ? (
                        <span className="shop-inline-meta">
                          <input
                            type="checkbox"
                            checked={Boolean(detailValues[field.name])}
                            onChange={(event) =>
                              setDetailValue(field.name, event.target.checked)
                            }
                          />
                          {field.label}
                        </span>
                      ) : field.type === 'select' ? (
                        <select
                          className="shop-select"
                          required={field.required}
                          value={String(detailValues[field.name] ?? '')}
                          onChange={(event) =>
                            setDetailValue(field.name, event.target.value)
                          }
                        >
                          <option value="">Select</option>
                          {field.options?.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          className="shop-input"
                          type={field.type === 'number' ? 'number' : 'text'}
                          min={field.min}
                          max={field.max}
                          step={field.type === 'number' ? 1 : undefined}
                          required={field.required}
                          value={String(detailValues[field.name] ?? '')}
                          onChange={(event) =>
                            setDetailValue(field.name, event.target.value)
                          }
                        />
                      )}
                    </Field>
                  ))}
                </div>
              </div>
            ) : null}

            <Field label="Tell us what you need" required>
              <textarea
                className="shop-textarea"
                rows={4}
                maxLength={10000}
                value={requirements}
                onChange={(event) => setRequirements(event.target.value)}
                required
              />
            </Field>

            {supportsFileUpload ? (
              <Field
                label="Artwork or document"
                hint="Optional · PDF, JPEG, or PNG · up to 10 MB"
              >
                <input
                  className="shop-input"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleFileChange}
                />
                {selectedFile ? (
                  <span className="shop-inline-meta">
                    <FileText size={16} aria-hidden="true" />
                    {selectedFile.name}
                  </span>
                ) : null}
              </Field>
            ) : null}

            {error ? (
              <div className="shop-form-error" role="alert">
                {error}
              </div>
            ) : null}

            <Button type="submit" disabled={submitting}>
              {submitting ? 'Sending request…' : 'Submit request'}
            </Button>

            <p className="shop-fine-print">
              Your files are stored privately and can be accessed only by you
              and authorised shop staff.
            </p>
          </form>
        </Surface>
      </section>
    </div>
  )
}

export default ServiceRequestPage
