export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'teal', trend }) {
  const toneMap = {
    teal: 'bg-teal-50 text-teal-700 border-teal-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    rose: 'bg-rose-50 text-rose-700 border-rose-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  };
  const iconTone = toneMap[tone] || toneMap.teal;
  return (
    <div className="bg-white rounded-xl border border-line p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-slate-900 tracking-tight">{value}</span>
            {trend && <span className="text-xs text-slate-500">{trend}</span>}
          </div>
          {subtitle && <p className="mt-2 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${iconTone}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
}
