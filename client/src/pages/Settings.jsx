import { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Send, ShieldCheck, LogOut, Trash2 } from 'lucide-react';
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

const cardClass =
  'rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700';

const labelClass = 'mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300';

const msgClass = (type) =>
  type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700';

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
  const { user, setUser, logout } = useAuth();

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
      setPrefMsg({ type: 'error', text: err.response?.data?.message || 'Could not save. Try again.' });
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

  // ----- Security: change password -----
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (!pw.current) return setPwMsg({ type: 'error', text: 'Enter your current password.' });
    if (pw.next.length < 6)
      return setPwMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
    if (pw.next !== pw.confirm)
      return setPwMsg({ type: 'error', text: 'New passwords do not match.' });

    setPwBusy(true);
    try {
      const res = await api.post('/auth/change-password', {
        currentPassword: pw.current,
        newPassword: pw.next,
      });
      localStorage.setItem('alertme_token', res.data.token); // keep this device logged in
      setPw({ current: '', next: '', confirm: '' });
      setPwMsg({ type: 'success', text: res.data.message });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.response?.data?.message || 'Could not change the password.' });
    } finally {
      setPwBusy(false);
    }
  };

  // ----- Security: log out everywhere -----
  const [outBusy, setOutBusy] = useState(false);
  const [outMsg, setOutMsg] = useState({ type: '', text: '' });

  const logoutEverywhere = async () => {
    if (!window.confirm('Log out of all other devices? This device stays logged in.')) return;
    setOutBusy(true);
    setOutMsg({ type: '', text: '' });
    try {
      const res = await api.post('/auth/logout-all');
      localStorage.setItem('alertme_token', res.data.token);
      setOutMsg({ type: 'success', text: res.data.message });
    } catch (err) {
      setOutMsg({ type: 'error', text: err.response?.data?.message || 'Something went wrong.' });
    } finally {
      setOutBusy(false);
    }
  };

  // ----- Danger zone: delete account -----
  const [showDelete, setShowDelete] = useState(false);
  const [delPassword, setDelPassword] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delMsg, setDelMsg] = useState('');

  const deleteAccount = async (e) => {
    e.preventDefault();
    setDelMsg('');
    if (!delPassword) return setDelMsg('Enter your password to confirm.');
    if (
      !window.confirm(
        'Delete your account permanently? All your reminders and notifications will be erased. This cannot be undone.'
      )
    )
      return;

    setDelBusy(true);
    try {
      await api.delete('/auth/account', { data: { password: delPassword } });
      try {
        await disablePush(); // remove this browser's push subscription
      } catch {
        // not important
      }
      logout(); // clears the token, and the app returns to the login page
    } catch (err) {
      setDelMsg(err.response?.data?.message || 'Could not delete the account.');
      setDelBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>

      {/* Preferences */}
      <section className={cardClass}>
        <h2 className="mb-1 text-lg font-semibold text-gray-900 dark:text-white">Preferences</h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Alerts are sent from your chosen hour, in your timezone.
        </p>

        <form onSubmit={savePrefs} className="space-y-4">
          <div>
            <label className={labelClass}>Name</label>
            <input
              value={prefs.name}
              maxLength={50}
              onChange={(e) => setPrefs({ ...prefs, name: e.target.value })}
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>Timezone</label>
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
            <label className={labelClass}>Send my alerts from</label>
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
      <section className={cardClass}>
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

      {/* Security */}
      <section className={cardClass}>
        <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
          <ShieldCheck size={20} /> Security
        </h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Changing your password logs you out on every other device.
        </p>

        <form onSubmit={changePassword} className="space-y-4">
          <div>
            <label className={labelClass}>Current password</label>
            <input
              type="password"
              autoComplete="current-password"
              value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })}
              className={fieldClass}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>New password</label>
              <input
                type="password"
                autoComplete="new-password"
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>Confirm new password</label>
              <input
                type="password"
                autoComplete="new-password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                className={fieldClass}
              />
            </div>
          </div>

          {pwMsg.text && (
            <p className={`rounded-lg p-3 text-sm ${msgClass(pwMsg.type)}`}>{pwMsg.text}</p>
          )}

          <button
            type="submit"
            disabled={pwBusy}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {pwBusy ? 'Changing...' : 'Change password'}
          </button>
        </form>

        <div className="mt-6 border-t border-gray-200 pt-5 dark:border-gray-700">
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            Lost a phone or used a shared computer? Log out everywhere except here.
          </p>
          <button
            onClick={logoutEverywhere}
            disabled={outBusy}
            className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <LogOut size={16} /> {outBusy ? 'Working...' : 'Log out of all other devices'}
          </button>
          {outMsg.text && (
            <p className={`mt-3 rounded-lg p-3 text-sm ${msgClass(outMsg.type)}`}>{outMsg.text}</p>
          )}
        </div>
      </section>

      {/* Account */}
      <section className={cardClass}>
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

      {/* Danger zone */}
      <section className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-900/10">
        <h2 className="mb-1 text-lg font-semibold text-red-700 dark:text-red-300">Delete account</h2>
        <p className="mb-4 text-sm text-red-700/80 dark:text-red-300/80">
          This permanently erases your account, reminders, notifications and push devices. It
          cannot be undone.
        </p>

        {!showDelete ? (
          <button
            onClick={() => setShowDelete(true)}
            className="flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <Trash2 size={16} /> Delete my account
          </button>
        ) : (
          <form onSubmit={deleteAccount} className="space-y-3">
            <div>
              <label className={labelClass}>Enter your password to confirm</label>
              <input
                type="password"
                autoComplete="current-password"
                value={delPassword}
                onChange={(e) => setDelPassword(e.target.value)}
                className={fieldClass}
              />
            </div>
            {delMsg && <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">{delMsg}</p>}
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={delBusy}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {delBusy ? 'Deleting...' : 'Permanently delete'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDelete(false);
                  setDelPassword('');
                  setDelMsg('');
                }}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}