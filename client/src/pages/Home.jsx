import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  ChartBarIcon,
  CpuIcon,
  LeafIcon,
  PlusIcon,
} from '../components/Icons.jsx';
import ProductCard from '../components/ProductCard.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchPlatformImpact, fetchProducts } from '../services/api.js';
import { formatCarbon } from '../utils/formatters.js';

export default function Home() {
  const { user } = useAuth();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [platformStats, setPlatformStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHomeData = async () => {
    setLoading(true);
    setError('');
    try {
      const [productsRes, impactRes] = await Promise.all([
        fetchProducts({ limit: 4 }),
        fetchPlatformImpact(),
      ]);
      setFeaturedProducts(productsRes.data || []);
      setPlatformStats(impactRes.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load marketplace data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomeData();
  }, []);

  return (
    <div className="space-y-14">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-linear-to-br from-emerald-50 via-white to-emerald-100/60 px-6 py-12 shadow-xs sm:px-12 sm:py-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold text-emerald-700 shadow-2xs">
            <LeafIcon className="h-3.5 w-3.5" />
            <span>Student-to-Student Sustainable Electronics Marketplace</span>
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Give Electronics a Second Life
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Buy and sell second-hand Arduino boards, sensors, resistors, and development kits
            directly with verified students on campus. Coordinate safe handovers and track your
            estimated carbon savings.
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
            >
              <span>Explore Marketplace</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>

            <Link
              to={user ? '/add-product' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 shadow-2xs transition-colors hover:bg-emerald-50"
            >
              <PlusIcon className="h-4 w-4" />
              <span>{user ? 'List Your Product' : 'Join & List Your Product'}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Platform-wide sustainability statistics */}
      <section aria-labelledby="sustainability-stats-heading">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="sustainability-stats-heading" className="text-xl font-bold text-slate-900">
              Platform Reuse Impact
            </h2>
            <p className="text-sm text-slate-500">
              Completed exchanges counted once per transaction. Carbon figures are indicative
              estimates, not scientifically verified LCAs.
            </p>
          </div>
          <Link
            to={user ? '/dashboard' : '/login'}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <ChartBarIcon className="h-4 w-4" />
            <span>{user ? 'My Impact Dashboard' : 'Sign in for Personal Impact'}</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-sm font-medium text-slate-600">Available Components</span>
              <CpuIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loading ? '—' : (platformStats?.availableProductsCount ?? 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ready for campus pickup ({loading ? '—' : (platformStats?.totalListingsCount ?? 0)}{' '}
              total listings)
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-sm font-medium text-slate-600">
                Completed Reuse Savings (Est.)
              </span>
              <LeafIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-3xl font-bold text-emerald-700">
              {loading ? '—' : formatCarbon(platformStats?.platformEstimatedCarbonSaved ?? 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Across {loading ? '—' : (platformStats?.completedTransactionsCount ?? 0)} completed
              exchanges
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-sm font-medium text-slate-600">Component Categories</span>
              <ChartBarIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loading ? '—' : (platformStats?.categoriesCount ?? 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Microcontrollers, sensors, passives &amp; tools
            </p>
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section aria-labelledby="featured-products-heading">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 id="featured-products-heading" className="text-xl font-bold text-slate-900">
              Featured Components
            </h2>
            <p className="text-sm text-slate-500">
              Recently listed student electronics ready for reuse.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <span>See all</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        {error && (
          <StatusBanner
            variant="error"
            title="Could not load featured products"
            message={error}
            action={
              <button
                type="button"
                onClick={loadHomeData}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Retry
              </button>
            }
          />
        )}

        {loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="h-72 animate-pulse rounded-2xl border border-emerald-100 bg-emerald-50/40"
              />
            ))}
          </div>
        )}

        {!loading && !error && featuredProducts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/30 p-10 text-center">
            <CpuIcon className="mx-auto h-10 w-10 text-emerald-600" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No components listed yet</h3>
            <p className="mt-1 text-sm text-slate-600">
              Be the first student to list an unused Arduino, sensor, or dev board.
            </p>
            <Link
              to="/add-product"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <PlusIcon className="h-4 w-4" />
              <span>List Your Product</span>
            </Link>
          </div>
        )}

        {!loading && !error && featuredProducts.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
