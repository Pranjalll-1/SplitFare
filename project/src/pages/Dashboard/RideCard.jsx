import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';

const VEHICLE_ICONS = { 'Auto': '🛺', 'Cab Mini': '🚕', 'Cab SUV': '🚙' };

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

export default function RideCard({ ride, onJoin, onDelete }) {
  const { user, token, isAuthenticated } = useAuth();
  const [joining, setJoining]       = useState(false);
  const [deleting, setDeleting]     = useState(false);
  const [localError, setLocalError] = useState('');

  const isHost   = user && ride.hostId?._id === user.id;
  const isJoiner = user && ride.joiners?.some(j => j._id === user.id);
  const isMember = isHost || isJoiner;
  const canJoin  = isAuthenticated && !isHost && !isJoiner && ride.availableSeats > 0 && ride.status === 'Active';

  const takenSeats = ride.totalSeats - ride.availableSeats;

  // ── Handlers ─────────────────────────────────────────────
  const handleJoin = async () => {
    setJoining(true); setLocalError('');
    try {
      const { data } = await axios.put(`/api/rides/${ride._id}/join`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      onJoin(data);
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Failed to join ride.');
    } finally { setJoining(false); }
  };

  const handleLeave = async () => {
    if (!window.confirm('Leave this ride?')) return;
    setLocalError('');
    try {
      const { data } = await axios.put(`/api/rides/${ride._id}/leave`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      onJoin(data); // reuse same callback to update parent state
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Failed to leave ride.');
    }
  };

  const handleRemove = async (userId) => {
    if (!window.confirm('Remove this person from the ride?')) return;
    setLocalError('');
    try {
      const { data } = await axios.put(`/api/rides/${ride._id}/remove/${userId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      onJoin(data);
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Failed to remove member.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this ride?')) return;
    setDeleting(true);
    try {
      await axios.delete(`/api/rides/${ride._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      onDelete(ride._id);
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Failed to delete ride.');
      setDeleting(false);
    }
  };

  // ── Sub-components ────────────────────────────────────────
  const StatusBadge = () => {
    if (ride.status === 'Active') return <span className="badge-active"><span className="w-1.5 h-1.5 rounded-full bg-green-500" />Active</span>;
    if (ride.status === 'Full')   return <span className="badge-full"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />Full</span>;
    return <span className="badge-expired">Expired</span>;
  };

  return (
    <article className="card flex flex-col h-full transition-all duration-200 hover:shadow-md hover:shadow-black/10 hover:-translate-y-0.5 animate-fade-in">

      {/* Header */}
      <div className="p-5 border-b border-cream-400">
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl flex-shrink-0">{VEHICLE_ICONS[ride.vehicleType] || '🚗'}</span>
            <div className="min-w-0">
              <h3 className="font-semibold text-ink-900 text-sm leading-tight truncate">{ride.destination}</h3>
              <p className="text-xs text-ink-500 mt-0.5">{ride.vehicleType}</p>
            </div>
          </div>
          <StatusBadge />
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col gap-4">

        {/* Date / Time */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-cream-200 border border-cream-400 rounded-lg p-3">
            <p className="field-label mb-0.5">Date</p>
            <p className="text-sm font-medium text-ink-900">{formatDate(ride.date)}</p>
          </div>
          <div className="bg-cream-200 border border-cream-400 rounded-lg p-3">
            <p className="field-label mb-0.5">Time</p>
            <p className="text-sm font-medium text-ink-900">{ride.time}</p>
          </div>
        </div>

        {/* Seat bar */}
        <div>
          <div className="flex justify-between text-xs text-ink-500 mb-1.5">
            <span>Seats</span>
            <span>
              <span className="font-semibold text-ink-900">{ride.availableSeats}</span>
              /{ride.totalSeats} available
            </span>
          </div>
          <div className="flex gap-1">
            {[...Array(ride.totalSeats)].map((_, i) => (
              <div
                key={i}
                className={`h-2 flex-1 rounded-full transition-colors ${i < takenSeats ? 'bg-ink-900' : 'bg-cream-400'}`}
              />
            ))}
          </div>
        </div>

        {/* Host */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-ink-900 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-cream-100 text-[10px] font-bold">{ride.hostId?.name?.[0]?.toUpperCase()}</span>
          </div>
          <div className="text-xs text-ink-500">
            <span>Posted by </span>
            <span className="font-medium text-ink-700">{ride.hostId?.name}</span>
            {isHost && <span className="ml-1.5 bg-cream-400 text-ink-700 text-[10px] font-semibold px-1.5 py-0.5 rounded">You</span>}
          </div>
        </div>

        {/* Contact disclosure — visible to all members */}
        {isMember && (
          <div className="bg-cream-200 border border-cream-400 rounded-lg p-3 animate-fade-in">
            <p className="field-label mb-2">Ride group contacts</p>
            <div className="space-y-1.5">
              <p className="text-xs text-ink-700">
                <span className="text-ink-500">Host: </span>{ride.hostId?.name} · {ride.hostId?.phone}
              </p>
              {ride.joiners?.map((j, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <p className="text-xs text-ink-700">
                    <span className="text-ink-500">Joiner {i + 1}: </span>{j.name} · {j.phone}
                  </p>
                  {/* Host-only: remove button per joiner */}
                  {isHost && (
                    <button
                      onClick={() => handleRemove(j._id)}
                      title="Remove from ride"
                      className="flex-shrink-0 w-5 h-5 rounded flex items-center justify-center text-ink-500 hover:bg-red-100 hover:text-red-600 transition-colors text-xs font-bold leading-none"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {localError && (
          <p className="text-xs text-danger bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {localError}
          </p>
        )}
      </div>

      {/* Action footer */}
      <div className="p-5 pt-0">
        {!isAuthenticated ? (
          <Link to="/login" className="btn-secondary w-full justify-center text-xs py-2">Sign in to join</Link>
        ) : isHost ? (
          <button onClick={handleDelete} disabled={deleting} className="btn-danger w-full justify-center">
            {deleting ? 'Deleting…' : 'Delete ride'}
          </button>
        ) : isJoiner ? (
          /* Joiner: can leave */
          <button
            onClick={handleLeave}
            className="w-full text-center py-2 text-xs font-semibold text-red-600 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition-colors"
          >
            Leave ride
          </button>
        ) : (
          /* Guest: can join */
          <button
            id={`join-btn-${ride._id}`}
            onClick={handleJoin}
            disabled={!canJoin || joining}
            className={`w-full justify-center text-xs py-2.5 ${canJoin ? 'btn-primary' : 'btn-secondary opacity-60 cursor-not-allowed'}`}
          >
            {joining
              ? <><span className="w-3 h-3 border-2 border-cream-400 border-t-cream-50 rounded-full animate-spin" /> Joining…</>
              : ride.status === 'Full' ? 'Ride full' : '+ Join ride'}
          </button>
        )}
      </div>
    </article>
  );
}
