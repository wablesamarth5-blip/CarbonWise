import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LeafIcon, PlusIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { createProduct } from '../services/api.js';
import { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS } from '../utils/formatters.js';

const INITIAL_FORM = {
  title: '',
  category: 'Arduino',
  customCategory: '',
  brand: '',
  condition: 'Good',
  price: '',
  originalPrice: '',
  quantity: '1',
  imageUrl: '',
  location: '',
  description: '',
};

export default function AddProduct() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errors = {};
    const resolvedCategory =
      form.category === 'Other' && form.customCategory.trim()
        ? form.customCategory.trim()
        : form.category.trim();

    if (!form.title.trim() || form.title.trim().length < 2) {
      errors.title = 'Title is required (at least 2 characters).';
    }

    if (!resolvedCategory || resolvedCategory.length < 2) {
      errors.category = 'Category is required.';
    }

    const priceNum = Number(form.price);
    if (form.price === '' || !Number.isFinite(priceNum) || priceNum <= 0) {
      errors.price = 'Price must be a positive number greater than 0.';
    }

    if (form.originalPrice !== '') {
      const origNum = Number(form.originalPrice);
      if (!Number.isFinite(origNum) || origNum <= 0) {
        errors.originalPrice = 'Original price must be a positive number greater than 0.';
      }
    }

    const qtyNum = Number(form.quantity);
    if (!Number.isInteger(qtyNum) || qtyNum < 1) {
      errors.quantity = 'Quantity must be a whole number of at least 1.';
    }

    if (form.imageUrl.trim() && !/^https?:\/\/.+/i.test(form.imageUrl.trim())) {
      errors.imageUrl = 'Image URL must start with http:// or https://.';
    }

    return { errors, resolvedCategory };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const { errors, resolvedCategory } = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: resolvedCategory,
        brand: form.brand.trim(),
        condition: form.condition,
        price: Number(form.price),
        ...(form.originalPrice !== '' && { originalPrice: Number(form.originalPrice) }),
        quantity: Number(form.quantity),
        imageUrl: form.imageUrl.trim(),
        location: form.location.trim(),
      };

      const response = await createProduct(payload);
      navigate('/marketplace', {
        state: {
          notice: `"${response.data?.title || payload.title}" was listed on the marketplace.`,
        },
      });
    } catch (err) {
      setSubmitError(err.message || 'Failed to create product listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (name) =>
    `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
      fieldErrors[name]
        ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
        : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-200'
    }`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            List a Component
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pass along spare microcontrollers, sensors, or lab kits to fellow students.
          </p>
        </div>

        {user && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
            <LeafIcon className="h-4 w-4 text-emerald-600" />
            <span>
              Listing as: {user.name} ({user.collegeName})
            </span>
          </div>
        )}
      </div>

      {submitError && (
        <StatusBanner
          variant="error"
          title="Could not create listing"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6 rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Title */}
          <div className="sm:col-span-2">
            <label htmlFor="title" className="block text-sm font-semibold text-slate-800">
              Product Title <span className="text-red-600">*</span>
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Arduino Uno R3 with USB Cable"
              className={inputClass('title')}
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.title}</p>
            )}
          </div>

          {/* Category */}
          <div>
            <label htmlFor="category" className="block text-sm font-semibold text-slate-800">
              Category <span className="text-red-600">*</span>
            </label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className={inputClass('category')}
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.category}</p>
            )}
          </div>

          {/* Optional custom category when Other is chosen */}
          {form.category === 'Other' ? (
            <div>
              <label
                htmlFor="customCategory"
                className="block text-sm font-semibold text-slate-800"
              >
                Specify Category
              </label>
              <input
                id="customCategory"
                name="customCategory"
                type="text"
                value={form.customCategory}
                onChange={handleChange}
                placeholder="e.g., Oscilloscope Probes"
                className={inputClass('customCategory')}
              />
            </div>
          ) : (
            <div>
              <label htmlFor="brand" className="block text-sm font-semibold text-slate-800">
                Brand / Manufacturer
              </label>
              <input
                id="brand"
                name="brand"
                type="text"
                value={form.brand}
                onChange={handleChange}
                placeholder="e.g., Arduino, Espressif, Bosch"
                className={inputClass('brand')}
              />
            </div>
          )}

          {form.category === 'Other' && (
            <div className="sm:col-span-2">
              <label htmlFor="brand" className="block text-sm font-semibold text-slate-800">
                Brand / Manufacturer
              </label>
              <input
                id="brand"
                name="brand"
                type="text"
                value={form.brand}
                onChange={handleChange}
                placeholder="e.g., Arduino, Espressif, Bosch"
                className={inputClass('brand')}
              />
            </div>
          )}

          {/* Price */}
          <div>
            <label htmlFor="price" className="block text-sm font-semibold text-slate-800">
              Selling Price (₹) <span className="text-red-600">*</span>
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min="1"
              step="any"
              required
              value={form.price}
              onChange={handleChange}
              placeholder="e.g., 350"
              className={inputClass('price')}
            />
            {fieldErrors.price && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.price}</p>
            )}
          </div>

          {/* Original Price */}
          <div>
            <label htmlFor="originalPrice" className="block text-sm font-semibold text-slate-800">
              Original Retail Price (₹)
            </label>
            <input
              id="originalPrice"
              name="originalPrice"
              type="number"
              min="1"
              step="any"
              value={form.originalPrice}
              onChange={handleChange}
              placeholder="e.g., 750"
              className={inputClass('originalPrice')}
            />
            {fieldErrors.originalPrice && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.originalPrice}</p>
            )}
          </div>

          {/* Condition */}
          <div>
            <label htmlFor="condition" className="block text-sm font-semibold text-slate-800">
              Condition
            </label>
            <select
              id="condition"
              name="condition"
              value={form.condition}
              onChange={handleChange}
              className={inputClass('condition')}
            >
              {PRODUCT_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div>
            <label htmlFor="quantity" className="block text-sm font-semibold text-slate-800">
              Quantity
            </label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min="1"
              step="1"
              value={form.quantity}
              onChange={handleChange}
              className={inputClass('quantity')}
            />
            {fieldErrors.quantity && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.quantity}</p>
            )}
          </div>

          {/* Image URL */}
          <div>
            <label htmlFor="imageUrl" className="block text-sm font-semibold text-slate-800">
              Image URL
            </label>
            <input
              id="imageUrl"
              name="imageUrl"
              type="url"
              value={form.imageUrl}
              onChange={handleChange}
              placeholder="https://example.com/component.jpg"
              className={inputClass('imageUrl')}
            />
            {fieldErrors.imageUrl && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.imageUrl}</p>
            )}
          </div>

          {/* Location */}
          <div>
            <label htmlFor="location" className="block text-sm font-semibold text-slate-800">
              Campus Pickup Area
            </label>
            <input
              id="location"
              name="location"
              type="text"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g., ECE Lab / Main Library"
              className={inputClass('location')}
            />
          </div>

          {/* Description */}
          <div className="sm:col-span-2">
            <label htmlFor="description" className="block text-sm font-semibold text-slate-800">
              Description &amp; Notes
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              placeholder="Describe usage history, included pins/cables, and tested functionality..."
              className={inputClass('description')}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-emerald-100 pt-5">
          <Link
            to="/marketplace"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <PlusIcon className="h-4 w-4" />
            <span>{submitting ? 'Publishing...' : 'Publish Listing'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
