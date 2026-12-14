import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftIcon, LeafIcon, MapPinIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  acceptTransaction,
  cancelTransaction,
  completeTransaction,
  fetchTransactionById,
  rejectTransaction,
} from '../services/api.js';
import { formatCarbon, formatDate, formatPrice } from '../utils/formatters.js';

const STATUS_BADGE = {
  Pending: 'bg-amber-100 text-amber-800',
  Accepted: 'bg-emerald-100 text-emerald-800',
  Completed: 'bg-emerald-600 text-white',
  Rejected: 'bg-red-100 text-red-800',
  Cancelled: 'bg-slate-200 text-slate-700',
};

export default function TransactionDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [tx, setTx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [acting, setActing] = useState(false);

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const loadTransaction = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchTransactionById(id);
      setTx(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load transaction details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTransaction();
  }, [loadTransaction]);

  const handleAction = async (fn, successMsg) => {
    setActing(true);
    setError('');
    setNotice('');
    try {
      const res = await fn(id);
      setTx(res.data);
      setNotice(res.message || successMsg);
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-40 animate-pulse rounded bg-emerald-50" />
        <div className="h-64 animate-pulse rounded-2xl bg-emerald-50/50" />
      </div>
    );
  }

  if (error && !tx) {
    return (
      <div className="space-y-4">
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to Requests</span>
        </Link>
        <StatusBanner variant="error" title="Transaction unavailable" message={error} />
      </div>
    );
  }

  if (!tx) return null;

  const isBuyer = user && tx.buyerId === user.id;
  const isSeller = user && tx.sellerId === user.id;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to Purchases &amp; Sales</span>
        </Link>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            STATUS_BADGE[tx.status] || STATUS_BADGE.Pending
          }`}
        >
          Status: {tx.status}
        </span>
      </div>

      {notice && (
        <StatusBanner variant="success" message={notice} onDismiss={() => setNotice('')} />
      )}
      {error && (
        <StatusBanner variant="error" message={error} onDismiss={() => setError('')} />
      )}

      <StatusBanner variant="info" message={tx.handoverNote} />

      {/* Product & Price Summary */}
      <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Component Exchange
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {tx.product?.title || 'Component Listing'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tx.product?.category} · {tx.product?.condition} · Listing Status:{' '}
              <span className="font-semibold text-slate-800">{tx.product?.status}</span>
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-slate-500">
              {tx.agreedPrice ? 'Agreed Price' : 'Offered Price'}
            </p>
            <p className="text-2xl font-extrabold text-emerald-700">
              {formatPrice(tx.agreedPrice || tx.offeredPrice)}
            </p>
          </div>
        </div>

        {tx.message && (
          <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
            <span className="font-semibold">Buyer note:</span> {tx.message}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-50 pt-4 text-xs text-slate-500">
          <span>
            Requested: {formatDate(tx.createdAt)}
            {tx.completedAt ? ` · Completed: ${formatDate(tx.completedAt)}` : ''}
          </span>
          {tx.productId && (
            <Link
              to={`/products/${tx.productId}`}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View Product Page →
            </Link>
          )}
        </div>
      </div>

      {/* Contact Details Section */}
      <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          Participant Contact &amp; Handover Details
        </h2>

        {!tx.contactUnlocked ? (
          <p className="mt-2 text-sm text-slate-600">
            Private phone numbers and email addresses are hidden while this request is{' '}
            <span className="font-semibold">{tx.status}</span>. They unlock automatically for both
            the buyer and seller once the seller accepts the request.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Seller {isSeller ? '(You)' : ''}
              </p>
              <p className="mt-1 font-semibold text-slate-900">{tx.seller?.name}</p>
              <p className="text-xs text-slate-600">{tx.seller?.collegeName}</p>
              <p className="mt-2 text-xs text-slate-800">
                Phone: <span className="font-semibold">{tx.seller?.phone}</span>
              </p>
              <p className="text-xs text-slate-800">
                Email: <span className="font-semibold">{tx.seller?.email}</span>
              </p>
              {tx.product?.location && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-800">
                  <MapPinIcon className="h-3.5 w-3.5" />
                  <span>Pickup: {tx.product.location}</span>
                </p>
              )}
            </div>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Buyer {isBuyer ? '(You)' : ''}
              </p>
              <p className="mt-1 font-semibold text-slate-900">{tx.buyer?.name}</p>
              <p className="text-xs text-slate-600">{tx.buyer?.collegeName}</p>
              <p className="mt-2 text-xs text-slate-800">
                Phone: <span className="font-semibold">{tx.buyer?.phone}</span>
              </p>
              <p className="text-xs text-slate-800">
                Email: <span className="font-semibold">{tx.buyer?.email}</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      {(tx.status === 'Pending' || tx.status === 'Accepted') && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
          {isSeller && tx.status === 'Pending' && (
            <>
              <button
                type="button"
                disabled={acting}
                onClick={() =>
                  handleAction(
                    acceptTransaction,
                    'Request accepted! Contact details are now unlocked.'
                  )
                }
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {acting ? 'Working...' : 'Accept Request & Unlock Contact'}
              </button>
              <button
                type="button"
                disabled={acting}
                onClick={() => handleAction(rejectTransaction, 'Request rejected.')}
                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Reject Request
              </button>
            </>
          )}

          {tx.status === 'Accepted' && (isBuyer || isSeller) && (
            <button
              type="button"
              disabled={acting}
              onClick={() =>
                handleAction(
                  completeTransaction,
                  'Transaction marked Completed! Product is now Sold and carbon savings have been credited.'
                )
              }
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {acting ? 'Completing...' : 'Mark Exchange Completed'}
            </button>
          )}

          {isBuyer && (tx.status === 'Pending' || tx.status === 'Accepted') && (
            <button
              type="button"
              disabled={acting}
              onClick={() => handleAction(cancelTransaction, 'Purchase request cancelled.')}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel Request
            </button>
          )}
        </div>
      )}

      {/* Recorded Carbon Impact (only when Completed) */}
      {tx.carbonImpact && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
          <div className="flex items-center gap-2 text-emerald-900">
            <LeafIcon className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold">Recorded Carbon Savings Ledger</h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Buyer Carbon Credit (Est.)</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">
                {formatCarbon(tx.carbonImpact.buyerCarbonCredit, tx.carbonImpact.unit)}
              </p>
            </div>
            <div className="rounded-xl bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Seller Reuse Contribution (Est.)</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">
                {formatCarbon(tx.carbonImpact.sellerReuseContribution, tx.carbonImpact.unit)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-600 p-4 text-white shadow-2xs">
              <p className="text-xs font-medium text-emerald-100">Platform Impact (Counted Once)</p>
              <p className="mt-1 text-xl font-bold">
                {formatCarbon(tx.carbonImpact.estimatedCarbonSaved, tx.carbonImpact.unit)}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs text-emerald-900/80">{tx.carbonImpact.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
