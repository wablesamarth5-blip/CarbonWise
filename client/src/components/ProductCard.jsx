import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CpuIcon, LeafIcon, MapPinIcon } from './Icons.jsx';
import { formatCarbon, formatPrice, getDiscountPercent } from '../utils/formatters.js';

const CONDITION_STYLES = {
  Excellent: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Good: 'bg-teal-50 text-teal-800 border-teal-200',
  Fair: 'bg-amber-50 text-amber-800 border-amber-200',
};

const STATUS_BADGE_STYLES = {
  Reserved: 'bg-amber-500 text-white',
  Sold: 'bg-slate-800/90 text-white',
};

export default function ProductCard({ product }) {
  const [imgError, setImgError] = useState(false);
  const discount = getDiscountPercent(product.price, product.originalPrice);
  const showImage = Boolean(product.imageUrl) && !imgError;
  const sellerDisplay = product.seller?.name || product.sellerName || 'Campus Student';

  return (
    <Link
      to={`/products/${product._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
    >
      {/* Product image */}
      <div className="relative aspect-4/3 w-full overflow-hidden bg-emerald-50/70">
        {showImage ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-103"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-emerald-700/60">
            <CpuIcon className="h-11 w-11" />
            <span className="text-xs font-medium uppercase tracking-wider">
              {product.category || 'Component'}
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 shadow-xs">
            {product.category}
          </span>
          {STATUS_BADGE_STYLES[product.status] && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[product.status]}`}
            >
              {product.status}
            </span>
          )}
        </div>

        {discount && (
          <span className="absolute top-3 right-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow-xs">
            {discount}% off
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-base font-semibold text-slate-900 group-hover:text-emerald-700">
            {product.title}
          </h3>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
              CONDITION_STYLES[product.condition] || CONDITION_STYLES.Good
            }`}
          >
            {product.condition || 'Good'}
          </span>
          {product.brand && (
            <span className="truncate max-w-28 text-xs text-slate-500">{product.brand}</span>
          )}
        </div>

        {/* Public seller label (no private email/phone) */}
        <p className="mt-2 truncate text-xs text-slate-500">
          Seller: <span className="font-medium text-slate-700">{sellerDisplay}</span>
          {product.seller?.collegeName ? ` · ${product.seller.collegeName}` : ''}
        </p>

        {/* Price row */}
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-lg font-bold text-emerald-700">{formatPrice(product.price)}</span>
          {product.originalPrice > product.price && (
            <span className="text-xs text-slate-400 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Footer metadata */}
        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between border-t border-emerald-50 pt-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <LeafIcon className="h-3.5 w-3.5" />
              ~{formatCarbon(product.carbonEstimate?.estimatedCarbonSaved ?? 0)} est.
            </span>

            {product.location ? (
              <span className="inline-flex max-w-32 items-center gap-1 truncate">
                <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{product.location}</span>
              </span>
            ) : (
              <span>Qty: {product.quantity ?? 1}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
