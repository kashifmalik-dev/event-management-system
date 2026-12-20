import { useState, useEffect } from 'react';
import Modal from '../../common/Modal/Modal';
import { GALLERY_IMAGES, toDateInputValue, toTimeInputValue } from '../../../utils/formatters';
import './EventFormModal.css';

const DEFAULT_FORM = {
  title: '',
  category_id: '',
  description: '',
  location: '',
  event_date: '',
  start_time: '10:00',
  end_time: '12:00',
  capacity: 50,
  status: 'published',
  image_url: '/images/event-technology.jpg',
};

export default function EventFormModal({ isOpen, onClose, categories, initialEvent, onSubmit, submitting }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialEvent) {
      setForm({
        title: initialEvent.title || '',
        category_id: String(initialEvent.category_id || ''),
        description: initialEvent.description || '',
        location: initialEvent.location || '',
        event_date: toDateInputValue(initialEvent.event_date),
        start_time: toTimeInputValue(initialEvent.start_time),
        end_time: toTimeInputValue(initialEvent.end_time),
        capacity: initialEvent.capacity || 50,
        status: initialEvent.status || 'draft',
        image_url: initialEvent.image_url || '/images/event-technology.jpg',
      });
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 3);
      setForm({
        ...DEFAULT_FORM,
        category_id: categories[0] ? String(categories[0].id) : '',
        event_date: tomorrow.toISOString().slice(0, 10),
      });
    }
  }, [isOpen, initialEvent, categories]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      return setError('Event title must be at least 3 characters.');
    }
    if (!form.category_id) {
      return setError('Please select a category.');
    }
    if (form.description.trim().length < 10) {
      return setError('Please provide a description (at least 10 characters).');
    }
    if (form.end_time <= form.start_time) {
      return setError('End time must be after start time.');
    }
    if (Number(form.capacity) < 1) {
      return setError('Capacity must be at least 1.');
    }

    onSubmit({
      ...form,
      category_id: Number(form.category_id),
      capacity: Number(form.capacity),
    });
  };

  const isEditing = Boolean(initialEvent);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Event' : 'Create New Event'}
      subtitle="Fill in the event details, schedule, seat capacity, and cover photo."
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Event Title
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g., Annual Tech Innovation Summit"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Category
            </label>
            <select
              required
              value={form.category_id}
              onChange={(e) => handleChange('category_id', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Capacity (Max Seats)
            </label>
            <input
              type="number"
              min="1"
              required
              value={form.capacity}
              onChange={(e) => handleChange('capacity', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Location / Venue
            </label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="e.g., Main Auditorium, Block B"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Event Date
            </label>
            <input
              type="date"
              required
              value={form.event_date}
              onChange={(e) => handleChange('event_date', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Start Time
              </label>
              <input
                type="time"
                required
                value={form.start_time}
                onChange={(e) => handleChange('start_time', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                End Time
              </label>
              <input
                type="time"
                required
                value={form.end_time}
                onChange={(e) => handleChange('end_time', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Describe the agenda, speakers, and what attendees should expect..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => handleChange('status', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="draft">Draft (Hidden from public)</option>
              <option value="published">Published (Open for registration)</option>
              {isEditing && <option value="completed">Completed</option>}
              {isEditing && <option value="cancelled">Cancelled</option>}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Cover Image URL
            </label>
            <input
              type="text"
              value={form.image_url}
              onChange={(e) => handleChange('image_url', e.target.value)}
              placeholder="/images/event-technology.jpg"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Visual Cover Picker */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">
            Or Pick a Curated Cover Photo
          </p>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {GALLERY_IMAGES.map((img) => {
              const selected = form.image_url === img.url;
              return (
                <button
                  type="button"
                  key={img.url}
                  onClick={() => handleChange('image_url', img.url)}
                  title={img.label}
                  className={`event-form-cover-option relative aspect-video rounded-lg overflow-hidden border-2 transition ${
                    selected ? 'border-amber-600 ring-2 ring-amber-500/30' : 'border-transparent hover:border-slate-300'
                  }`}
                >
                  <img src={img.url} alt={img.label} className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0B1120] hover:bg-slate-800 disabled:opacity-60 transition shadow-sm"
          >
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
