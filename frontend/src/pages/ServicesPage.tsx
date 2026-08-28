import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Navbar from '../components/Navbar'
import { getServices } from '../api/services'
import type { Service } from '../api/types'

function formatPrice(price: number | null) {
  if (price === null) {
    return 'Price on request'
  }

  return `₹${(price / 100).toFixed(2)}`
}

function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadServices() {
      try {
        setError('')

        const data = await getServices()

        setServices(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load services',
        )
      } finally {
        setLoading(false)
      }
    }

    loadServices()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-12">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold">
            Our Services
          </h1>

          <p className="mt-3 text-gray-600">
            Get printing, binding, photocopying, and
            customisation services from Deepak Stores.
          </p>
        </div>

        {loading && (
          <div className="mt-10 rounded-xl border bg-white p-8">
            <p className="text-gray-500">
              Loading services...
            </p>
          </div>
        )}

        {error && (
          <div className="mt-10 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && services.length === 0 && (
          <div className="mt-10 rounded-xl border bg-white p-8 text-center">
            <h2 className="text-xl font-semibold">
              No services available
            </h2>

            <p className="mt-2 text-gray-500">
              Please check back later.
            </p>
          </div>
        )}

        {!loading && !error && services.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <article
                key={service.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <h2 className="text-xl font-bold">
                    {service.name}
                  </h2>

                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    {service.flow_type}
                  </span>
                </div>

                <p className="mt-4 text-gray-600">
                  {service.description ||
                    'Service details available on request.'}
                </p>

                <p className="mt-5 font-semibold">
                  From {formatPrice(service.starting_price)}
                </p>

                <Link
                  to={`/services/${service.slug}`}
                  className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  View Service
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default ServicesPage