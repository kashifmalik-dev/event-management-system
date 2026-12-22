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
      subtitle="Add your event schedule, venue details, seat limit, and cover image."
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl bg-[#FAEEF0] border border-[#EBC9CE] px-4 py-3 text-sm text-[#9B2C3B] font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="event-form-label">Event Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g., Annual Tech Innovation Summit"
              className="field-input w-full px-3.5 py-2.5"
            />
          </div>

          <div>
            <label className="event-form-label">Category</label>
            <select
              required
              value={form.category_id}
              onChange={(e) => handleChange('category_id', e.target.value)}
              className="field-input w-full px-3.5 py-2.5"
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
            <label className="event-form-label">Capacity (Max Seats)</label>
            <input
              type="number"
              min="1"
              required
              value={form.capacity}
              onChange={(e) => handleChange('capacity', e.target.value)}
              className="field-input w-full px-3.5 py-2.5 tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="event-form-label">Location / Venue</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="e.g., Main Auditorium, Block B"
              className="field-input w-full px-3.5 py-2.5"
            />
          </div>

          <div>
            <label className="event-form-label">Event Date</label>
            <input
              type="date"
              required
              value={form.event_date}
              onChange={(e) => handleChange('event_date', e.target.value)}
              className="field-input w-full px-3.5 py-2.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="event-form-label">Start Time</label>
              <input
                type="time"
                required
                value={form.start_time}
                onChange={(e) => handleChange('start_time', e.target.value)}
                className="field-input w-full px-3 py-2.5"
              />
            </div>
            <div>
              <label className="event-form-label">End Time</label>
              <input
                type="time"
                required
                value={form.end_time}
                onChange={(e) => handleChange('end_time', e.target.value)}
                className="field-input w-full px-3 py-2.5"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="event-form-label">Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Share the agenda, speakers, and what attendees should expect..."
              className="field-input w-full px-3.5 py-2.5"
            />
          </div>

          <div>
            <label className="event-form-label">Status</label>
            <select
              value={form.status}
              onChange={(e) => handleChange('status', e.target.value)}
              className="field-input w-full px-3.5 py-2.5"
            >
              <option value="draft">Draft (Hidden from public)</option>
              <option value="published">Published (Open for booking)</option>
              {isEditing && <option value="completed">Completed</option>}
              {isEditing && <option value="cancelled">Cancelled</option>}
            </select>
          </div>

          <div>
            <label className="event-form-label">Cover Image URL</label>
            <input
              type="text"
              value={form.image_url}
              onChange={(e) => handleChange('image_url', e.target.value)}
              placeholder="/images/event-technology.jpg"
              className="field-input w-full px-3.5 py-2.5"
            />
          </div>
        </div>

        <div>
          <p className="event-form-label">Or choose a curated cover photo</p>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mt-1.5">
            {GALLERY_IMAGES.map((img) => {
              const selected = form.image_url === img.url;
              return (
                <button
                  type="button"
                  key={img.url}
                  onClick={() => handleChange('image_url', img.url)}
                  title={img.label}
                  className={`event-form-cover ${selected ? 'event-form-cover--selected' : ''}`}
                >
                  <img src={img.url} alt={img.label} className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#D7E0D8]">
          <button type="button" onClick={onClose} className="btn-secondary px-4 py-2.5">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-accent px-5 py-2.5">
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
