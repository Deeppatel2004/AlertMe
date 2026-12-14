import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import api from '../api/axios';
import AuthLayout from '../components/AuthLayout';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(token ? '' : 'This link is missing its token.');
  const called = useRef(false); // the token works only once, so never call twice

  useEffect(() => {
    if (!token || called.current) return;
    called.current = true;
    api
      .post('/auth/verify-email', { token })
      .then((res) => {
        setStatus('success');
        setMessage(res.data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Could not confirm your email. Try again.');
      });
  }, [token]);

  return (
    <AuthLayout
      title="Email confirmation"
      subtitle="AlertMe"
      footer={
        <Link to="/login" className="font-medium text-indigo-600 hover:underline">
          Go to log in
        </Link>
      }
    >
      <div className="space-y-3 text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="mx-auto animate-spin text-indigo-600" size={40} />
            <p className="text-gray-700 dark:text-gray-200">Confirming your email...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto text-green-600" size={40} />
            <p className="text-gray-700 dark:text-gray-200">{message}</p>
            <Link
              to="/login"
              className="inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Log in
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="mx-auto text-red-600" size={40} />
            <p className="text-gray-700 dark:text-gray-200">{message}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Log in with your email to request a new link.
            </p>
          </>
        )}
      </div>
    </AuthLayout>
  );
}