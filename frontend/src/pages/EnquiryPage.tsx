import { Check, ShieldAlert } from 'lucide-react'
import {
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { createEnquiry } from '../api/enquiries'
import type { EnquiryServiceType } from '../api/types'
import { PageTitle, Surface } from '../components/store-ui'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

const enquiryKinds: readonly {
  value: EnquiryServiceType
  label: string
  disclaimer: string
}[] = [
  {
    value: 'mobile_recharge',
    label: 'Mobile Recharge',
    disclaimer:
      'Please do not share passwords, OTPs, or recharge credentials.',
  },
  {
    value: 'bank_account_assistance',
    label: 'Bank Account Opening Assistance',
    disclaimer:
      'Deepak Stores only provides assistance. Applications are completed through the authorised bank or in person. Do not share account numbers, PINs, passwords, or OTPs.',
  },
  {
    value: 'life_insurance_assistance',
    label: 'Life Insurance Policy Assistance',
    disclaimer:
      'Deepak Stores only provides assistance. Applications are completed through the authorised insurer or in person. Do not share policy numbers, banking details, or identity documents.',
  },
]

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <label className="shop-field">
      <span>
        {label}
        {required ? ' *' : ''}
      </span>
      {children}
    </label>
  )
}

function EnquiryPage() {
  const { user, token } = useAuth()
  const [searchParams] = useSearchParams()

  const initialType = searchParams.get('service') as EnquiryServiceType | null
  const validInitialType = enquiryKinds.some(
    (option) => option.value === initialType,
  )
    ? (initialType as EnquiryServiceType)
    : 'mobile_recharge'

  const [kind, setKind] = useState<EnquiryServiceType>(validInitialType)
  const [nameInput, setNameInput] = useState<string | null>(null)
  const name = nameInput ?? user?.full_name ?? ''
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [preferredTime, setPreferredTime] = useState('')
  const [consent, setConsent] = useState(false)
  const [website, setWebsite] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const currentKind = enquiryKinds.find((option) => option.value === kind)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!consent) {
      setError('Please agree to be contacted about this enquiry.')
      return
    }

    setSaving(true)
    try {
      await createEnquiry(
        {
          service_type: kind,
          ...(website ? { website } : {}),
          name: name.trim(),
          phone: phone.trim(),
          message: message.trim(),
          preferred_contact_time: preferredTime.trim(),
          consent,
        },
        token ?? undefined,
      )
      setSubmitted(true)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to send your enquiry.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (submitted) {
    return (
      <div className="shop-page shop-page-narrow">
        <Surface>
          <div className="shop-confirmation-mark">
            <Check aria-hidden="true" />
          </div>
          <h1 className="shop-section">Enquiry submitted</h1>
          <p className="mt-2 text-muted-foreground">
            Thank you, {name}. Shop staff will contact you at {phone}
            {preferredTime ? ` during ${preferredTime}` : ''}.
          </p>
          <Button asChild className="shop-section">
            <Link to="/">Back to the shop</Link>
          </Button>
        </Surface>
      </div>
    )
  }

  return (
    <div className="shop-page shop-page-narrow">
      <PageTitle
        eyebrow="Contact the shop"
        title="Send an enquiry"
        description="Leave a callback number and a short message. Staff will follow up during your preferred time."
      />

      <Surface>
        <form className="shop-form-stack" onSubmit={handleSubmit}>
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

          <Field label="Service" required>
            <select
              className="shop-select"
              value={kind}
              onChange={(event) =>
                setKind(event.target.value as EnquiryServiceType)
              }
            >
              {enquiryKinds.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          {currentKind ? (
            <div className="shop-disclaimer">
              <ShieldAlert size={18} className="shrink-0" aria-hidden="true" />
              <span>{currentKind.disclaimer}</span>
            </div>
          ) : null}

          <div className="shop-form-grid">
            <Field label="Name" required>
              <input
                className="shop-input"
                autoComplete="name"
                value={name}
                maxLength={150}
                onChange={(event) => setNameInput(event.target.value)}
                required
              />
            </Field>
            <Field label="Phone number" required>
              <input
                className="shop-input"
                type="tel"
                autoComplete="tel"
                value={phone}
                maxLength={30}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="Preferred contact time" required>
            <input
              className="shop-input"
              value={preferredTime}
              onChange={(event) => setPreferredTime(event.target.value)}
              placeholder="For example, weekday evenings"
              maxLength={100}
              required
            />
          </Field>

          <Field label="Message" required>
            <textarea
              className="shop-textarea"
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              required
            />
          </Field>

          <label className="shop-inline-meta">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>
              I agree that Deepak Stores staff may contact me about this
              enquiry.
            </span>
          </label>

          {error ? (
            <div className="shop-form-error" role="alert">
              {error}
            </div>
          ) : null}

          <Button type="submit" disabled={saving}>
            {saving ? 'Sending…' : 'Submit Enquiry'}
          </Button>
        </form>
      </Surface>
    </div>
  )
}

export default EnquiryPage
