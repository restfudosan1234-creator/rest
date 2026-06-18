import { useState } from 'react';
import { Calendar } from 'lucide-react';

export type PeriodType = 'week' | 'month' | 'year' | 'custom';

export interface Period {
  type: PeriodType;
  label: string;
  from: string;
  to: string;
}

interface PeriodSelectorProps {
  value: Period;
  onChange: (p: Period) => void;
  availableWeeks?: string[]; // YYYY-MM-DD of Monday for each available week
}

function getWeekLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const end = new Date(d);
  end.setDate(d.getDate() + 6);
  const fmt = (dt: Date) => `${dt.getMonth() + 1}/${dt.getDate()}`;
  return `${d.getFullYear()}年 ${fmt(d)}〜${fmt(end)}`;
}

function getMonthLabel(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
}

function getYearLabel(dateStr: string): string {
  return `${new Date(dateStr).getFullYear()}年`;
}

export function defaultPeriod(_weeks: string[] = []): Period {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const from = monday.toISOString().slice(0, 10);
  const to = new Date(monday.getTime() + 6 * 86400000).toISOString().slice(0, 10);
  return { type: 'week', label: getWeekLabel(from), from, to };
}

export function filterByPeriod<T extends { week?: string; startDate?: string; createdAt?: string; doDate?: string }>(
  items: T[],
  period: Period,
): T[] {
  if (period.type === 'week' && !period.from) return items;
  return items.filter(item => {
    const date = item.week || item.startDate || item.createdAt || item.doDate || '';
    if (!date) return true;
    return date >= period.from && date <= period.to;
  });
}

export default function PeriodSelector({ value, onChange, availableWeeks = [] }: PeriodSelectorProps) {
  const [showCustom, setShowCustom] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const setWeek = (w: string) => {
    const to = new Date(new Date(w).getTime() + 6 * 86400000).toISOString().slice(0, 10);
    onChange({ type: 'week', label: getWeekLabel(w), from: w, to });
  };

  const setMonth = (w: string) => {
    const d = new Date(w);
    const from = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const to = last.toISOString().slice(0, 10);
    onChange({ type: 'month', label: getMonthLabel(from), from, to });
  };

  const setYear = (w: string) => {
    const y = new Date(w).getFullYear();
    onChange({ type: 'year', label: getYearLabel(w), from: `${y}-01-01`, to: `${y}-12-31` });
  };

  const applyCustom = () => {
    if (!customFrom || !customTo) return;
    onChange({ type: 'custom', label: `${customFrom}〜${customTo}`, from: customFrom, to: customTo });
    setShowCustom(false);
  };

  // Derive unique months and years from available weeks
  const months = [...new Set(availableWeeks.map(w => w.slice(0, 7)))];
  const years = [...new Set(availableWeeks.map(w => w.slice(0, 4)))];

  return (
    <div className="rounded-xl p-4 space-y-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
      <div className="flex items-center gap-2 mb-1">
        <Calendar size={14} style={{ color: 'var(--text-muted)' }} />
        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>分析期間</span>
        <span className="ml-auto text-xs font-semibold text-blue-400">{value.label || '全期間'}</span>
      </div>

      {/* Week tabs */}
      {availableWeeks.length > 0 && (
        <div>
          <div className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>週別</div>
          <div className="flex flex-wrap gap-1.5">
            {availableWeeks.slice(0, 8).map(w => (
              <button
                key={w}
                onClick={() => setWeek(w)}
                className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${value.type === 'week' && value.from === w ? 'bg-blue-600 text-white' : ''}`}
                style={value.type !== 'week' || value.from !== w ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' } : {}}
              >
                {getWeekLabel(w)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Month tabs */}
      {months.length > 0 && (
        <div>
          <div className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>月別</div>
          <div className="flex flex-wrap gap-1.5">
            {months.map(m => {
              const from = `${m}-01`;
              return (
                <button
                  key={m}
                  onClick={() => setMonth(m + '-01')}
                  className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${value.type === 'month' && value.from.startsWith(m) ? 'bg-blue-600 text-white' : ''}`}
                  style={value.type !== 'month' || !value.from.startsWith(m) ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' } : {}}
                >
                  {getMonthLabel(from)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Year tabs */}
      {years.length > 0 && (
        <div>
          <div className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>年別</div>
          <div className="flex flex-wrap gap-1.5">
            {years.map(y => (
              <button
                key={y}
                onClick={() => setYear(`${y}-01-01`)}
                className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${value.type === 'year' && value.from.startsWith(y) ? 'bg-blue-600 text-white' : ''}`}
                style={value.type !== 'year' || !value.from.startsWith(y) ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' } : {}}
              >
                {y}年
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Custom range */}
      <div>
        {!showCustom ? (
          <button
            onClick={() => setShowCustom(true)}
            className="text-xs px-2.5 py-1 rounded-lg"
            style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}
          >
            任意期間を指定
          </button>
        ) : (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>開始</span>
            <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)}
              className="text-xs px-2 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>〜終了</span>
            <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)}
              className="text-xs px-2 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
            <button onClick={applyCustom} className="text-xs px-3 py-1 rounded-lg bg-blue-600 text-white">適用</button>
            <button onClick={() => setShowCustom(false)} className="text-xs" style={{ color: 'var(--text-muted)' }}>キャンセル</button>
          </div>
        )}
      </div>
    </div>
  );
}
