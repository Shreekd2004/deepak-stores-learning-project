import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { createEnquiry } from '../api/enquiries'
import { useAuth } from '../context/AuthContext'
import type { EnquiryServiceType } from '../api/types'

const SERVICE_OPTIONS: {
  value: EnquiryServiceType
  label: string
  disclaimer: string | null
}[] = [
  {
    value: 'mobile_recharge',
    label: 'Mobile Recharge',
    disclaimer: null,
  },
  {
    value: 'bank_account_assistance',
    label: 'Bank Account Opening Assistance',
    disclaimer:
      'Deepak Stores only provides assistance. We do not open bank accounts ourselves. ' +
      'Applications are completed through the relevant authorised bank or in person at a branch. ' +
      'Please do not share account numbers, PINs, passwords, or OTPs in this form.',
  },
  {
    value: 'life_insurance_assistance',
    label: 'Life Insurance Policy Assistance',
    disclaimer:
      'Deepak Stores only provides assistance. We do not issue insurance policies ourselves. ' +
      'Applications are completed through the relevant authorised insurer or in person. ' +
      'Please do not share policy numbers, banking details, or identity documents in this form.',
  },
]

function EnquiryPage() {
  const { user, token } = useAuth()
  const [searchParams] = useSearchParams()

  const initialType = useMemo(() => {
    const param = searchParams.get('type') as EnquiryServiceType | null

    if (
      param &&
      SERVICE_OPTIONS.some((option) => option.value === param)
    ) {
      return param
    }

    return 'mobile_recharge'
  }, [searchParams])

  const [serviceType, setServiceType] =
    useState<EnquiryServiceType>(initialType)
  const [name, setName] = useState(user?.full_name ?? '')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [preferredContactTime, setPreferredContactTime] = useState('')
  const [consent, setConsent] = useState(false)
  const [website, setWebsite] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const activeOption = SERVICE_OPTIONS.find(
    (option) => option.value === serviceType,
  )

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setError('')

    if (!consent) {
      setError(
        'Please give consent so that our staff can contact you.',
      )
      return
    }

    try {
      setSubmitting(true)

      await createEnquiry(
        {
          service_type: serviceType,
          website: website || undefined,
          name: name.trim(),
          phone: phone.trim(),
          message: message.trim(),
          preferred_contact_time: preferredContactTime.trim(),
          consent,
        },
        token ?? undefined,
      )

      setSubmitted(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit enquiry',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-xl border bg-white p-10 text-center shadow-sm">
            <h1 className="text-2xl font-bold">
              Enquiry submitted
            </h1>

            <p className="mt-2 text-gray-500">
              Thank you, {name}. Our staff will contact you at{' '}
              {phone}
              {preferredContactTime
                ? ` (${preferredContactTime})`
                : ''}
              .
            </p>

            <Link
              to="/"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Back to Home
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-3xl font-bold">Contact Our Staff</h1>

        <p className="mt-2 text-gray-500">
          Send an enquiry for mobile recharge, bank account
          assistance, or life insurance assistance. Our staff will
          call you back.
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-xl border bg-white p-8 shadow-sm"
        >
          <div>
            <label
              htmlFor="service-type"
              className="block text-sm font-medium"
            >
              Service
            </label>

            <select
              id="service-type"
              value={serviceType}
              onChange={(event) =>
                setServiceType(
                  event.target.value as EnquiryServiceType,
                )
              }
              className="mt-1 w-full rounded-lg border px-4 py-3"
            >
              {SERVICE_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {activeOption?.disclaimer && (
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-900">
              {activeOption.disclaimer}
            </div>
          )}

          <div>
            <label
              htmlFor="enquiry-name"
              className="block text-sm font-medium"
            >
              Your Name
            </label>

            <input
              id="enquiry-name"
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-lg border px-4 py-3"
            />
          </div>

          <div>
            <label
              htmlFor="enquiry-phone"
              className="block text-sm font-medium"
            >
              Phone Number
            </label>

            <input
              id="enquiry-phone"
              type="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-1 w-full rounded-lg border px-4 py-3"
            />
          </div>

          <div>
            <label
              htmlFor="enquiry-time"
              className="block text-sm font-medium"
            >
              Preferred Contact Time
            </label>

            <input
              id="enquiry-time"
              type="text"
              required
              placeholder="e.g. Weekday evenings after 6 PM"
              value={preferredContactTime}
              onChange={(event) =>
                setPreferredContactTime(event.target.value)
              }
              className="mt-1 w-full rounded-lg border px-4 py-3"
            />
          </div>

          <div>
            <label
              htmlFor="enquiry-message"
              className="block text-sm font-medium"
            >
              Message
            </label>

            <textarea
              id="enquiry-message"
              required
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="mt-1 w-full rounded-lg border px-4 py-3"
            />
          </div>

          <input
            type="text"
            name="website"
            autoComplete="off"
            tabIndex={-1}
            aria-hidden="true"
            style={{ position: 'absolute', left: '-9999px' }}
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-1"
            />

            <span>
              I consent to Deepak Stores staff contacting me about
              this enquiry using the details above.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Enquiry'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default EnquiryPage
