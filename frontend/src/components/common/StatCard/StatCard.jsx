import './StatCard.css';

export default function StatCard({ label, value, subtitle, icon: Icon, accent = 'slate' }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#5C5852]">{label}</p>
          <p className="font-display text-3xl font-bold text-[#1C1B18] mt-1.5 leading-tight tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-[#8C877E] mt-1.5 truncate">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`stat-card-icon stat-card-icon--${accent}`}>
            <Icon className="h-[18px] w-[18px]" />
          </div>
        )}
      </div>
    </div>
  );
}
