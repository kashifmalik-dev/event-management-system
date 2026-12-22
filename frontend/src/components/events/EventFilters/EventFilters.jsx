import { Search, MapPin, Calendar, RotateCcw } from 'lucide-react';
import './EventFilters.css';

export default function EventFilters({ filters, categories, onChange, onReset }) {
  const hasActiveFilters = filters.search || filters.category !== 'all' || filters.date || filters.location;

  return (
    <div className="event-filters">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <div className="md:col-span-4 relative">
          <Search className="h-4 w-4 text-[#6D827B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Search events, topics..."
            className="field-input w-full pl-10 pr-3 py-2.5"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={filters.category}
            onChange={(e) => onChange({ category: e.target.value })}
            className="field-input w-full px-3 py-2.5"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 relative">
          <Calendar className="h-4 w-4 text-[#6D827B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            value={filters.date}
            onChange={(e) => onChange({ date: e.target.value })}
            className="field-input w-full pl-9 pr-2.5 py-2.5"
          />
        </div>

        <div className="md:col-span-2 relative">
          <MapPin className="h-4 w-4 text-[#6D827B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.location}
            onChange={(e) => onChange({ location: e.target.value })}
            placeholder="Location"
            className="field-input w-full pl-9 pr-3 py-2.5"
          />
        </div>

        <div className="md:col-span-1 flex">
          <button
            type="button"
            onClick={onReset}
            disabled={!hasActiveFilters}
            title="Clear filters"
            className="btn-secondary w-full py-2.5 px-3"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="md:hidden">Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
