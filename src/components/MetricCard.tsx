interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  status?: 'good' | 'warn' | 'bad' | 'neutral';
  sub?: string;
  trend?: number;
  target?: string;
}

const statusConfig = {
  good:    { bg: 'var(--good-bg)',    border: 'var(--good-border)',    text: 'var(--good)',   label: '正常',    dot: '#15803d' },
  warn:    { bg: 'var(--warn-bg)',    border: 'var(--warn-border)',    text: 'var(--warn)',   label: '要確認',  dot: '#b45309' },
  bad:     { bg: 'var(--danger-bg)',  border: 'var(--danger-border)',  text: 'var(--danger)', label: '要改善',  dot: '#dc2626' },
  neutral: { bg: '#ffffff',           border: 'var(--border)',         text: 'var(--text-sub)', label: '',      dot: '#9ca3af' },
};

export default function MetricCard({ label, value, unit, status = 'neutral', sub, trend, target }: MetricCardProps) {
  const cfg = statusConfig[status];
  return (
    <div className="rounded-xl p-4" style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
      {/* ステータスラベル */}
      {status !== 'neutral' && (
        <div className="flex items-center gap-1.5 mb-2">
          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.dot }} />
          <span className="text-xs font-bold" style={{ color: cfg.text }}>{cfg.label}</span>
        </div>
      )}

      {/* ラベル */}
      <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--text-sub)' }}>{label}</div>

      {/* 数字（大きく・太く・見やすく） */}
      <div className="flex items-end gap-1 mb-1">
        <span className="text-3xl font-extrabold leading-none" style={{ color: status === 'neutral' ? 'var(--navy)' : cfg.text }}>
          {value}
        </span>
        {unit && <span className="text-sm font-semibold mb-0.5" style={{ color: 'var(--text-muted)' }}>{unit}</span>}
        {trend !== undefined && (
          <span className="text-xs font-bold mb-0.5 ml-1" style={{ color: trend >= 0 ? 'var(--good)' : 'var(--danger)' }}>
            {trend >= 0 ? `▲${trend}%` : `▼${Math.abs(trend)}%`}
          </span>
        )}
      </div>

      {/* 目標値 */}
      {target && (
        <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>目標: {target}</div>
      )}

      {/* 補足 */}
      {sub && <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sub}</div>}
    </div>
  );
}
