import { useEffect, useState } from 'react';
import client from '../../api/client';

const SETTING_INFO = {
  grace_window_minutes: {
    label: 'Grace Window',
    description: 'How late a student may check in and still qualify.',
    unit: 'minutes',
  },
  confirmation_window_minutes: {
    label: 'Confirmation Window',
    description: 'How long the system waits before confirming a booking.',
    unit: 'minutes',
  },
  max_gps_accuracy_m: {
    label: 'Maximum GPS Accuracy',
    description: 'Maximum accepted GPS accuracy threshold.',
    unit: 'metres',
  },
  call_deadline_minutes: {
    label: 'Call Deadline',
    description: 'Time allowed for a student to respond when called.',
    unit: 'minutes',
  },
  max_skips: {
    label: 'Maximum Skips',
    description: 'Maximum number of times a student may be skipped.',
    unit: 'skips',
  },
  location_retention_days: {
    label: 'Location Retention',
    description: 'How long location records are retained.',
    unit: 'days',
  },
  trip_min_gap_minutes: {
    label: 'Minimum Trip Gap',
    description: 'Minimum interval between trips.',
    unit: 'minutes',
  },
};

function AdminSettings() {
  const [settings, setSettings] = useState([]);
  const [originalSettings, setOriginalSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    client.get('/settings')
      .then((response) => {
        if (!active) return;
        const rows = response.data.data || [];
        setSettings(rows);
        setOriginalSettings(rows);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
          'Unable to load system settings.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleChange(name, value) {
    setSettings((current) =>
      current.map((setting) =>
        setting.name === name
          ? { ...setting, value }
          : setting
      )
    );

    setError('');
    setSuccess('');
  }

  function validateSettings() {
    for (const setting of settings) {
      const value = Number(setting.value);

      if (
        setting.value === '' ||
        !Number.isInteger(value) ||
        value < setting.min ||
        value > setting.max
      ) {
        return `${setting.name} must be between ${setting.min} and ${setting.max}.`;
      }
    }

    const grace = Number(
      settings.find(
        (item) => item.name === 'grace_window_minutes'
      )?.value
    );

    const confirmation = Number(
      settings.find(
        (item) => item.name === 'confirmation_window_minutes'
      )?.value
    );

    if (confirmation < grace) {
      return 'The confirmation window must be equal to or greater than the grace window.';
    }

    return '';
  }

  async function handleSave(event) {
    event.preventDefault();
    const validationError = validateSettings();

    if (validationError) {
      setError(validationError);
      setSuccess('');
      return;
    }

    const changes = {};

    settings.forEach((setting) => {
      const original = originalSettings.find(
        (item) => item.name === setting.name
      );

      if (!original || Number(setting.value) !== Number(original.value)) {
        changes[setting.name] = Number(setting.value);
      }
    });

    if (Object.keys(changes).length === 0) {
      setSuccess('There are no changes to save.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const response = await client.put('/settings', changes);
      const rows = response.data.data || [];

      setSettings(rows);
      setOriginalSettings(rows);

      setSuccess('System settings updated successfully.');
    } catch (err) {
      const validationErrors = Object.values(err.response?.data?.errors || {}).flat();
      setError(validationErrors.length
        ? validationErrors.join(' ')
        : err.response?.data?.message || err.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setSettings(originalSettings);
    setError('');
    setSuccess('');
  }

  if (loading) {
    return <div className="p-6">Loading system settings...</div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          System Settings
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Configure how the bus queue management system operates.
        </p>
      </div>

      <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
        <h2 className="font-semibold text-amber-900">
          Queue Fairness Rule
        </h2>

        <p className="mt-1 text-sm text-amber-800">
          The confirmation window must always be equal to or greater
          than the grace window. This protects the fairness of the
          student queue.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {settings.map((setting) => {
          const info = SETTING_INFO[setting.name];

          if (!info) return null;

          return (
            <div
              key={setting.name}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <label
                htmlFor={setting.name}
                className="block font-semibold text-gray-900"
              >
                {info.label}
              </label>

              <p className="mt-1 text-sm text-gray-500">
                {setting.description || info.description}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <input
                  id={setting.name}
                  type="number"
                  min={setting.min}
                  max={setting.max}
                  step="1"
                  value={setting.value ?? ''}
                  onChange={(event) =>
                    handleChange(setting.name, event.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                />

                <span className="text-sm text-gray-500">
                  {info.unit}
                </span>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                Allowed range: {setting.min}–{setting.max}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={handleReset}
          disabled={saving}
          className="rounded-lg border border-gray-300 px-4 py-2"
        >
          Reset Changes
        </button>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-5 py-2 text-white disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div aria-live="polite" aria-atomic="true">
        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {success}
          </p>
        )}
      </div>
    </form>
  );
}

export default AdminSettings;