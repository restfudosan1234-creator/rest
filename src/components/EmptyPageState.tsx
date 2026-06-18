import { Plus } from 'lucide-react';

interface Action { label: string; onClick: () => void; primary?: boolean; }

interface EmptyPageStateProps {
  title: string;
  description: string;
  actions?: Action[];
  icon?: React.ReactNode;
}

export default function EmptyPageState({ title, description, actions = [], icon }: EmptyPageStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
      {icon && <div className="mb-4 opacity-30">{icon}</div>}
      <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>{title}</h2>
      <p className="text-sm max-w-md leading-relaxed mb-6" style={{ color: 'var(--text-muted)' }}>{description}</p>
      {actions.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-2">
          {actions.map((a, i) => (
            <button
              key={i}
              onClick={a.onClick}
              className="flex items-center gap-1.5 text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
              style={a.primary
                ? { background: 'var(--accent)', color: '#fff' }
                : { background: 'rgba(255,255,255,0.08)', color: 'var(--text-muted)', border: '1px solid var(--border)' }
              }
            >
              {a.primary && <Plus size={14} />}
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
