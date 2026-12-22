import './StatCard.css';

export default function StatCard({ label, value, subtitle, icon: Icon, accent = 'slate' }) {
  return (
    <div className={`stat-index-tile stat-index-tile--${accent}`}>
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#141311]/12">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#4A4741]">
          {label}
        </p>
        {Icon && (
          <div className="stat-index-icon shrink-0">
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}
      </div>

      <p className="stat-index-value mt-4">{value}</p>

      {subtitle && (
        <p className="font-mono text-[10px] text-[#78736A] mt-2.5 leading-snug tracking-wide">
          {subtitle}
        </p>
      )}
    </div>
  );
}
