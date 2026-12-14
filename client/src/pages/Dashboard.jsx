import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, ChartBarIcon, CpuIcon, LeafIcon, PlusIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  fetchAllProductsForStats,
  fetchMyDashboardImpact,
  fetchMyListings,
  fetchMyPurchases,
  fetchMySales,
} from '../services/api.js';
import { formatCarbon, formatDate, formatPrice } from '../utils/formatters.js';

export default function Dashboard() {
  const { user } = useAuth();
  const [impact, setImpact] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [impactRes, listingsRes, purchasesRes, salesRes, catalogRes] = await Promise.all([
        fetchMyDashboardImpact(),
        fetchMyListings(),
        fetchMyPurchases(),
        fetchMySales(),
        fetchAllProductsForStats(),
      ]);

      setImpact(impactRes.data || null);
      setMyListings(listingsRes.data || []);
      setPurchases(purchasesRes.data || []);
      setSales(salesRes.data || []);
      setAllProducts(catalogRes.products || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const recentTransactions = useMemo(() => {
    const tagged = [
      ...purchases.map((tx) => ({ ...tx, myRole: 'Buyer' })),
      ...sales.map((tx) => ({ ...tx, myRole: 'Seller' })),
    ];
    return tagged
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
      .slice(0, 6);
  }, [purchases, sales]);

  const categoryStats = useMemo(() => {
    const categoryMap = new Map();
    for (const item of allProducts) {
      const cat = item.category?.trim() || 'Uncategorized';
      const current = categoryMap.get(cat) || {
        category: cat,
        totalCount: 0,
        availableCount: 0,
        priceSum: 0,
        estimatedCarbonSaved: 0,
      };
      current.totalCount += 1;
      if (item.status === 'Available') current.availableCount += 1;
      current.priceSum += Number(item.price) || 0;
      current.estimatedCarbonSaved += item.carbonEstimate?.estimatedCarbonSaved ?? 0;
      categoryMap.set(cat, current);
    }

    const list = Array.from(categoryMap.values())
      .map((entry) => ({
        ...entry,
        avgPrice: entry.totalCount > 0 ? entry.priceSum / entry.totalCount : 0,
      }))
      .sort((a, b) => b.totalCount - a.totalCount);

    const maxCount = list.reduce((m, c) => Math.max(m, c.totalCount), 1);
    return { list, maxCount };
  }, [allProducts]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Sustainability Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back{user?.name ? `, ${user.name}` : ''}. Track your personal buyer carbon
            savings, seller reuse contributions, and exchange history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/transactions"
            className="rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            Purchases &amp; Sales
          </Link>
          <Link
            to="/add-product"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Sell Product</span>
          </Link>
        </div>
      </div>

      <StatusBanner
        variant="info"
        title="Indicative Carbon Estimates Only"
        message={
          impact?.disclaimer ||
          'Carbon savings are indicative estimates derived from configurable category emission factors in carbonService.js, not scientifically verified product-specific lifecycle assessments.'
        }
      />

      {error && (
        <StatusBanner
          variant="error"
          title="Unable to load dashboard data"
          message={error}
          action={
            <button
              type="button"
              onClick={loadDashboardData}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          }
        />
      )}

      {/* Personal & Platform KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-600 p-5 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-emerald-100">
              My Carbon Savings (Buyer)
            </span>
            <LeafIcon className="h-5 w-5 text-emerald-100" />
          </div>
          <p className="mt-3 text-3xl font-bold">
            {loading ? '—' : formatCarbon(impact?.buyerCarbonSavings ?? 0)}
          </p>
          <p className="mt-1 text-xs text-emerald-100">
            {loading ? 'Loading...' : `${impact?.completedPurchasesCount ?? 0} completed purchases`}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-sm font-medium text-slate-600">
              My Reuse Contribution (Seller)
            </span>
            <LeafIcon className="h-5 w-5" />
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {loading ? '—' : formatCarbon(impact?.sellerReuseContribution ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {loading ? 'Loading...' : `${impact?.completedSalesCount ?? 0} completed sales`}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-sm font-medium text-slate-600">My Active Listings</span>
            <CpuIcon className="h-5 w-5" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : (impact?.availableListingsCount ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {loading
              ? 'Loading...'
              : `${impact?.myListingsCount ?? 0} total · ${impact?.pendingIncomingRequestsCount ?? 0} pending requests`}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-sm font-medium text-slate-600">
              Platform Savings (Once/Sale)
            </span>
            <ChartBarIcon className="h-5 w-5" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : formatCarbon(impact?.platformEstimatedCarbonSaved ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {loading
              ? 'Loading...'
              : `${impact?.platformCompletedTransactionsCount ?? 0} completed exchanges platform-wide`}
          </p>
        </div>
      </div>

      {/* Recent Transactions & My Listed Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Transactions</h2>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <span>View all</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-emerald-50/50" />
              ))}
            </div>
          ) : recentTransactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No purchase or sale requests yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentTransactions.map((tx) => (
                <Link
                  key={`${tx.myRole}-${tx.id}`}
                  to={`/transactions/${tx.id}`}
                  className="flex items-center justify-between rounded-xl border border-emerald-50 bg-emerald-50/20 p-3.5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {tx.product?.title || 'Listing'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {tx.myRole} · {tx.status} · {formatDate(tx.updatedAt || tx.createdAt)}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-emerald-700">
                    {formatPrice(tx.agreedPrice || tx.offeredPrice)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">My Listed Products</h2>
            <Link
              to="/my-listings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <span>Manage all</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-emerald-50/50" />
              ))}
            </div>
          ) : myListings.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              You have not listed any components yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {myListings.slice(0, 6).map((item) => (
                <Link
                  key={item._id}
                  to={`/products/${item._id}`}
                  className="flex items-center justify-between rounded-xl border border-emerald-50 bg-emerald-50/20 p-3.5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.category} · {item.condition} · {item.status}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-emerald-700">
                    {formatPrice(item.price)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Carbon Impact History Ledger */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">My Carbon Impact History</h2>
          <p className="text-xs text-slate-500">
            Credits recorded only upon completed transactions (idempotent per transaction ID).
          </p>
        </div>

        {loading ? (
          <div className="h-24 animate-pulse rounded-xl bg-emerald-50/50" />
        ) : !impact?.impactHistory?.length ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Complete a purchase or sale to earn recorded carbon impact credits.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-emerald-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Date</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Component</th>
                  <th className="px-4 py-3">Est. Impact Credit</th>
                  <th className="py-3 pl-4">Transaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {impact.impactHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-emerald-50/30">
                    <td className="py-3 pr-4 text-slate-600">{formatDate(entry.recordedAt)}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-800">
                        {entry.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {entry.product?.title || 'Electronic Component'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      ~{formatCarbon(entry.carbonAmount, entry.unit)} (est.)
                    </td>
                    <td className="py-3 pl-4">
                      <Link
                        to={`/transactions/${entry.transactionId}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Platform Category Breakdown */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">Marketplace Category Statistics</h2>
          <p className="text-xs text-slate-500">
            Catalog inventory breakdown across all listed components (estimated carbon potential).
          </p>
        </div>

        {loading ? (
          <div className="h-24 animate-pulse rounded-xl bg-emerald-50/50" />
        ) : categoryStats.list.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No catalog listings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-emerald-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Category</th>
                  <th className="px-4 py-3">Listings</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Avg. Price</th>
                  <th className="px-4 py-3">Est. Potential</th>
                  <th className="w-36 py-3 pl-4">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {categoryStats.list.map((cat) => {
                  const barWidth = Math.round((cat.totalCount / categoryStats.maxCount) * 100);
                  return (
                    <tr key={cat.category} className="hover:bg-emerald-50/30">
                      <td className="py-3.5 pr-4 font-semibold text-slate-900">{cat.category}</td>
                      <td className="px-4 py-3.5 text-slate-700">{cat.totalCount}</td>
                      <td className="px-4 py-3.5 font-medium text-emerald-700">
                        {cat.availableCount}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{formatPrice(cat.avgPrice)}</td>
                      <td className="px-4 py-3.5 font-medium text-emerald-700">
                        ~{formatCarbon(cat.estimatedCarbonSaved)} (est.)
                      </td>
                      <td className="py-3.5 pl-4">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
