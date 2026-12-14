import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LeafIcon } from '../components/Icons.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    collegeName: '',
    profileImage: '',
  });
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
    if (!form.name.trim() || form.name.trim().length < 2) {
      errors.name = 'Full name is required (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!form.password || form.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) {
      errors.phone = 'Please enter a valid phone number (7-20 digits).';
    }
    if (!form.collegeName.trim() || form.collegeName.trim().length < 2) {
      errors.collegeName = 'College name is required.';
    }
    if (form.profileImage.trim() && !/^https?:\/\/.+/i.test(form.profileImage.trim())) {
      errors.profileImage = 'Profile image URL must start with http:// or https://.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        collegeName: form.collegeName.trim(),
        profileImage: form.profileImage.trim(),
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (name) =>
    `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:ring-2 focus:outline-none ${
      fieldErrors[name]
        ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
        : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-200'
    }`;

  return (
    <div className="mx-auto max-w-lg py-4">
      <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2.5 text-emerald-700">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100">
            <LeafIcon className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Student Registration</h1>
            <p className="text-xs text-slate-500">
              Buy and sell components with verified campus peers
            </p>
          </div>
        </div>

        {submitError && (
          <div className="mt-5">
            <StatusBanner
              variant="error"
              message={submitError}
              onDismiss={() => setSubmitError('')}
            />
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-800">
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g., Aarav Patel"
              className={inputClass('name')}
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.name}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-800">
              Email Address <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="aarav@college.edu"
              className={inputClass('email')}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-sm font-semibold text-slate-800">
              Phone Number <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="+91 9876543210"
              className={inputClass('phone')}
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-college" className="block text-sm font-semibold text-slate-800">
              College Name <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-college"
              name="collegeName"
              type="text"
              value={form.collegeName}
              onChange={handleChange}
              placeholder="e.g., COEP Technological University"
              className={inputClass('collegeName')}
            />
            {fieldErrors.collegeName && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.collegeName}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-semibold text-slate-800">
              Password <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="At least 6 characters"
              className={inputClass('password')}
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-sm font-semibold text-slate-800">
              Confirm Password <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-confirm"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter password"
              className={inputClass('confirmPassword')}
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="reg-image" className="block text-sm font-semibold text-slate-800">
              Profile Image URL (Optional)
            </label>
            <input
              id="reg-image"
              name="profileImage"
              type="url"
              value={form.profileImage}
              onChange={handleChange}
              placeholder="https://example.com/avatar.jpg"
              className={inputClass('profileImage')}
            />
            {fieldErrors.profileImage && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.profileImage}</p>
            )}
          </div>

          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Creating account...' : 'Create Student Account'}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
