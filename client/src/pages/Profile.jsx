import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/formatters.js';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          {user.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.name}
              className="h-16 w-16 rounded-2xl border border-emerald-200 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-xl font-bold text-white">
              {initials}
            </div>
          )}

          <div>
            <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-800">
              {user.role}
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{user.name}</h1>
            <p className="text-sm text-slate-600">{user.collegeName}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Log Out
        </button>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Account &amp; Contact Information</h2>
        <p className="mt-1 text-xs text-slate-500">
          Your email and phone number are hidden publicly and only shared with the other party once
          a purchase request is accepted.
        </p>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-emerald-50/40 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Email Address</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{user.email}</dd>
          </div>
          <div className="rounded-xl bg-emerald-50/40 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Phone Number</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{user.phone}</dd>
          </div>
          <div className="rounded-xl bg-emerald-50/40 p-3.5">
            <dt className="text-xs font-medium text-slate-500">College / Campus</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{user.collegeName}</dd>
          </div>
          <div className="rounded-xl bg-emerald-50/40 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Member Since</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{formatDate(user.createdAt)}</dd>
          </div>
        </dl>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          to="/dashboard"
          className="rounded-2xl border border-emerald-100 bg-white p-4 text-center text-sm font-semibold text-emerald-800 shadow-xs hover:border-emerald-300 hover:bg-emerald-50/40"
        >
          My Impact Dashboard
        </Link>
        <Link
          to="/my-listings"
          className="rounded-2xl border border-emerald-100 bg-white p-4 text-center text-sm font-semibold text-emerald-800 shadow-xs hover:border-emerald-300 hover:bg-emerald-50/40"
        >
          My Listings
        </Link>
        <Link
          to="/transactions"
          className="rounded-2xl border border-emerald-100 bg-white p-4 text-center text-sm font-semibold text-emerald-800 shadow-xs hover:border-emerald-300 hover:bg-emerald-50/40"
        >
          Purchases &amp; Sales
        </Link>
      </div>
    </div>
  );
}
