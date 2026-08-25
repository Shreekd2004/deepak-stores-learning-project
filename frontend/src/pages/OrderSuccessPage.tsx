import { Link, useParams } from 'react-router-dom'

import Navbar from '../components/Navbar'


function OrderSuccessPage() {
  const { orderId } = useParams()

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
        <Navbar />

      <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-6">
        <div className="w-full max-w-lg rounded-2xl border bg-white p-10 text-center shadow-sm">
          <div className="text-6xl">🎉</div>

          <h1 className="mt-6 text-3xl font-bold">
            Order Placed!
          </h1>

          <p className="mt-3 text-gray-500">
            Thank you for shopping with Deepak Stores.
          </p>

          {orderId && (
            <div className="mt-6 rounded-lg bg-gray-50 p-4">
              <p className="text-sm text-gray-500">
                Order ID
              </p>

              <p className="mt-1 text-xl font-bold">
                #{orderId}
              </p>
            </div>
          )}

          <Link
            to="/"
            className="mt-8 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Continue Shopping
          </Link>
        </div>
      </main>
    </div>
  )
}

export default OrderSuccessPage