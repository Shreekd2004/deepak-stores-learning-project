import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom'

import Navbar from '../components/Navbar'
import {
  createServiceRequest,
  getService,
  uploadServiceRequestFile,
} from '../api/services'
import { useAuth } from '../context/AuthContext'
import type { Service } from '../api/types'
import { SERVICE_DETAIL_FIELDS } from '../features/serviceDetailFields'

type DetailValue = string | number | boolean

function ServiceRequestPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()

  const [service, setService] = useState<Service | null>(null)

  const [customerName, setCustomerName] = useState(
    user?.full_name ?? '',
  )
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState(
    user?.email ?? '',
  )
  const [requirements, setRequirements] = useState('')
  const [website, setWebsite] = useState('')
  const [desiredCompletionTime, setDesiredCompletionTime] =
    useState('')

  const [detailValues, setDetailValues] = useState<
    Record<string, DetailValue>
  >({})
  const [selectedFile, setSelectedFile] = useState<File | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const detailFields = service
    ? SERVICE_DETAIL_FIELDS[service.flow_type]
    : undefined

  const requiresFileUpload =
    service?.flow_type === 'printing' ||
    service?.flow_type === 'binding' ||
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

        if (!customerName && user?.full_name) {
          setCustomerName(user.full_name)
        }

        if (!email && user?.email) {
          setEmail(user.email)
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load service',
        )
      } finally {
        setLoading(false)
      }
    }

    loadService()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, user])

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

      if (
        value === undefined ||
        value === '' ||
        (field.type === 'number' && Number.isNaN(Number(value)))
      ) {
        return `Please fill in "${field.label}".`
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

      if (raw === undefined || raw === '') {
        continue
      }

      payload[field.name] =
        field.type === 'number' ? Number(raw) : raw
    }

    return payload
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0] ?? null

    if (!file) {
      setSelectedFile(null)
      return
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]

    if (!allowedTypes.includes(file.type)) {
      setSelectedFile(null)
      setError('Please upload a PDF, JPEG, or PNG file.')
      event.target.value = ''
      return
    }

    const maxSize = 10 * 1024 * 1024

    if (file.size > maxSize) {
      setSelectedFile(null)
      setError('File size must not exceed 10 MB.')
      event.target.value = ''
      return
    }

    setError('')
    setSelectedFile(file)
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!service) {
      return
    }

    if (!customerName.trim()) {
      setError('Please enter your name.')
      return
    }

    if (!phone.trim()) {
      setError('Please enter your phone number.')
      return
    }

    if (!requirements.trim()) {
      setError('Please describe what you need.')
      return
    }

    const detailError = validateDetailFields()

    if (detailError) {
      setError(detailError)
      return
    }

    if (requiresFileUpload && !selectedFile) {
      setError('Please select a file to upload.')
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
          desired_completion_time:
            desiredCompletionTime || undefined,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          service_details: buildServiceDetailsPayload() as any,
        },
        token ?? undefined,
      )

      if (requiresFileUpload && selectedFile) {
        await uploadServiceRequestFile(
          request.id,
          selectedFile,
          token ?? undefined,
        )
      }

      navigate(`/services/request-success/${request.id}`, {
        state: {
          serviceName: service.name,
        },
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit service request',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-4xl px-6 py-12">
          <p className="text-gray-500">
            Loading service...
          </p>
        </main>
      </div>
    )
  }

  if (error && !service) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-xl border bg-white p-10 text-center shadow-sm">
            <h1 className="text-2xl font-bold">
              Service not found
            </h1>

            <p className="mt-2 text-gray-500">
              {error}
            </p>

            <Link
              to="/services"
              className="mt-6 inline-block rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white"
            >
              Back to Services
            </Link>
          </div>
        </main>
      </div>
    )
  }

  if (!service) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 py-12">
        <Link
          to={`/services/${service.slug}`}
          className="font-medium text-blue-600 hover:text-blue-700"
        >
          ← Back to Service
        </Link>

        <div className="mt-8 rounded-xl border bg-white p-8 shadow-sm">
          <h1 className="text-3xl font-bold">
            Request {service.name}
          </h1>

          <p className="mt-2 text-gray-500">
            Tell us what you need and our staff will review
            your request.
          </p>

          {service.instructions && (
            <div className="mt-6 rounded-lg bg-gray-50 p-5">
              <h2 className="font-bold">
                What you need to provide
              </h2>

              <p className="mt-2 whitespace-pre-line text-sm text-gray-600">
                {service.instructions}
              </p>
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6"
          >
            <input
              type="text"
              name="website"
              autoComplete="off"
              tabIndex={-1}
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px' }}
              value={website}
              onChange={(event) =>
                setWebsite(event.target.value)
              }
            />

            <div>
              <label
                htmlFor="customer-name"
                className="block text-sm font-semibold"
              >
                Name
              </label>

              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(event) =>
                  setCustomerName(event.target.value)
                }
                maxLength={150}
                required
                className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                placeholder="Your name"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-semibold"
              >
                Phone
              </label>

              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value)
                }
                maxLength={30}
                required
                className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                placeholder="9876543210"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold"
              >
                Email <span className="font-normal text-gray-500">(optional)</span>
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                maxLength={255}
                className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                placeholder="you@example.com"
              />
            </div>

            {detailFields && detailFields.length > 0 && (
              <div className="space-y-6 rounded-lg border border-blue-100 bg-blue-50/40 p-5">
                <h2 className="font-bold">
                  Service details
                </h2>

                {detailFields.map((field) => {
                  if (field.type === 'checkbox') {
                    return (
                      <label
                        key={field.name}
                        className="flex items-center gap-3 text-sm font-medium"
                      >
                        <input
                          type="checkbox"
                          checked={
                            Boolean(detailValues[field.name])
                          }
                          onChange={(event) =>
                            setDetailValue(
                              field.name,
                              event.target.checked,
                            )
                          }
                          className="h-4 w-4"
                        />

                        {field.label}
                      </label>
                    )
                  }

                  if (field.type === 'select') {
                    return (
                      <div key={field.name}>
                        <label
                          htmlFor={field.name}
                          className="block text-sm font-semibold"
                        >
                          {field.label}
                        </label>

                        <select
                          id={field.name}
                          value={
                            (detailValues[field.name] as string) ?? ''
                          }
                          onChange={(event) =>
                            setDetailValue(
                              field.name,
                              event.target.value,
                            )
                          }
                          required={field.required}
                          className="mt-2 w-full rounded-lg border bg-white px-4 py-3 outline-none focus:border-blue-500"
                        >
                          <option value="" disabled>
                            Select {field.label.toLowerCase()}
                          </option>

                          {field.options?.map((option) => (
                            <option
                              key={option.value}
                              value={option.value}
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )
                  }

                  return (
                    <div key={field.name}>
                      <label
                        htmlFor={field.name}
                        className="block text-sm font-semibold"
                      >
                        {field.label}
                      </label>

                      <input
                        id={field.name}
                        type={
                          field.type === 'number' ? 'number' : 'text'
                        }
                        min={field.min}
                        value={
                          (detailValues[field.name] as
                            | string
                            | number) ?? ''
                        }
                        onChange={(event) =>
                          setDetailValue(
                            field.name,
                            field.type === 'number'
                              ? event.target.value === ''
                                ? ''
                                : Number(event.target.value)
                              : event.target.value,
                          )
                        }
                        required={field.required}
                        className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                      />
                    </div>
                  )
                })}

                {requiresFileUpload && (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-5">
                    <label
                      htmlFor="service-file"
                      className="block text-sm font-semibold"
                    >
                      {service.flow_type === 'tshirt'
                        ? 'Artwork'
                        : 'Document'}
                    </label>

                    <p className="mt-1 text-sm text-gray-500">
                      Upload a PDF, JPEG, or PNG file. Maximum size: 10 MB.
                    </p>

                    <input
                      id="service-file"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      onChange={handleFileChange}
                      required
                      className="mt-3 block w-full rounded-lg border bg-white px-4 py-3 text-sm"
                    />

                    {selectedFile && (
                      <p className="mt-2 text-sm text-gray-600">
                        Selected: {selectedFile.name}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="requirements"
                className="block text-sm font-semibold"
              >
                Anything else we should know?
              </label>

              <textarea
                id="requirements"
                value={requirements}
                onChange={(event) =>
                  setRequirements(event.target.value)
                }
                required
                rows={4}
                className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                placeholder="Any additional notes for our staff..."
              />
            </div>

            <div>
              <label
                htmlFor="completion-time"
                className="block text-sm font-semibold"
              >
                Desired completion time{' '}
                <span className="font-normal text-gray-500">
                  (optional)
                </span>
              </label>

              <input
                id="completion-time"
                type="datetime-local"
                value={desiredCompletionTime}
                onChange={(event) =>
                  setDesiredCompletionTime(
                    event.target.value,
                  )
                }
                className="mt-2 w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
            >
              {submitting
                ? 'Submitting Request...'
                : 'Submit Request'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

export default ServiceRequestPage
