import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'

import Navbar from '../components/Navbar'
import { getDashboardStats } from '../api/admin'
import { getCategories } from '../api/categories'
import {
  adjustProductStock,
  createProduct,
  deleteProduct,
  deleteProductImage,
  getProducts,
  updateProduct,
  uploadProductImage,
} from '../api/products'
import { useAuth } from '../context/AuthContext'
import type { Category, Product } from '../api/types'

interface FormState {
  category_id: string
  name: string
  slug: string
  description: string
  sku: string
  price: string
  stock_quantity: string
}

const EMPTY_FORM: FormState = {
  category_id: '',
  name: '',
  slug: '',
  description: '',
  sku: '',
  price: '',
  stock_quantity: '',
}

function AdminProductsPage() {
  const { token, loading: authLoading } = useAuth()

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [adjustingId, setAdjustingId] = useState<number | null>(
    null,
  )
  const [adjustQuantity, setAdjustQuantity] = useState('')
  const [adjustReason, setAdjustReason] = useState('')

  const [uploadingImageId, setUploadingImageId] = useState<number | null>(null)
  const [uploadError, setUploadError] = useState('')

  const [pendingImages, setPendingImages] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [lowStockThreshold, setLowStockThreshold] = useState(5)

  const loadLowStockThreshold = useCallback(async () => {
    if (!token) {
      return
    }

    try {
      const stats = await getDashboardStats(token)

      setLowStockThreshold(stats.low_stock_threshold)
    } catch {
      setLowStockThreshold(5)
    }
  }, [token])

  useEffect(() => {
    if (authLoading) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadLowStockThreshold()
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [authLoading, loadLowStockThreshold])

  const loadData = useCallback(async () => {
    try {
      const [productData, categoryData] = await Promise.all([
        getProducts({ page_size: 100, include_inactive: true }),
        getCategories({ include_inactive: true }),
      ])

      setProducts(productData.items)
      setCategories(categoryData)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load products',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadData()
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [authLoading, loadData])

  function startEdit(product: Product) {
    setEditingId(product.id)
    setForm({
      category_id: String(product.category_id),
      name: product.name,
      slug: product.slug,
      description: product.description ?? '',
      sku: product.sku,
      price: (product.price / 100).toFixed(2),
      stock_quantity: String(product.stock_quantity),
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setPendingImages([])
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!token) {
      return
    }

    const priceInPaise = Math.round(
      Number.parseFloat(form.price) * 100,
    )

    if (
      !Number.isFinite(priceInPaise) ||
      priceInPaise < 0
    ) {
      setError('Please enter a valid price in rupees.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload = {
        category_id: Number(form.category_id),
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || null,
        sku: form.sku.trim(),
        price: priceInPaise,
        stock_quantity: Number.parseInt(
          form.stock_quantity,
          10,
        ),
      }

      if (editingId === null) {
        // Create new product
        const newProduct = await createProduct(payload, token)

        // Upload pending images for the new product
        let uploadErrors = 0
        for (const file of pendingImages) {
          try {
            await uploadProductImage(newProduct.id, file, token)
          } catch (imgErr) {
            console.error('Failed to upload image:', imgErr)
            uploadErrors++
          }
        }

        if (uploadErrors > 0) {
          setError(`Product created but ${uploadErrors} image(s) failed to upload. You can add them in edit mode.`)
        } else if (pendingImages.length > 0) {
          setError('Product created successfully with images!')
        }

        setPendingImages([])
      } else {
        await updateProduct(editingId, payload, token)
      }

      resetForm()
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save product',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(product: Product) {
    if (!token) {
      return
    }

    try {
      setError('')

      await updateProduct(
        product.id,
        { is_active: !product.is_active },
        token,
      )

      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update product',
      )
    }
  }

  async function handleDelete(product: Product) {
    if (!token) {
      return
    }

    if (
      !window.confirm(
        `Delete product "${product.name}"? This cannot be undone.`,
      )
    ) {
      return
    }

    try {
      setError('')

      await deleteProduct(product.id, token)
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete product',
      )
    }
  }

  async function handleAdjustStock(event: FormEvent) {
    event.preventDefault()

    if (!token || adjustingId === null) {
      return
    }

    try {
      setSaving(true)
      setError('')

      await adjustProductStock(
        adjustingId,
        {
          quantity_change: Number.parseInt(adjustQuantity, 10),
          reason: adjustReason.trim(),
        },
        token,
      )

      setAdjustingId(null)
      setAdjustQuantity('')
      setAdjustReason('')
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to adjust stock',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    if (!token) {
      return
    }

    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Only JPEG, PNG, and WebP images are allowed')
      return
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be less than 5MB')
      return
    }

    if (editingId !== null) {
      // Editing existing product - upload immediately
      try {
        setUploadingImageId(editingId)
        setUploadError('')

        await uploadProductImage(editingId, file, token)
        await loadData()
      } catch (err) {
        setUploadError(
          err instanceof Error
            ? err.message
            : 'Unable to upload image',
        )
      } finally {
        setUploadingImageId(null)
        event.target.value = ''
      }
    } else {
      // Creating new product - store in pending images
      setPendingImages((prev) => [...prev, file])
      event.target.value = ''
    }
  }

  async function handleImageDelete(imageId: number) {
    if (!token || editingId === null) {
      return
    }

    if (!window.confirm('Delete this image?')) {
      return
    }

    try {
      setError('')
      await deleteProductImage(editingId, imageId, token)
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete image',
      )
    }
  }

  const productImages = editingId !== null
    ? products.find(p => p.id === editingId)?.images || []
    : []

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <main className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-gray-500">Loading products...</p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="text-3xl font-bold">Manage Products</h1>

        <p className="mt-2 text-gray-500">
          Create, edit, deactivate, and adjust stock for
          catalogue products.
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-4 rounded-xl border bg-white p-6 shadow-sm"
        >
          <h2 className="text-xl font-semibold">
            {editingId === null ? 'Add Product' : 'Edit Product'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="product-name"
                className="block text-sm font-medium"
              >
                Name
              </label>
              <input
                id="product-name"
                type="text"
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="product-slug"
                className="block text-sm font-medium"
              >
                Slug
              </label>
              <input
                id="product-slug"
                type="text"
                required
                value={form.slug}
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="product-sku"
                className="block text-sm font-medium"
              >
                SKU
              </label>
              <input
                id="product-sku"
                type="text"
                required
                value={form.sku}
                onChange={(event) =>
                  setForm({ ...form, sku: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="block text-sm font-medium"
              >
                Category
              </label>
              <select
                id="product-category"
                required
                value={form.category_id}
                onChange={(event) =>
                  setForm({
                    ...form,
                    category_id: event.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-price"
                className="block text-sm font-medium"
              >
                Price (₹)
              </label>
              <input
                id="product-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(event) =>
                  setForm({ ...form, price: event.target.value })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>

            <div>
              <label
                htmlFor="product-stock"
                className="block text-sm font-medium"
              >
                Stock Quantity
              </label>
              <input
                id="product-stock"
                type="number"
                min="0"
                required
                value={form.stock_quantity}
                onChange={(event) =>
                  setForm({
                    ...form,
                    stock_quantity: event.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border px-4 py-2"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="product-description"
              className="block text-sm font-medium"
            >
              Description
            </label>
            <textarea
              id="product-description"
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm({
                  ...form,
                  description: event.target.value,
                })
              }
              className="mt-1 w-full rounded-lg border px-4 py-2"
            />
          </div>

          {editingId !== null && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Product Images</h3>

              {uploadError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                  {uploadError}
                </div>
              )}

              <div className="space-y-4">
                <h3 className="text-lg font-medium">Product Images</h3>

                <div className="flex flex-wrap gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={handleImageUpload}
                      disabled={uploadingImageId !== null}
                      className="sr-only"
                      ref={fileInputRef}
                    />
                    <span className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50">
                      {uploadingImageId !== null ? 'Uploading...' : 'Upload Image'}
                    </span>
                  </label>
                  {pendingImages.length > 0 && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-sm font-medium">
                      {pendingImages.length} image{pendingImages.length > 1 ? 's' : ''} ready for upload
                    </span>
                  )}
                  <span className="text-sm text-gray-500 self-center">
                    JPEG, PNG, WebP · Max 5MB · Camera supported on mobile
                  </span>
                </div>

                {(editingId !== null && productImages.length > 0) || (editingId === null && pendingImages.length > 0) ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {editingId !== null
                      ? productImages.map((image) => (
                          <div
                            key={image.id}
                            className="relative rounded-lg border bg-white p-2 shadow-sm"
                          >
                            <img
                              src={`/api/v1/products/${editingId}/images/${image.id}/public`}
                              alt={image.original_filename}
                              className="w-full h-32 object-cover rounded"
                            />
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-xs text-gray-500 truncate">
                                {image.original_filename}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleImageDelete(image.id)}
                                className="text-red-600 hover:text-red-800 text-sm font-medium"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))
                      : pendingImages.map((file, index) => (
                          <div
                            key={`pending-${index}`}
                            className="relative rounded-lg border bg-white p-2 shadow-sm"
                          >
                            <img
                              src={URL.createObjectURL(file)}
                              alt={`Pending image ${index + 1}`}
                              className="w-full h-32 object-cover rounded"
                            />
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-xs text-gray-500 truncate">
                                {file.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => setPendingImages((prev) => prev.filter((_, i) => i !== index))}
                                className="text-red-600 hover:text-red-800 text-sm font-medium"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No images added yet.</p>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingId === null
                  ? 'Create Product'
                  : 'Save Changes'}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-6 py-2 font-semibold hover:bg-gray-100"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {adjustingId !== null && (
          <form
            onSubmit={handleAdjustStock}
            className="mt-6 space-y-4 rounded-xl border border-blue-200 bg-blue-50 p-6"
          >
            <h2 className="text-xl font-semibold">
              Adjust Stock — Product #{adjustingId}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="adjust-quantity"
                  className="block text-sm font-medium"
                >
                  Quantity Change (e.g. 10 or -3)
                </label>
                <input
                  id="adjust-quantity"
                  type="number"
                  required
                  value={adjustQuantity}
                  onChange={(event) =>
                    setAdjustQuantity(event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                />
              </div>

              <div>
                <label
                  htmlFor="adjust-reason"
                  className="block text-sm font-medium"
                >
                  Reason
                </label>
                <input
                  id="adjust-reason"
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(event) =>
                    setAdjustReason(event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border px-4 py-2"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Apply Adjustment'}
              </button>

              <button
                type="button"
                onClick={() => setAdjustingId(null)}
                className="rounded-lg border bg-white px-6 py-2 font-semibold hover:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="mt-10 overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Product
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Price
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Stock
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Status
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="px-6 py-4">
                      <div className="font-semibold">
                        {product.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        SKU: {product.sku}
                      </div>
                    </td>

                    <td className="px-6 py-4 font-medium">
                      ₹{(product.price / 100).toFixed(2)}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={
                          product.stock_quantity <= lowStockThreshold
                            ? 'font-semibold text-red-600'
                            : ''
                        }
                      >
                        {product.stock_quantity}
                      </span>
                      {product.stock_quantity <= lowStockThreshold && (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                          Low stock
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-sm ${
                          product.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {product.is_active
                          ? 'Active'
                          : 'Inactive'}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-3 text-sm font-medium">
                        <button
                          type="button"
                          onClick={() => startEdit(product)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setAdjustingId(product.id)
                            setAdjustQuantity('')
                            setAdjustReason('')
                          }}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Adjust Stock
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleActive(product)
                          }
                          className="text-gray-600 hover:text-gray-800"
                        >
                          {product.is_active
                            ? 'Deactivate'
                            : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}

export default AdminProductsPage
