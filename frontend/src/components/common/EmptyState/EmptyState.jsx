import { CalendarX2 } from 'lucide-react';
import './EmptyState.css';

export default function EmptyState({ icon: Icon = CalendarX2, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-base font-bold text-[#132A24]">{title}</h3>
      {description && (
        <p className="text-sm text-[#4A635C] mt-1 max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
