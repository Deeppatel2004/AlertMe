import { useEffect, useState } from 'react';
import { Bell, BellOff, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  isPushSupported,
  getCurrentSubscription,
  enablePush,
  disablePush,
  sendTestPush,
} from '../utils/push';

export default function Settings() {
  const { user } = useAuth();
  const supported = isPushSupported();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!supported) return;
    getCurrentSubscription().then((sub) => setEnabled(Boolean(sub)));
  }, [supported]);

  const run = async (action, successText) => {
    setBusy(true);
    setMessage({ type: '', text: '' });
    try {
      await action();
      if (successText) setMessage({ type: 'success', text: successText });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Something went wrong.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleEnable = () =>
    run(async () => {
      await enablePush();
      setEnabled(true);
    }, 'Notifications are on for this device.');

  const handleDisable = () =>
    run(async () => {
      await disablePush();
      setEnabled(false);
    }, 'Notifications are off for this device.');

  const handleTest = () => run(sendTestPush, 'Test sent. It should appear in a few seconds.');

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
        <h2 className="mb-1 text-lg font-semibold text-gray-900 dark:text-white">
          Push notifications
        </h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Get alerts on this device even when AlertMe is closed. Each phone or computer must be
          enabled separately.
        </p>

        {!supported ? (
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            This browser does not support push notifications. On iPhone, first tap Share, then
            "Add to Home Screen", and open AlertMe from the home screen icon.
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {enabled ? (
              <>
                <button
                  onClick={handleTest}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Send size={16} /> Send test
                </button>
                <button
                  onClick={handleDisable}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <BellOff size={16} /> Turn off
                </button>
              </>
            ) : (
              <button
                onClick={handleEnable}
                disabled={busy}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Bell size={16} /> Enable notifications
              </button>
            )}
          </div>
        )}

        {message.text && (
          <p
            className={`mt-3 rounded-lg p-3 text-sm ${
              message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {message.text}
          </p>
        )}
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
        <h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-white">Account</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500 dark:text-gray-400">Name</dt>
            <dd className="text-gray-900 dark:text-white">{user.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500 dark:text-gray-400">Email</dt>
            <dd className="truncate text-gray-900 dark:text-white">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500 dark:text-gray-400">Timezone</dt>
            <dd className="text-gray-900 dark:text-white">{user.timezone}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}