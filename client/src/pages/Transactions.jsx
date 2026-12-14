import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRightIcon, LeafIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import {
  acceptTransaction,
  cancelTransaction,
  completeTransaction,
  fetchMyPurchases,
  fetchMySales,
  rejectTransaction,
} from '../services/api.js';
import { formatDate, formatPrice } from '../utils/formatters.js';

const TX_STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-800',
  Accepted: 'bg-emerald-100 text-emerald-800',
  Completed: 'bg-emerald-600 text-white',
  Rejected: 'bg-red-100 text-red-800',
  Cancelled: 'bg-slate-200 text-slate-700',
};

export default function Transactions({ defaultTab = 'purchases' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const resolvedTab = searchParams.get('tab') === 'sales' ? 'sales' : defaultTab;

  const [activeTab, setActiveTab] = useState(resolvedTab);

  useEffect(() => {
    setActiveTab(resolvedTab);
  }, [resolvedTab]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [purchasesRes, salesRes] = await Promise.all([
        fetchMyPurchases(),
        fetchMySales(),
      ]);
      setPurchases(purchasesRes.data || []);
      setSales(salesRes.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load your transactions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const runAction = async (id, fn, successMessage) => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await fn(id);
      setNotice(successMessage);
      await loadTransactions();
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusyId('');
    }
  };

  const activeList = activeTab === 'sales' ? sales : purchases;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Purchase Requests &amp; Exchanges
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage buy requests, unlock contact details upon acceptance, and complete handovers.
          </p>
        </div>

        <Link
          to="/marketplace"
          className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Browse Marketplace
        </Link>
      </div>

      <StatusBanner
        variant="info"
        message="No online payment gateway is used. Once a seller accepts a purchase request, private campus contact details unlock so both students can arrange payment and physical handover directly."
      />

      {notice && (
        <StatusBanner variant="success" message={notice} onDismiss={() => setNotice('')} />
      )}
      {error && (
        <StatusBanner variant="error" message={error} onDismiss={() => setError('')} />
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-emerald-100 pb-3">
        <button
          type="button"
          onClick={() => switchTab('purchases')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'purchases'
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-slate-600 hover:bg-emerald-50'
          }`}
        >
          My Purchases ({purchases.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('sales')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'sales'
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-slate-600 hover:bg-emerald-50'
          }`}
        >
          My Sales &amp; Requests ({sales.length})
        </button>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-28 animate-pulse rounded-2xl bg-emerald-50/50" />
          ))}
        </div>
      )}

      {!loading && activeList.length === 0 && (
        <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/30 p-10 text-center">
          <LeafIcon className="mx-auto h-10 w-10 text-emerald-600" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            {activeTab === 'sales'
              ? 'No incoming purchase requests yet'
              : 'No purchase requests sent yet'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {activeTab === 'sales'
              ? 'When another student requests to buy one of your components, it will appear here.'
              : 'Browse the marketplace to request a second-hand component.'}
          </p>
        </div>
      )}

      {!loading && activeList.length > 0 && (
        <div className="space-y-4">
          {activeList.map((tx) => {
            const counterparty = activeTab === 'sales' ? tx.buyer : tx.seller;
            const isBusy = busyId === tx.id;

            return (
              <div
                key={tx.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs lg:flex-row lg:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        TX_STATUS_STYLES[tx.status] || TX_STATUS_STYLES.Pending
                      }`}
                    >
                      {tx.status}
                    </span>
                    {tx.contactUnlocked && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Contact Unlocked
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      Requested {formatDate(tx.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    {tx.product?.title || 'Component Listing'}
                  </h3>

                  <p className="text-xs text-slate-600">
                    {activeTab === 'sales' ? 'Buyer' : 'Seller'}:{' '}
                    <span className="font-semibold text-slate-800">
                      {counterparty?.name || 'Student'}
                    </span>
                    {counterparty?.collegeName ? ` (${counterparty.collegeName})` : ''} · Price:{' '}
                    <span className="font-semibold text-emerald-700">
                      {formatPrice(tx.agreedPrice || tx.offeredPrice)}
                    </span>
                  </p>

                  {tx.contactUnlocked && counterparty?.phone && (
                    <p className="text-xs font-medium text-emerald-800">
                      Contact: {counterparty.phone} · {counterparty.email}
                    </p>
                  )}

                  {tx.message && (
                    <p className="text-xs italic text-slate-500">Note: &ldquo;{tx.message}&rdquo;</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeTab === 'sales' && tx.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            tx.id,
                            acceptTransaction,
                            'Request accepted! Listing marked Reserved and contact details unlocked.'
                          )
                        }
                        className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(tx.id, rejectTransaction, 'Purchase request rejected.')
                        }
                        className="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {activeTab === 'purchases' &&
                    (tx.status === 'Pending' || tx.status === 'Accepted') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(tx.id, cancelTransaction, 'Purchase request cancelled.')
                        }
                        className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}

                  {tx.status === 'Accepted' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          tx.id,
                          completeTransaction,
                          'Exchange completed! Listing marked Sold and carbon credits recorded.'
                        )
                      }
                      className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Mark Completed
                    </button>
                  )}

                  <Link
                    to={`/transactions/${tx.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <span>Details</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
