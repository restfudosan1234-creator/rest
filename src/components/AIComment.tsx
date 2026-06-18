import { useState } from 'react';
import { ChevronDown, ChevronUp, Zap, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface AICommentProps {
  text: string;
  type?: 'info' | 'warning' | 'danger' | 'success';
  title?: string;
  /** 今すぐやること（1〜3個） */
  actions?: string[];
  /** 確認する数字 */
  checkMetrics?: string[];
}

const typeConfig = {
  danger:  { bg: 'var(--danger-bg)',  border: 'var(--danger-border)',  text: 'var(--danger)',  label: '緊急：改善が必要です',    Icon: AlertTriangle },
  warning: { bg: 'var(--warn-bg)',    border: 'var(--warn-border)',    text: 'var(--warn)',    label: '注意：確認してください',  Icon: AlertTriangle },
  success: { bg: 'var(--good-bg)',    border: 'var(--good-border)',    text: 'var(--good)',    label: '正常：良い状態です',       Icon: CheckCircle   },
  info:    { bg: 'var(--info-bg)',    border: 'var(--info-border)',    text: 'var(--info)',    label: 'AIアドバイス',             Icon: Info          },
};

/** テキストを「要点」と「詳細」に自動分割する */
function splitText(text: string): { summary: string; detail: string } {
  // 文を句点・改行で分割
  const sentences = text.split(/。|\n/).map(s => s.trim()).filter(Boolean);
  if (sentences.length <= 2) return { summary: text, detail: '' };
  // 最初の2文を要点、残りを詳細
  const summary = sentences.slice(0, 2).join('。') + '。';
  const detail = sentences.slice(2).join('。') + (text.endsWith('。') ? '。' : '');
  return { summary, detail };
}

export default function AIComment({ text, type = 'info', title, actions, checkMetrics }: AICommentProps) {
  const [expanded, setExpanded] = useState(false);
  const cfg = typeConfig[type];
  const { Icon } = cfg;
  const { summary, detail } = splitText(text);
  const hasDetail = detail.trim().length > 0;

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
      {/* ステータスバー */}
      <div className="flex items-center gap-2 px-4 py-2.5" style={{ borderBottom: `1px solid ${cfg.border}` }}>
        <Icon size={14} style={{ color: cfg.text }} className="flex-shrink-0" />
        <span className="text-xs font-bold" style={{ color: cfg.text }}>{title || cfg.label}</span>
      </div>

      <div className="px-4 py-3 space-y-3">
        {/* 要点（常時表示） */}
        <p className="text-sm font-medium leading-relaxed" style={{ color: 'var(--text)' }}>{summary}</p>

        {/* 今すぐやること */}
        {actions && actions.length > 0 && (
          <div>
            <p className="text-xs font-bold mb-1.5" style={{ color: 'var(--text-sub)' }}>今すぐやること</p>
            <ul className="space-y-1">
              {actions.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--text)' }}>
                  <span className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white mt-0.5"
                    style={{ background: cfg.text }}>{i + 1}</span>
                  {a}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 確認する数字 */}
        {checkMetrics && checkMetrics.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold" style={{ color: 'var(--text-sub)' }}>確認する数字：</span>
            {checkMetrics.map((m, i) => (
              <span key={i} className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: `color-mix(in srgb, ${cfg.text} 10%, transparent)`, color: cfg.text }}>
                {m}
              </span>
            ))}
          </div>
        )}

        {/* 詳細折りたたみ */}
        {hasDetail && (
          <>
            {expanded && (
              <p className="text-sm leading-relaxed pt-1" style={{ color: 'var(--text-sub)', borderTop: `1px solid ${cfg.border}`, paddingTop: '0.75rem' }}>
                {detail}
              </p>
            )}
            <button
              onClick={() => setExpanded(e => !e)}
              className="flex items-center gap-1 text-xs font-semibold"
              style={{ color: cfg.text }}>
              {expanded ? <><ChevronUp size={13} /> 詳細を閉じる</> : <><ChevronDown size={13} /> 詳しく見る</>}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
