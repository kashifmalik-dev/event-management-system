import { CalendarX2 } from 'lucide-react';
import './EmptyState.css';

export default function EmptyState({ icon: Icon = CalendarX2, title, description, action }) {
  return (
    <div className="empty-drafting-frame">
      <div className="empty-drafting-icon">
        <Icon className="h-5 w-5" />
      </div>
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D9381E] mb-1.5">
        Null Result
      </span>
      <h3 className="font-display text-xl font-bold text-[#141311]">{title}</h3>
      {description && (
        <p className="text-sm text-[#4A4741] mt-1.5 max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
