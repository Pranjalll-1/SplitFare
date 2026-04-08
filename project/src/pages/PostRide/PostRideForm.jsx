import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

const POPULAR_DESTINATIONS = [
  'Katpadi Railway Station', 'Chennai Airport (MAA)', 'Vellore Bus Stand',
  'Chennai Central', 'Arakkonam Station', 'Bangalore Bus Stand', 'Ambur Bus Stand',
];

const VEHICLE_OPTIONS = [
  { value: 'Auto',    label: 'Auto 🛺',    desc: 'Up to 3 passengers', seats: 3 },
  { value: 'Cab Mini', label: 'Cab Mini 🚕', desc: 'Up to 4 passengers', seats: 4 },
  { value: 'Cab SUV', label: 'Cab SUV 🚙',  desc: 'Up to 6 passengers', seats: 6 },
];

export default function PostRideForm() {
  const { token, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ destination: '', date: '', time: '', vehicleType: '', totalSeats: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (name === 'vehicleType') {
      const v = VEHICLE_OPTIONS.find(o => o.value === value);
      if (v) setForm(prev => ({ ...prev, vehicleType: value, totalSeats: String(v.seats) }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { navigate('/login'); return; }
    setLoading(true); setError('');
    try {
      await axios.post('/api/rides', form, { headers: { Authorization: `Bearer ${token}` } });
      setSuccess(true);
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post ride. Please try again.');
    } finally { setLoading(false); }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream-200 flex items-center justify-center px-4 pt-14">
        <div className="text-center card p-10 max-w-sm">
          <p className="text-3xl mb-4">🔒</p>
          <h2 className="heading-2 mb-2">Sign in required</h2>
          <p className="body-sm mb-6">You need to be signed in to post a ride.</p>
          <Link to="/login" className="btn-primary">Sign in</Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-cream-200 flex items-center justify-center px-4 pt-14">
        <div className="text-center card p-10 max-w-sm animate-slide-up">
          <p className="text-3xl mb-4">🎉</p>
          <h2 className="heading-2 mb-1">Ride posted!</h2>
          <p className="body-sm">Redirecting to Live Board…</p>
        </div>
      </div>
    );
  }

  const selected = VEHICLE_OPTIONS.find(v => v.value === form.vehicleType);

  return (
    <div className="min-h-screen bg-cream-200 pt-14">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="mb-8">
          <Link to="/dashboard" className="text-xs text-ink-500 hover:text-ink-900 transition-colors mb-5 inline-block">
            ← Back to Live Board
          </Link>
          <p className="mono-tag mb-1">Campus · Transit</p>
          <h1 className="heading-1">Post a ride</h1>
          <p className="body-sm mt-1">Share your journey, split the cost.</p>
        </div>

        <div className="card p-8 animate-slide-up">
          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg flex gap-2">
              <span className="text-danger text-sm">!</span>
              <p className="text-sm text-danger">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Destination */}
            <div>
              <label className="field-label">Destination *</label>
              <input
                id="ride-destination"
                type="text" name="destination" value={form.destination}
                onChange={handleChange}
                placeholder="e.g. Katpadi Railway Station"
                className="field mb-3" required
              />
              <div className="flex flex-wrap gap-2">
                {POPULAR_DESTINATIONS.map(dest => (
                  <button
                    key={dest} type="button"
                    onClick={() => { setForm(p => ({ ...p, destination: dest })); }}
                    className={form.destination === dest ? 'chip-active' : 'chip'}
                  >
                    {dest}
                  </button>
                ))}
              </div>
            </div>

            {/* Date + Time */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Date *</label>
                <input
                  id="ride-date" type="date" name="date" value={form.date}
                  onChange={handleChange} min={today}
                  className="field" style={{ colorScheme: 'light' }} required
                />
              </div>
              <div>
                <label className="field-label">Departure time *</label>
                <input
                  id="ride-time" type="time" name="time" value={form.time}
                  onChange={handleChange}
                  className="field" style={{ colorScheme: 'light' }} required
                />
              </div>
            </div>

            {/* Vehicle */}
            <div>
              <label className="field-label">Vehicle type *</label>
              <div className="grid grid-cols-3 gap-3">
                {VEHICLE_OPTIONS.map(v => (
                  <button
                    key={v.value} type="button"
                    onClick={() => handleChange({ target: { name: 'vehicleType', value: v.value } })}
                    className={`p-4 rounded-lg border text-center transition-all duration-150 ${
                      form.vehicleType === v.value
                        ? 'bg-cream-400 border-ink-900/30 shadow-sm'
                        : 'bg-cream-200 border-cream-400 hover:bg-cream-300'
                    }`}
                  >
                    <div className="text-xl mb-1">{v.label.split(' ').slice(-1)[0]}</div>
                    <div className="text-xs font-semibold text-ink-900">{v.value}</div>
                    <div className="text-[10px] text-ink-500 mt-0.5">{v.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Seats */}
            <div>
              <label className="field-label">
                Total seats *
                {selected && (
                  <span className="normal-case font-normal text-ink-500 ml-1">
                    (max {selected.seats} for {selected.value})
                  </span>
                )}
              </label>
              <input
                id="ride-seats" type="number" name="totalSeats" value={form.totalSeats}
                onChange={handleChange} min="1" max={selected?.seats || 10}
                placeholder="How many passengers can join?"
                className="field" required
              />
              <p className="text-xs text-ink-500 mt-1.5">Includes yourself. Others fill the remaining seats.</p>
            </div>

            <button
              id="post-ride-submit-btn"
              type="submit" disabled={loading}
              className="btn-primary w-full py-3 text-sm"
            >
              {loading
                ? <><span className="w-4 h-4 border-2 border-cream-400 border-t-cream-50 rounded-full animate-spin" /> Posting…</>
                : 'Post ride to Live Board →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
