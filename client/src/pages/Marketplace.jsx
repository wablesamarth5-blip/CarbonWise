import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CpuIcon, PlusIcon, SearchIcon } from '../components/Icons.jsx';
import ProductCard from '../components/ProductCard.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchProducts } from '../services/api.js';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  PRODUCT_STATUSES,
} from '../utils/formatters.js';

const PAGE_LIMIT = 9;

export default function Marketplace() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [bannerMessage, setBannerMessage] = useState(location.state?.notice || '');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [status, setStatus] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (location.state?.notice) {
      setBannerMessage(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetchProducts({
        search: debouncedSearch,
        category,
        condition,
        status,
        minPrice,
        maxPrice,
        page,
        limit: PAGE_LIMIT,
      });

      setProducts(response.data || []);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load marketplace products.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, condition, status, minPrice, maxPrice, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const hasActiveFilters = Boolean(
    searchInput || category || condition || status || minPrice !== '' || maxPrice !== ''
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('');
    setCondition('');
    setStatus('');
    setMinPrice('');
    setMaxPrice('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Component Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse second-hand hardware listed by fellow students across campus.
          </p>
        </div>

        <Link
          to={user ? '/add-product' : '/login'}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
        >
          <PlusIcon className="h-4 w-4" />
          <span>{user ? 'Sell Product' : 'Sign in to Sell'}</span>
        </Link>
      </div>

      {bannerMessage && (
        <StatusBanner
          variant="success"
          message={bannerMessage}
          onDismiss={() => setBannerMessage('')}
        />
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          <div className="relative lg:col-span-2">
            <label htmlFor="marketplace-search" className="sr-only">
              Search components
            </label>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="marketplace-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Arduino, sensor, ESP32..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="marketplace-category" className="sr-only">
              Category
            </label>
            <select
              id="marketplace-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
            >
              <option value="">All Categories</option>
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="marketplace-condition" className="sr-only">
              Condition
            </label>
            <select
              id="marketplace-condition"
              value={condition}
              onChange={(e) => {
                setCondition(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
            >
              <option value="">All Conditions</option>
              {PRODUCT_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="marketplace-status" className="sr-only">
              Status
            </label>
            <select
              id="marketplace-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {PRODUCT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="marketplace-min-price" className="sr-only">
              Minimum price
            </label>
            <input
              id="marketplace-min-price"
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min ₹"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="marketplace-max-price" className="sr-only">
              Maximum price
            </label>
            <input
              id="marketplace-max-price"
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max ₹"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {loading
              ? 'Loading listings...'
              : `${pagination.total} ${pagination.total === 1 ? 'component' : 'components'} found`}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <StatusBanner
          variant="error"
          title="Unable to load products"
          message={error}
          action={
            <button
              type="button"
              onClick={loadProducts}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          }
        />
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-2xl border border-emerald-100 bg-emerald-50/40"
            />
          ))}
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/30 p-12 text-center">
          <CpuIcon className="mx-auto h-11 w-11 text-emerald-600" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No matching products</h2>
          <p className="mt-1 text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try adjusting your search keywords, category, status, or price range.'
              : 'There are no component listings in the marketplace yet.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/add-product"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Add First Product
              </Link>
            )}
          </div>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-emerald-100 pt-5 sm:flex-row">
              <p className="text-sm text-slate-600">
                Page <span className="font-semibold text-slate-900">{pagination.page}</span> of{' '}
                <span className="font-semibold text-slate-900">{pagination.totalPages}</span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
