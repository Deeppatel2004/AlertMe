import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../api/axios';
import FormInput from '../components/FormInput';
import { CATEGORIES } from '../utils/categories';

const TIMINGS = [
  { value: 30, label: '30 days before' },
  { value: 15, label: '15 days before' },
  { value: 7, label: '7 days before' },
  { value: 3, label: '3 days before' },
  { value: 1, label: '1 day before' },
  { value: 0, label: 'On the event date' },
];

const CHANNELS = [
  { key: 'email', label: 'Email' },
  { key: 'push', label: 'Browser / phone push' },
  { key: 'inApp', label: 'In-app' },
];

const fieldClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white';

const emptyForm = {
  title: '',
  description: '',
  notes: '',
  category: '',
  eventDate: '',
  eventTime: '',
  notifyBefore: [7, 1, 0],
  channels: { email: true, push: true, inApp: true },
  repeat: 'none',
};

export default function ReminderForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  // When editing, load the existing reminder and fill the form
  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/reminders/${id}`)
      .then((res) => {
        const r = res.data.reminder;
        setForm({
          title: r.title,
          description: r.description || '',
          notes: r.notes || '',
          category: r.category,
          eventDate: r.eventDate.slice(0, 10), // "2027-01-15T00:00:00.000Z" -> "2027-01-15"
          eventTime: r.eventTime || '',
          notifyBefore: r.notifyBefore,
          channels: { ...emptyForm.channels, ...r.channels },
          repeat: r.repeat,
        });
      })
      .catch((err) => setServerError(err.response?.data?.message || 'Could not load this reminder.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const setField = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
  };

  const handleChange = (e) => setField(e.target.name, e.target.value);

  const toggleTiming = (value) => {
    const has = form.notifyBefore.includes(value);
    const next = has ? form.notifyBefore.filter((n) => n !== value) : [...form.notifyBefore, value];
    setField('notifyBefore', next.sort((a, b) => b - a));
  };

  const toggleChannel = (key) => {
    setForm((f) => ({ ...f, channels: { ...f.channels, [key]: !f.channels[key] } }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.title.trim()) newErrors.title = 'Title is required';
    if (!form.category) newErrors.category = 'Choose a category';
    if (!form.eventDate) newErrors.eventDate = 'Choose a date';
    if (form.notifyBefore.length === 0) newErrors.notifyBefore = 'Choose at least one notification timing';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      notes: form.notes.trim(),
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await api.put(`/reminders/${id}`, payload);
        navigate(`/reminders/${id}`);
      } else {
        await api.post('/reminders', payload);
        navigate('/reminders');
      }
    } catch (err) {
      setServerError(err.response?.data?.message || 'Cannot reach the server. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-700" />;
  }

  const backTo = isEdit ? `/reminders/${id}` : '/reminders';

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          to={backTo}
          className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 dark:text-gray-400"
        >
          <ArrowLeft size={16} /> Back
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {isEdit ? 'Edit reminder' : 'New reminder'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700"
      >
        {serverError && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{serverError}</div>
        )}

        <FormInput
          label="Title"
          name="title"
          value={form.title}
          onChange={handleChange}
          maxLength={100}
          placeholder="e.g. Mom's birthday"
          error={errors.title}
        />

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Description (optional)
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            maxLength={500}
            rows={2}
            className={fieldClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Category
          </label>
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className={`${fieldClass} ${errors.category ? 'border-red-500' : ''}`}
          >
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>
          {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Event date"
            type="date"
            name="eventDate"
            value={form.eventDate}
            onChange={handleChange}
            error={errors.eventDate}
          />
          <FormInput
            label="Time (optional)"
            type="time"
            name="eventTime"
            value={form.eventTime}
            onChange={handleChange}
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Notify me
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {TIMINGS.map((t) => (
              <label
                key={t.value}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-3 py-2.5 dark:border-gray-600"
              >
                <input
                  type="checkbox"
                  checked={form.notifyBefore.includes(t.value)}
                  onChange={() => toggleTiming(t.value)}
                  className="h-5 w-5 accent-indigo-600"
                />
                <span className="text-sm text-gray-800 dark:text-gray-200">{t.label}</span>
              </label>
            ))}
          </div>
          {errors.notifyBefore && <p className="mt-1 text-sm text-red-600">{errors.notifyBefore}</p>}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Notify me by
          </legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {CHANNELS.map((c) => (
              <label
                key={c.key}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-3 py-2.5 dark:border-gray-600"
              >
                <input
                  type="checkbox"
                  checked={form.channels[c.key]}
                  onChange={() => toggleChannel(c.key)}
                  className="h-5 w-5 accent-indigo-600"
                />
                <span className="text-sm text-gray-800 dark:text-gray-200">{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Repeat
          </label>
          <select name="repeat" value={form.repeat} onChange={handleChange} className={fieldClass}>
            <option value="none">Does not repeat</option>
            <option value="weekly">Every week</option>
            <option value="monthly">Every month</option>
            <option value="yearly">Every year</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Notes (optional)
          </label>
          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            maxLength={2000}
            rows={4}
            placeholder="Policy number, who to call, where the paper is kept..."
            className={fieldClass}
          />
          <p className="mt-1 text-right text-xs text-gray-500 dark:text-gray-400">
            {form.notes.length}/2000
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 rounded-lg bg-indigo-600 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create reminder'}
          </button>
          <Link
            to={backTo}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-center font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}