import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');

  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const newErrors = {};
    if (form.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (form.confirm !== form.password) newErrors.confirm = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password: form.password });
      setDone(true);
    } catch (err) {
      setServerError(err.response?.data?.message || 'Cannot reach the server. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const footer = (
    <Link to="/login" className="font-medium text-indigo-600 hover:underline">
      Back to log in
    </Link>
  );

  if (!token) {
    return (
      <AuthLayout title="Reset password" subtitle="AlertMe" footer={footer}>
        <div className="space-y-3 text-center">
          <p className="text-gray-700 dark:text-gray-200">This link is missing its token.</p>
          <Link to="/forgot-password" className="text-sm font-medium text-indigo-600 hover:underline">
            Request a new link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Password updated" subtitle="AlertMe" footer={footer}>
        <div className="space-y-3 text-center">
          <CheckCircle2 className="mx-auto text-green-600" size={40} />
          <p className="text-gray-700 dark:text-gray-200">Your password has been changed.</p>
          <Link
            to="/login"
            className="inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Log in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Make it at least 6 characters" footer={footer}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {serverError}{' '}
            <Link to="/forgot-password" className="font-medium underline">
              Request a new link
            </Link>
          </div>
        )}
        <FormInput
          label="New password"
          type="password"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <FormInput
          label="Confirm new password"
          type="password"
          name="confirm"
          autoComplete="new-password"
          value={form.confirm}
          onChange={handleChange}
          error={errors.confirm}
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? 'Saving...' : 'Update password'}
        </button>
      </form>
    </AuthLayout>
  );
}