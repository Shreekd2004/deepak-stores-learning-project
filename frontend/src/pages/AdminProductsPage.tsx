import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { toast } from 'sonner'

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
import type { Category, Product } from '../api/types'
import { AdminNavigation } from '../components/AdminNav'
import {
  EmptyState,
  PageTitle,
  StatusPill,
  Surface,
} from '../components/store-ui'
import { formatRupees, paiseFromRupees } from '../lib/format'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'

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
  stock_quantity: '0',
}

const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024

function AdminProductsPage() {
  const { token, loading: authLoading } = useAuth()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  const [stockProductId, setStockProductId] = useState('')
  const [stockDelta, setStockDelta] = useState('')
  const [stockReason, setStockReason] = useState('')
  const [adjusting, setAdjusting] = useState(false)

  const loadData = useCallback(async () => {
    try {
      setError('')
      const [productData, categoryData] = await Promise.all([
        getProducts({ page_size: 100, include_inactive: true }),
        getCategories({ include_inactive: true }),
      ])
      setProducts(productData.items)
      setCategories(categoryData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    const timeoutId = window.setTimeout(() => {
      void loadData()
    }, 0)
    return () => window.clearTimeout(timeoutId)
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
    setImageFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setImageFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function handleImageSelect(file: File | null) {
    if (!file) {
      setImageFile(null)
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG, or WebP image.')
      setImageFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    if (file.size < 1 || file.size > PRODUCT_IMAGE_MAX_BYTES) {
      setError('Images must be smaller than 5 MB.')
      setImageFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    setError('')
    setImageFile(file)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return

    const priceInPaise = paiseFromRupees(form.price)
    if (priceInPaise === null) {
      setError('Enter a valid product price.')
      return
    }

    const quantity = Number(form.stock_quantity)
    if (!Number.isInteger(quantity) || quantity < 0) {
      setError('Stock must be a whole number of zero or more.')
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
        stock_quantity: quantity,
      }

      let savedProduct: Product
      if (editingId === null) {
        savedProduct = await createProduct(payload, token)
      } else {
        savedProduct = await updateProduct(editingId, payload, token)
      }

      if (imageFile) {
        await uploadProductImage(savedProduct.id, imageFile, token)
      }

      toast.success(
        editingId === null ? 'Product created' : 'Product changes saved',
      )
      resetForm()
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(product: Product) {
    if (!token) return
    try {
      setError('')
      await updateProduct(
        product.id,
        { is_active: !product.is_active },
        token,
      )
      await loadData()
      toast.success(
        product.is_active ? 'Product deactivated' : 'Product activated',
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update product',
      )
    }
  }

  async function handleDelete(product: Product) {
    if (!token) return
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
      toast.success('Product deleted')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete product',
      )
    }
  }

  async function handleRemoveImage(productId: number, imageId: number) {
    if (!token) return
    try {
      setError('')
      await deleteProductImage(productId, imageId, token)
      await loadData()
      toast.success('Product image removed')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to remove the image.',
      )
    }
  }

  async function handleAdjustStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return

    const quantityChange = Number(stockDelta)
    if (
      !stockProductId ||
      !Number.isInteger(quantityChange) ||
      quantityChange === 0 ||
      !stockReason.trim()
    ) {
      setError(
        'Choose a product, enter a non-zero whole number, and add a reason.',
      )
      return
    }

    try {
      setAdjusting(true)
      setError('')
      await adjustProductStock(
        Number(stockProductId),
        {
          quantity_change: quantityChange,
          reason: stockReason.trim(),
        },
        token,
      )
      setStockDelta('')
      setStockReason('')
      await loadData()
      toast.success('Inventory adjusted')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to adjust stock')
    } finally {
      setAdjusting(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="shop-page">
        <div className="shop-loading">Loading products…</div>
      </div>
    )
  }

  const lowStockCount = products.filter(
    (product) => product.stock_quantity <= 5 && product.is_active,
  ).length

  return (
    <div className="shop-page">
      <PageTitle
        eyebrow="Admin"
        title="Manage products"
        description="Create items, upload product images, update catalogue details, and record stock changes with a reason."
      />

      <AdminNavigation />

      {error ? (
        <div className="shop-form-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      <Surface>
        <h2>{editingId === null ? 'Add product' : 'Edit product'}</h2>
        <form className="shop-form-stack shop-section" onSubmit={handleSubmit}>
          <div className="shop-form-grid">
            <div className="shop-field">
              <label htmlFor="product-name">Name</label>
              <input
                id="product-name"
                className="shop-input"
                required
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </div>

            <div className="shop-field">
              <label htmlFor="product-slug">Slug</label>
              <input
                id="product-slug"
                className="shop-input"
                required
                value={form.slug}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    slug: event.target.value,
                  }))
                }
              />
            </div>

            <div className="shop-field">
              <label htmlFor="product-sku">SKU</label>
              <input
                id="product-sku"
                className="shop-input"
                required
                value={form.sku}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    sku: event.target.value,
                  }))
                }
              />
            </div>

            <div className="shop-field">
              <label htmlFor="product-category">Category</label>
              <select
                id="product-category"
                className="shop-select"
                required
                value={form.category_id}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    category_id: event.target.value,
                  }))
                }
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="shop-field">
              <label htmlFor="product-price">Price (₹)</label>
              <input
                id="product-price"
                className="shop-input"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    price: event.target.value,
                  }))
                }
              />
            </div>

            <div className="shop-field">
              <label htmlFor="product-stock">Starting stock</label>
              <input
                id="product-stock"
                className="shop-input"
                type="number"
                min="0"
                step="1"
                required
                value={form.stock_quantity}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    stock_quantity: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="shop-field">
            <label htmlFor="product-description">Description</label>
            <textarea
              id="product-description"
              className="shop-textarea"
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </div>

          <div className="shop-field">
            <label htmlFor="product-image">Product image</label>
            <input
              ref={fileInputRef}
              id="product-image"
              className="shop-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                handleImageSelect(event.target.files?.[0] ?? null)
              }
            />
            <span className="shop-field-hint">
              JPEG, PNG, or WebP up to 5 MB.
            </span>
          </div>

          <div className="shop-form-actions">
            <Button type="submit" disabled={saving}>
              {saving
                ? 'Saving…'
                : editingId === null
                  ? 'Create product'
                  : 'Save changes'}
            </Button>
            {editingId !== null ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </Surface>

      <Surface className="shop-section">
        <h2>Adjust inventory</h2>
        <form
          className="shop-form-grid shop-section"
          onSubmit={handleAdjustStock}
        >
          <div className="shop-field">
            <label htmlFor="stock-product">Product</label>
            <select
              id="stock-product"
              className="shop-select"
              required
              value={stockProductId}
              onChange={(event) => setStockProductId(event.target.value)}
            >
              <option value="">Select product</option>
              {products
                .filter((product) => product.is_active)
                .map((product) => (
                  <option key={product.id} value={String(product.id)}>
                    {product.name} · {product.stock_quantity} available
                  </option>
                ))}
            </select>
          </div>

          <div className="shop-field">
            <label htmlFor="stock-change">Quantity change</label>
            <input
              id="stock-change"
              className="shop-input"
              type="number"
              step="1"
              value={stockDelta}
              onChange={(event) => setStockDelta(event.target.value)}
              placeholder="Example: 10 or -2"
              required
            />
          </div>

          <div className="shop-field">
            <label htmlFor="stock-reason">Reason</label>
            <input
              id="stock-reason"
              className="shop-input"
              value={stockReason}
              onChange={(event) => setStockReason(event.target.value)}
              required
            />
          </div>

          <div className="flex items-end">
            <Button type="submit" disabled={adjusting}>
              {adjusting ? 'Recording…' : 'Record adjustment'}
            </Button>
          </div>
        </form>
      </Surface>

      <section className="shop-section">
        <div className="shop-section-title">
          <h2>Catalogue</h2>
          <span className="shop-tiny-note">
            Low stock: {lowStockCount} items
          </span>
        </div>

        {products.length === 0 ? (
          <EmptyState
            title="No products yet"
            description="Add the first product above."
          />
        ) : (
          <div className="shop-table-wrap">
            <table className="shop-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Images</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.name}</strong>
                      <div className="shop-tiny-note">
                        {product.sku} · {product.slug}
                      </div>
                    </td>
                    <td>
                      {categories.find((c) => c.id === product.category_id)
                        ?.name ?? '—'}
                    </td>
                    <td>{formatRupees(product.price)}</td>
                    <td>
                      <StatusPill
                        tone={product.stock_quantity <= 5 ? 'warning' : 'good'}
                      >
                        {product.stock_quantity}
                      </StatusPill>
                    </td>
                    <td>
                      <StatusPill tone={product.is_active ? 'good' : 'neutral'}>
                        {product.is_active ? 'Active' : 'Inactive'}
                      </StatusPill>
                    </td>
                    <td>
                      {product.images?.length ? (
                        <div className="space-y-1">
                          {product.images.map((image) => (
                            <div
                              key={image.id}
                              className="shop-inline-actions"
                            >
                              <span className="text-xs">
                                {image.original_filename}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  void handleRemoveImage(product.id, image.id)
                                }
                              >
                                Remove
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <div className="shop-actions-cell">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEdit(product)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleToggleActive(product)}
                        >
                          {product.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleDelete(product)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminProductsPage
