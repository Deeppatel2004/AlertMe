import { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Send } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
  isPushSupported,
  getCurrentSubscription,
  enablePush,
  disablePush,
  sendTestPush,
} from '../utils/push';

const fieldClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white';

const formatHour = (h) => {
  const suffix = h < 12 ? 'AM' : 'PM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:00 ${suffix}`;
};

const getTimezones = (current) => {
  let list = [];
  try {
    list = Intl.supportedValuesOf('timeZone');
  } catch {
    list = ['Asia/Kolkata', 'UTC', 'Europe/London', 'America/New_York', 'Asia/Dubai', 'Australia/Sydney'];
  }
  return list.includes(current) ? list : [current, ...list];
};

export default function Settings() {
  const { user, setUser } = useAuth();

  // ----- Preferences -----
  const timezones = useMemo(() => getTimezones(user.timezone), [user.timezone]);
  const [prefs, setPrefs] = useState({
    name: user.name,
    timezone: user.timezone,
    sendHour: user.sendHour ?? 9,
    emailNotifications: user.emailNotifications,
  });
  const [saving, setSaving] = useState(false);
  const [prefMsg, setPrefMsg] = useState({ type: '', text: '' });

  const changed =
    prefs.name.trim() !== user.name ||
    prefs.timezone !== user.timezone ||
    Number(prefs.sendHour) !== (user.sendHour ?? 9) ||
    prefs.emailNotifications !== user.emailNotifications;

  const savePrefs = async (e) => {
    e.preventDefault();
    setPrefMsg({ type: '', text: '' });
    if (!prefs.name.trim()) {
      setPrefMsg({ type: 'error', text: 'Name cannot be empty.' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.patch('/auth/settings', {
        name: prefs.name.trim(),
        timezone: prefs.timezone,
        sendHour: Number(prefs.sendHour),
        emailNotifications: prefs.emailNotifications,
      });
      setUser(res.data.user);
      setPrefMsg({ type: 'success', text: 'Settings saved.' });
    } catch (err) {
      setPrefMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not save. Try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  // ----- Push notifications -----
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

  const msgClass = (type) =>
    type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700';

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>

      {/* Preferences */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
        <h2 className="mb-1 text-lg font-semibold text-gray-900 dark:text-white">Preferences</h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Alerts are sent from your chosen hour, in your timezone.
        </p>

        <form onSubmit={savePrefs} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Name
            </label>
            <input
              value={prefs.name}
              maxLength={50}
              onChange={(e) => setPrefs({ ...prefs, name: e.target.value })}
              className={fieldClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Timezone
            </label>
            <select
              value={prefs.timezone}
              onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })}
              className={fieldClass}
            >
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Send my alerts from
            </label>
            <select
              value={prefs.sendHour}
              onChange={(e) => setPrefs({ ...prefs, sendHour: e.target.value })}
              className={fieldClass}
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {formatHour(h)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Alerts go out on the first hourly check at or after this time.
            </p>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-3 dark:border-gray-600">
            <span>
              <span className="block text-sm font-medium text-gray-900 dark:text-white">
                Email notifications
              </span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">
                Turn off to stop reminder emails. Push and in-app alerts are not affected.
              </span>
            </span>
            <input
              type="checkbox"
              checked={prefs.emailNotifications}
              onChange={(e) => setPrefs({ ...prefs, emailNotifications: e.target.checked })}
              className="h-5 w-5 shrink-0 accent-indigo-600"
            />
          </label>

          {prefMsg.text && (
            <p className={`rounded-lg p-3 text-sm ${msgClass(prefMsg.type)}`}>{prefMsg.text}</p>
          )}

          <button
            type="submit"
            disabled={saving || !changed}
            className="w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      </section>

      {/* Push notifications */}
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
          <p className={`mt-3 rounded-lg p-3 text-sm ${msgClass(message.type)}`}>{message.text}</p>
        )}
      </section>

      {/* Account */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
        <h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-white">Account</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500 dark:text-gray-400">Email</dt>
            <dd className="truncate text-gray-900 dark:text-white">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500 dark:text-gray-400">Email confirmed</dt>
            <dd className="text-gray-900 dark:text-white">{user.emailVerified ? 'Yes' : 'No'}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}