import { useEffect, useState } from 'react'
import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getService } from '../api/services'
import type { Service } from '../api/types'

function formatPrice(price: number | null) {
  if (price === null) {
    return 'Price on request'
  }

  return `₹${(price / 100).toFixed(2)}`
}

function ServiceDetailsPage() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const [service, setService] = useState<Service | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadService() {
      if (!slug) {
        setError('Service not found')
        setLoading(false)
        return
      }

      try {
        setError('')

        const data = await getService(slug)

        setService(data)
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
  }, [slug])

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

  if (error || !service) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-2xl px-6 py-16">
          <div className="rounded-xl border bg-white p-10 text-center shadow-sm">
            <h1 className="text-2xl font-bold">
              Service not found
            </h1>

            <p className="mt-2 text-gray-500">
              {error || 'This service is not available.'}
            </p>

            <button
              type="button"
              onClick={() => navigate('/services')}
              className="mt-6 rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white"
            >
              Back to Services
            </button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-4xl px-6 py-12">
        <Link
          to="/services"
          className="font-medium text-blue-600 hover:text-blue-700"
        >
          ← Back to Services
        </Link>

        <div className="mt-8 rounded-xl border bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold">
                {service.name}
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                {service.flow_type}
              </p>
            </div>

            <p className="text-lg font-bold">
              From {formatPrice(service.starting_price)}
            </p>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-bold">
              About this service
            </h2>

            <p className="mt-3 whitespace-pre-line text-gray-600">
              {service.description ||
                'Contact us for more information.'}
            </p>
          </div>

          {service.instructions && (
            <div className="mt-8 rounded-lg bg-gray-50 p-6">
              <h2 className="text-xl font-bold">
                What you need to provide
              </h2>

              <p className="mt-3 whitespace-pre-line text-gray-600">
                {service.instructions}
              </p>
            </div>
          )}

          <div className="mt-8">
            <Link
              to={
                service.flow_type === 'enquiry'
                  ? '/enquiries'
                  : `/services/${service.slug}/request`
              }
              className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              {service.flow_type === 'enquiry'
                ? 'Submit Enquiry'
                : 'Request This Service'}
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

export default ServiceDetailsPage