import { Search, MapPin, Calendar, RotateCcw } from 'lucide-react';
import './EventFilters.css';

export default function EventFilters({ filters, categories, onChange, onReset }) {
  const hasActiveFilters = filters.search || filters.category !== 'all' || filters.date || filters.location;

  return (
    <div className="query-strip">
      <div className="query-cell">
        <Search className="h-3.5 w-3.5 text-[#D9381E] absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          placeholder="Search title, theme, speaker..."
          className="query-cell-input placeholder-[#78736A]"
        />
      </div>

      <div className="query-cell">
        <select
          value={filters.category}
          onChange={(e) => onChange({ category: e.target.value })}
          className="query-cell-select"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="query-cell">
        <Calendar className="h-3.5 w-3.5 text-[#4A4741] absolute left-3.5 pointer-events-none" />
        <input
          type="date"
          value={filters.date}
          onChange={(e) => onChange({ date: e.target.value })}
          className="query-cell-input font-mono text-xs"
        />
      </div>

      <div className="query-cell">
        <MapPin className="h-3.5 w-3.5 text-[#4A4741] absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={filters.location}
          onChange={(e) => onChange({ location: e.target.value })}
          placeholder="Venue / city..."
          className="query-cell-input placeholder-[#78736A]"
        />
      </div>

      <button
        type="button"
        onClick={onReset}
        disabled={!hasActiveFilters}
        title="Clear all filters"
        className="query-reset-btn"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Reset</span>
      </button>
    </div>
  );
}
