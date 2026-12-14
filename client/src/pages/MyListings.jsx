import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { CpuIcon, LeafIcon, PlusIcon, TrashIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { deleteProduct, fetchMyListings } from '../services/api.js';
import { formatCarbon, formatDate, formatPrice } from '../utils/formatters.js';

const STATUS_BADGE = {
  Available: 'bg-emerald-100 text-emerald-800',
  Reserved: 'bg-amber-100 text-amber-800',
  Sold: 'bg-slate-200 text-slate-800',
};

export default function MyListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchMyListings();
      setListings(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load your listings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await deleteProduct(deleteTarget._id);
      setListings((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setNotice(`"${deleteTarget.title}" was deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to delete listing.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Listings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track availability, incoming requests, and manage components you listed.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/transactions?tab=sales"
            className="rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            Incoming Requests
          </Link>
          <Link
            to="/add-product"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Sell Product</span>
          </Link>
        </div>
      </div>

      {notice && (
        <StatusBanner variant="success" message={notice} onDismiss={() => setNotice('')} />
      )}
      {error && (
        <StatusBanner
          variant="error"
          message={error}
          action={
            <button
              type="button"
              onClick={loadListings}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          }
        />
      )}

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-24 animate-pulse rounded-2xl bg-emerald-50/50" />
          ))}
        </div>
      )}

      {!loading && !error && listings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/30 p-12 text-center">
          <CpuIcon className="mx-auto h-10 w-10 text-emerald-600" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No listings yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            List unused boards, sensors, or passives to pass them on to other students.
          </p>
          <Link
            to="/add-product"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <PlusIcon className="h-4 w-4" />
            <span>List First Component</span>
          </Link>
        </div>
      )}

      {!loading && listings.length > 0 && (
        <div className="space-y-3">
          {listings.map((item) => (
            <div
              key={item._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/products/${item._id}`}
                    className="text-base font-bold text-slate-900 hover:text-emerald-700"
                  >
                    {item.title}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_BADGE[item.status] || STATUS_BADGE.Available
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  {item.category} · {item.condition} · Qty: {item.quantity ?? 1} · Listed{' '}
                  {formatDate(item.createdAt)}
                </p>

                <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <LeafIcon className="h-3.5 w-3.5" />
                  <span>
                    Est. carbon saved upon reuse:{' '}
                    {formatCarbon(item.carbonEstimate?.estimatedCarbonSaved ?? 0)}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-lg font-bold text-emerald-700">
                  {formatPrice(item.price)}
                </span>

                <Link
                  to={`/products/${item._id}`}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View
                </Link>

                <button
                  type="button"
                  disabled={item.status === 'Reserved'}
                  title={
                    item.status === 'Reserved'
                      ? 'Reserved listings cannot be deleted'
                      : 'Delete listing'
                  }
                  onClick={() => setDeleteTarget(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete listing?"
        description={`Remove "${deleteTarget?.title || ''}" permanently from CarbonWise?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
