import { useState, useEffect, useRef } from 'react';

interface NumInputProps {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  min?: number;
  prefix?: string;
  suffix?: string;
}

/**
 * フォーカス時に初期値 0 を自動クリアする数値入力欄。
 * 保存時に空欄は 0 として扱う。全角数字・カンマを自動変換。
 */
export default function NumInput({ value, onChange, placeholder = '0', className = '', style, min = 0, prefix, suffix }: NumInputProps) {
  const [local, setLocal] = useState(value === 0 ? '' : String(value));
  const prevValue = useRef(value);

  // 外部からvalueが変わった場合だけ同期（ユーザー入力中は干渉しない）
  useEffect(() => {
    if (value !== prevValue.current) {
      setLocal(value === 0 ? '' : String(value));
      prevValue.current = value;
    }
  }, [value]);

  const handleChange = (raw: string) => {
    // 全角→半角変換、カンマ・スペース除去
    const normalized = raw
      .replace(/[０-９]/g, s => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
      .replace(/[,，\s]/g, '');
    // 数字のみ許可
    if (normalized !== '' && !/^\d*$/.test(normalized)) return;
    setLocal(normalized);
    const n = normalized === '' ? 0 : parseInt(normalized, 10);
    if (!isNaN(n) && n >= min) {
      onChange(n);
      prevValue.current = n;
    }
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    // 0のとき空欄に
    if (local === '0' || local === '') {
      setLocal('');
    }
    e.target.select();
  };

  const handleBlur = () => {
    if (local === '') {
      onChange(0);
      prevValue.current = 0;
    }
  };

  const base =
    'w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

  if (prefix || suffix) {
    return (
      <div className="flex items-center rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)', ...style }}>
        {prefix && (
          <span className="px-2 text-xs flex-shrink-0" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', borderRight: '1px solid var(--border)' }}>
            {prefix}
          </span>
        )}
        <input
          type="text"
          inputMode="numeric"
          value={local}
          placeholder={placeholder}
          onChange={e => handleChange(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={`flex-1 px-3 py-2 text-sm focus:outline-none bg-transparent ${className}`}
          style={{ color: 'var(--text)', minWidth: 0 }}
        />
        {suffix && (
          <span className="px-2 text-xs flex-shrink-0" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', borderLeft: '1px solid var(--border)' }}>
            {suffix}
          </span>
        )}
      </div>
    );
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      value={local}
      placeholder={placeholder}
      onChange={e => handleChange(e.target.value)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={`${base} ${className}`}
      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)', ...style }}
    />
  );
}
