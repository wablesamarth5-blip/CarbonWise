import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { ArrowLeftIcon, CpuIcon, LeafIcon, MapPinIcon, TrashIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { createPurchaseRequest, deleteProduct, fetchProductById } from '../services/api.js';
import { formatCarbon, formatDate, formatPrice, getDiscountPercent } from '../utils/formatters.js';

const STATUS_BADGE = {
  Available: 'bg-emerald-600 text-white',
  Reserved: 'bg-amber-500 text-white',
  Sold: 'bg-slate-800 text-white',
};

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [offeredPrice, setOfferedPrice] = useState('');
  const [buyerMessage, setBuyerMessage] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState('');

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    setImgError(false);

    try {
      const response = await fetchProductById(id);
      const item = response.data;
      setProduct(item);
      setOfferedPrice(String(item.price || ''));
    } catch (err) {
      setError(err.message || 'Unable to load product details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');

    try {
      await deleteProduct(id);
      setConfirmOpen(false);
      navigate('/marketplace', {
        state: { notice: `"${product?.title || 'Product'}" was removed from the marketplace.` },
      });
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete product.');
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  const handlePurchaseRequest = async (e) => {
    e.preventDefault();
    setRequestError('');

    const priceNum = Number(offeredPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setRequestError('Offered price must be a positive number greater than 0.');
      return;
    }

    setRequesting(true);
    try {
      const response = await createPurchaseRequest(id, {
        offeredPrice: priceNum,
        message: buyerMessage.trim(),
      });
      const createdTx = response.data;
      navigate(`/transactions/${createdTx.id}`, {
        state: {
          notice:
            'Purchase request sent! Seller contact details will unlock once the seller accepts.',
        },
      });
    } catch (err) {
      setRequestError(err.message || 'Unable to submit purchase request.');
    } finally {
      setRequesting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-36 animate-pulse rounded bg-emerald-100/60" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-emerald-50" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded bg-emerald-50" />
            <div className="h-6 w-1/3 animate-pulse rounded bg-emerald-50" />
            <div className="h-32 animate-pulse rounded bg-emerald-50" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>

        <StatusBanner
          variant="error"
          title="Product unavailable"
          message={error || 'The requested product could not be found.'}
          action={
            <button
              type="button"
              onClick={loadProduct}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          }
        />
      </div>
    );
  }

  const discount = getDiscountPercent(product.price, product.originalPrice);
  const carbon = product.carbonEstimate;
  const showImage = Boolean(product.imageUrl) && !imgError;
  const isOwner = Boolean(user && product.sellerId && user.id === product.sellerId);
  const sellerName = product.seller?.name || product.sellerName || 'Campus Student';
  const sellerCollege = product.seller?.collegeName;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>

        {isOwner && (
          <div className="flex items-center gap-2.5">
            <Link
              to="/transactions?tab=sales"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Manage Purchase Requests
            </Link>
            <button
              type="button"
              disabled={product.status === 'Reserved'}
              title={
                product.status === 'Reserved'
                  ? 'Reserved listings cannot be deleted while an accepted request is active'
                  : 'Delete this listing'
              }
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <TrashIcon className="h-4 w-4" />
              <span>Delete Listing</span>
            </button>
          </div>
        )}
      </div>

      {deleteError && (
        <StatusBanner
          variant="error"
          title="Delete failed"
          message={deleteError}
          onDismiss={() => setDeleteError('')}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Product Image */}
        <div className="lg:col-span-5 space-y-5">
          <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-50/50">
            {showImage ? (
              <img
                src={product.imageUrl}
                alt={product.title}
                onError={() => setImgError(true)}
                className="aspect-4/3 w-full object-cover"
              />
            ) : (
              <div className="flex aspect-4/3 w-full flex-col items-center justify-center gap-2 text-emerald-700/60">
                <CpuIcon className="h-14 w-14" />
                <span className="text-sm font-medium">{product.category}</span>
              </div>
            )}
          </div>

          {/* Public Seller Profile Card (no email/phone exposed) */}
          <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Seller Public Profile
            </p>
            <div className="mt-2.5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-800">
                {sellerName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-slate-900">
                  {sellerName}
                  {isOwner && (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      You
                    </span>
                  )}
                </p>
                {sellerCollege && <p className="text-xs text-slate-600">{sellerCollege}</p>}
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Private phone and email are protected and unlock only after a purchase request is
              accepted.
            </p>
          </div>
        </div>

        {/* Product Info */}
        <div className="space-y-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                {product.category}
              </span>
              <span className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                Condition: {product.condition}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  STATUS_BADGE[product.status] || STATUS_BADGE.Available
                }`}
              >
                {product.status}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{product.title}</h1>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-emerald-700">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  {discount && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Save {discount}%
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Description
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {product.description || 'No additional description provided by the seller.'}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-emerald-100 bg-white p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-slate-500">Brand</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{product.brand || 'Generic'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Quantity</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{product.quantity ?? 1}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Listed On</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {formatDate(product.createdAt)}
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <dt className="text-xs font-medium text-slate-500">Pickup Area</dt>
              <dd className="mt-0.5 inline-flex items-center gap-1 font-semibold text-slate-900">
                <MapPinIcon className="h-4 w-4 text-emerald-600" />
                <span>{product.location || 'Campus Meetup'}</span>
              </dd>
            </div>
          </dl>

          {/* Buy / Contact Seller Action Box */}
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
            {product.status !== 'Available' ? (
              <StatusBanner
                variant="info"
                title={`Listing is ${product.status}`}
                message={
                  product.status === 'Reserved'
                    ? 'This item is currently reserved for an accepted student handover and is not accepting new requests.'
                    : 'This item has already been sold.'
                }
              />
            ) : isOwner ? (
              <StatusBanner
                variant="info"
                title="You own this listing"
                message="You cannot request to purchase your own component. Incoming buyer requests appear in your Requests & Sales view."
              />
            ) : !user ? (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Interested in this component?
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Sign in with your student account to send a purchase request and unlock seller
                    contact details upon acceptance.
                  </p>
                </div>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Sign in to Request Buy
                </Link>
              </div>
            ) : (
              <form onSubmit={handlePurchaseRequest} className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Request to Buy / Contact Seller
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    No online payment is processed here. Students arrange payment and physical
                    campus handover directly once the seller accepts.
                  </p>
                </div>

                {requestError && (
                  <StatusBanner
                    variant="error"
                    message={requestError}
                    onDismiss={() => setRequestError('')}
                  />
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="offered-price"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Offered Price (₹)
                    </label>
                    <input
                      id="offered-price"
                      type="number"
                      min="1"
                      step="any"
                      required
                      value={offeredPrice}
                      onChange={(e) => setOfferedPrice(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="buyer-note"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Message to Seller (Optional)
                    </label>
                    <input
                      id="buyer-note"
                      type="text"
                      maxLength={500}
                      value={buyerMessage}
                      onChange={(e) => setBuyerMessage(e.target.value)}
                      placeholder="e.g., Available to meet near Main Library tomorrow"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={requesting}
                  className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {requesting ? 'Sending Request...' : 'Send Purchase Request'}
                </button>
              </form>
            )}
          </div>

          {/* Backend Carbon Estimate Card */}
          {carbon && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
              <div className="flex items-center gap-2 text-emerald-900">
                <LeafIcon className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold">Estimated Carbon Impact</h2>
                <span className="ml-auto rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Estimate ({carbon.unit})
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-3.5 shadow-2xs">
                  <p className="text-xs font-medium text-slate-500">Est. New Footprint</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatCarbon(carbon.estimatedNewProductFootprint, carbon.unit)}
                  </p>
                </div>

                <div className="rounded-xl bg-white p-3.5 shadow-2xs">
                  <p className="text-xs font-medium text-slate-500">Est. Reuse Footprint</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatCarbon(carbon.estimatedReuseFootprint, carbon.unit)}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-600 p-3.5 text-white shadow-2xs">
                  <p className="text-xs font-medium text-emerald-100">Est. Carbon Saved</p>
                  <p className="mt-1 text-lg font-bold">
                    {formatCarbon(carbon.estimatedCarbonSaved, carbon.unit)}
                  </p>
                </div>
              </div>

              {carbon.assumptions?.note && (
                <p className="mt-3 text-xs leading-relaxed text-emerald-900/80">
                  {carbon.assumptions.note}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this product listing?"
        description={`This will permanently remove "${product.title}" from the marketplace.`}
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
