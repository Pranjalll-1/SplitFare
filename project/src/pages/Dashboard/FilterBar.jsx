export default function FilterBar({ filters, onChange, onClear }) {
  const hasFilters = filters.destination || filters.date;

  return (
    <div className="card p-4 flex flex-col sm:flex-row gap-3 items-end">
      <div className="flex-1">
        <label className="field-label">Destination</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500 text-sm select-none">↗</span>
          <input
            id="filter-destination"
            type="text"
            placeholder="e.g. Katpadi, Chennai…"
            value={filters.destination}
            onChange={(e) => onChange({ ...filters, destination: e.target.value })}
            className="field pl-8"
          />
        </div>
      </div>
      <div className="flex-1">
        <label className="field-label">Date</label>
        <input
          id="filter-date"
          type="date"
          value={filters.date}
          onChange={(e) => onChange({ ...filters, date: e.target.value })}
          className="field"
          style={{ colorScheme: 'light' }}
        />
      </div>
      {hasFilters && (
        <button
          onClick={onClear}
          className="btn-ghost text-xs whitespace-nowrap px-3 py-2.5 border border-cream-400 rounded-lg"
        >
          Clear ×
        </button>
      )}
    </div>
  );
}
