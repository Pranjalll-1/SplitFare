import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import RideCard from './RideCard';
import FilterBar from './FilterBar';

export default function LiveBoard() {
  const [rides, setRides]         = useState([]);
  const [filters, setFilters]     = useState({ destination: '', date: '' });
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  const fetchRides = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = {};
      if (filters.destination) params.destination = filters.destination;
      if (filters.date)        params.date = filters.date;
      const { data } = await axios.get('/api/rides', { params });
      setRides(data);
      setLastRefreshed(new Date());
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load rides. Is the server running?');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchRides(); }, [fetchRides]);
  useEffect(() => {
    const t = setInterval(fetchRides, 30000);
    return () => clearInterval(t);
  }, [fetchRides]);

  const handleJoin   = (updated) => setRides(prev => prev.map(r => r._id === updated._id ? updated : r));
  const handleDelete = (id)      => setRides(prev => prev.filter(r => r._id !== id));
  const clearFilters = ()        => setFilters({ destination: '', date: '' });
  const hasFilters   = filters.destination || filters.date;

  return (
    <div className="min-h-screen bg-cream-200 pt-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="mono-tag mb-1">Campus · Live</p>
            <h1 className="heading-1">Ride Board</h1>
            <p className="body-sm mt-1">
              {rides.length} active ride{rides.length !== 1 ? 's' : ''} ·
              updated {lastRefreshed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchRides}
              disabled={loading}
              className="btn-secondary text-xs py-2"
            >
              {loading ? 'Loading…' : '↻ Refresh'}
            </button>
            <Link to="/post-ride" className="btn-primary text-xs py-2">+ Post a ride</Link>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <FilterBar filters={filters} onChange={setFilters} onClear={clearFilters} />
        </div>

        {/* Error */}
        {error && (
          <div className="card p-6 text-center mb-6 animate-fade-in">
            <p className="text-sm text-danger mb-3">{error}</p>
            <button onClick={fetchRides} className="btn-secondary text-xs">Try again</button>
          </div>
        )}

        {/* Skeleton */}
        {loading && !error && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card p-5 animate-pulse">
                <div className="h-4 bg-cream-400 rounded mb-3 w-3/4" />
                <div className="h-3 bg-cream-400 rounded mb-2 w-1/2 opacity-60" />
                <div className="grid grid-cols-2 gap-2 my-4">
                  <div className="h-14 bg-cream-400 rounded-lg opacity-60" />
                  <div className="h-14 bg-cream-400 rounded-lg opacity-60" />
                </div>
                <div className="h-2 bg-cream-400 rounded-full mb-4" />
                <div className="h-9 bg-cream-400 rounded-lg" />
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && !error && rides.length === 0 && (
          <div className="text-center py-24 animate-fade-in">
            <p className="text-4xl mb-4">🛺</p>
            <h3 className="heading-3 mb-2">
              {hasFilters ? 'No rides match your filters' : 'No active rides right now'}
            </h3>
            <p className="body-sm mb-6">
              {hasFilters ? 'Try adjusting or clearing your filters.' : 'Be the first to post a ride!'}
            </p>
            <div className="flex gap-3 justify-center">
              {hasFilters && <button onClick={clearFilters} className="btn-secondary text-sm">Clear filters</button>}
              <Link to="/post-ride" className="btn-primary text-sm">Post a ride</Link>
            </div>
          </div>
        )}

        {/* Grid */}
        {!loading && rides.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rides.map(ride => (
              <RideCard key={ride._id} ride={ride} onJoin={handleJoin} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
