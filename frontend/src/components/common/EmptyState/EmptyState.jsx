import { CalendarX2 } from 'lucide-react';
import './EmptyState.css';

export default function EmptyState({ icon: Icon = CalendarX2, title, description, action }) {
  return (
    <div className="empty-state-container flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-slate-200 bg-white">
      <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 mb-4">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
