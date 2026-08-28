import { Link, useLocation, useParams } from 'react-router-dom'

import Navbar from '../components/Navbar'

interface LocationState {
  serviceName?: string
}

function ServiceRequestSuccessPage() {
  const { requestId } = useParams()
  const location = useLocation()

  const state = location.state as LocationState | null

  const serviceName = state?.serviceName ?? 'your requested service'

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-2xl px-6 py-16">
        <div className="rounded-xl border bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl">
            ✓
          </div>

          <h1 className="mt-6 text-3xl font-bold">
            Request Submitted
          </h1>

          <p className="mt-3 text-gray-600">
            Your request for{' '}
            <span className="font-semibold">
              {serviceName}
            </span>{' '}
            has been submitted successfully.
          </p>

          <div className="mt-6 rounded-lg bg-gray-50 p-5">
            <p className="text-sm text-gray-500">
              Request ID
            </p>

            <p className="mt-1 text-2xl font-bold">
              #{requestId}
            </p>
          </div>

          <p className="mt-6 text-sm text-gray-500">
            Our staff will review your request and contact you
            with the next steps, pricing, or any additional
            information required.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/services"
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Browse Services
            </Link>

            <Link
              to="/"
              className="rounded-lg border px-6 py-3 font-semibold hover:bg-gray-50"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

export default ServiceRequestSuccessPage