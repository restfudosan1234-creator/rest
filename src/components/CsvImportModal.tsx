import { useState, useRef, useCallback } from 'react';
import { X, Upload, CheckCircle, AlertCircle, FileText, FolderOpen } from 'lucide-react';

export interface CsvColumn {
  key: string;
  label: string;
  type: 'string' | 'number' | 'date';
  aliases?: string[];
  required?: boolean;
}

interface Props {
  title: string;
  description?: string;
  columns: CsvColumn[];
  onImport: (rows: Record<string, string | number>[]) => void;
  onClose: () => void;
  exampleCsv?: string;
}

// RFC 4180 準拠 — 引用符内の改行・カンマ・BOMに対応
function parseCSV(text: string): string[][] {
  const t = text.replace(/^﻿/, ''); // BOM除去
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuote = false;

  for (let i = 0; i <= t.length; i++) {
    const ch = t[i];
    if (i === t.length) {
      row.push(cur.trim());
      if (row.some(c => c !== '')) rows.push(row);
      break;
    }
    if (ch === '"') {
      if (inQuote && t[i + 1] === '"') { cur += '"'; i++; }
      else inQuote = !inQuote;
    } else if ((ch === ',' || ch === '\t') && !inQuote) {
      row.push(cur.trim()); cur = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuote) {
      if (ch === '\r' && t[i + 1] === '\n') i++;
      row.push(cur.trim());
      rows.push(row);
      row = []; cur = '';
    } else {
      cur += ch;
    }
  }
  return rows;
}

// 全角記号・スペース・感嘆符を含めて正規化
const norm = (s: string) => s.toLowerCase().replace(/[\s_\-（）()！!　・]/g, '');

function autoDetectMapping(headers: string[], columns: CsvColumn[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  const normedHeaders = headers.map(norm);

  for (const col of columns) {
    const candidates = [col.key, col.label, ...(col.aliases || [])].map(norm).filter(c => c.length >= 2);

    // パス1: 完全一致優先
    let found = -1;
    for (const c of candidates) {
      const idx = normedHeaders.indexOf(c);
      if (idx !== -1) { found = idx; break; }
    }

    // パス2: 部分一致（完全一致が見つからない場合のみ）
    if (found === -1) {
      for (let i = 0; i < normedHeaders.length; i++) {
        const h = normedHeaders[i];
        if (candidates.some(c => h.includes(c) || c.includes(h))) {
          found = i;
          break;
        }
      }
    }

    if (found !== -1) mapping[col.key] = found;
  }
  return mapping;
}

function coerce(val: string, type: CsvColumn['type']): string | number {
  if (type === 'number') {
    const n = parseFloat(val.replace(/[,，¥%]/g, ''));
    return isNaN(n) ? 0 : n;
  }
  return val;
}

export default function CsvImportModal({ title, description, columns, onImport, onClose, exampleCsv }: Props) {
  const [rows, setRows] = useState<Record<string, string | number>[]>([]);
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [headers, setHeaders] = useState<string[]>([]);
  const [parsed, setParsed] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [rawCsv, setRawCsv] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [parseWarnings, setParseWarnings] = useState<string[]>([]);

  const processCsv = useCallback((text: string, name: string) => {
    setError('');
    setParseWarnings([]);
    setRawCsv(text);
    setFileName(name);

    // 空ファイル
    if (!text.trim()) {
      setError('ファイルが空です。データが入っているCSVファイルを選んでください。');
      return;
    }

    let grid: string[][];
    try {
      grid = parseCSV(text);
    } catch {
      setError('ファイルを読み込めませんでした。CSV形式になっているか確認してください。');
      return;
    }

    // ヘッダー行のみ
    if (grid.length < 2) {
      setError('データ行がありません。1行目をヘッダー行、2行目以降にデータを入れてください。');
      return;
    }

    const hdrs = grid[0];
    const dataRows = grid.slice(1).filter(r => r.some(c => c !== ''));

    if (dataRows.length === 0) {
      setError('データが1件も見つかりませんでした。ヘッダー行の下にデータが入っているか確認してください。');
      return;
    }

    const mp = autoDetectMapping(hdrs, columns);
    const matchedCount = Object.keys(mp).length;

    // 1つもカラムがマッチしない
    if (matchedCount === 0) {
      setError(
        `CSVのヘッダー行が認識できませんでした。\n` +
        `このCSVのヘッダー：${hdrs.join('、')}\n` +
        `対応しているカラム名：${columns.map(c => c.label).join('、')}\n\n` +
        `ヘッダー行の列名を上記に合わせるか、インポート後に手動で割り当てることができます。`
      );
      // エラーでも一応プレビューは表示できるようにする
    }

    setHeaders(hdrs);
    setMapping(mp);

    const warnings: string[] = [];
    if (matchedCount < columns.length * 0.5) {
      warnings.push(`${columns.length}項目中 ${matchedCount}項目しか自動認識できませんでした。下の表で手動設定してください。`);
    }

    const result = dataRows.map(row => {
      const obj: Record<string, string | number> = {};
      for (const col of columns) {
        const idx = mp[col.key];
        const raw = idx !== undefined ? (row[idx] ?? '') : '';
        obj[col.key] = coerce(raw, col.type);
      }
      return obj;
    });

    setParseWarnings(warnings);
    setRows(result);
    setParsed(true);
  }, [columns]);

  const handleFile = useCallback((file: File) => {
    setError('');
    if (!file.name.match(/\.(csv|tsv|txt)$/i)) {
      setError(`「${file.name}」は対応していない形式です。\nCSV（.csv）・TSV（.tsv）・テキスト（.txt）ファイルを選んでください。\nExcelの場合は「名前を付けて保存」→「CSV（コンマ区切り）」で保存してください。`);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setError('ファイルの読み込みに失敗しました。ファイルが壊れているか、アクセス権限がない可能性があります。');
    reader.onload = e => processCsv(e.target?.result as string, file.name);
    reader.readAsText(file, 'UTF-8');
  }, [processCsv]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const recalcRows = (newMapping: Record<string, number>) => {
    const grid = parseCSV(rawCsv);
    const dataRows = grid.slice(1).filter(r => r.some(c => c !== ''));
    setRows(dataRows.map(row => {
      const obj: Record<string, string | number> = {};
      for (const col of columns) {
        const idx = newMapping[col.key];
        const raw = idx !== undefined ? (row[idx] ?? '') : '';
        obj[col.key] = coerce(raw, col.type);
      }
      return obj;
    }));
  };

  const handleImport = () => { onImport(rows); onClose(); };

  const unmapped = columns.filter(c => mapping[c.key] === undefined);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[90vh]" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>

        {/* ヘッダー */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 className="font-bold text-base" style={{ color: 'var(--text)' }}>{title}</h2>
            {description && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{description}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100" style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-4">

          {/* ファイル選択エリア */}
          {!parsed && (
            <>
              {/* ドラッグ＆ドロップ / クリックでファイル選択 */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className="cursor-pointer rounded-2xl flex flex-col items-center justify-center gap-3 py-12 px-6 text-center transition-all"
                style={{
                  border: `2px dashed ${dragging ? '#3b82f6' : 'var(--border)'}`,
                  background: dragging ? 'rgba(59,130,246,0.06)' : 'var(--bg)',
                }}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(59,130,246,0.1)' }}>
                  <Upload size={26} className="text-blue-500" />
                </div>
                <div>
                  <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>
                    CSVファイルをここにドラッグ＆ドロップ
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>または</p>
                </div>
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700">
                  <FolderOpen size={15} /> ファイルを選択する
                </button>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>CSV・TSV・TXTファイルに対応</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt"
                  className="hidden"
                  onChange={handleFileInput}
                />
              </div>

              {/* 対応カラム説明 */}
              <div className="rounded-xl p-3 text-xs" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', color: 'var(--text-muted)' }}>
                <p className="font-semibold mb-1.5" style={{ color: 'var(--text)' }}>対応カラム（ヘッダー行で自動認識）</p>
                <div className="flex flex-wrap gap-1.5">
                  {columns.map(c => (
                    <span key={c.key} className="px-2 py-0.5 rounded-full" style={{ background: 'rgba(59,130,246,0.12)', color: '#3b82f6' }}>
                      {c.label}
                    </span>
                  ))}
                </div>
                {exampleCsv && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-blue-500 hover:underline">CSVの形式サンプルを見る</summary>
                    <pre className="mt-2 p-2 rounded-lg text-xs overflow-x-auto whitespace-pre-wrap" style={{ background: 'rgba(0,0,0,0.05)', color: 'var(--text)' }}>{exampleCsv.replace(/&#10;/g, '\n')}</pre>
                  </details>
                )}
              </div>

              {error && (
                <div className="rounded-xl p-4 flex gap-3" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.25)' }}>
                  <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-red-600 whitespace-pre-line">{error}</div>
                </div>
              )}
            </>
          )}

          {/* プレビュー */}
          {parsed && rows.length > 0 && (
            <>
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-green-500" />
                <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{fileName}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">{rows.length}件検出</span>
              </div>

              {parseWarnings.map((w, i) => (
                <div key={i} className="rounded-xl p-3 flex gap-2 text-xs" style={{ background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.3)' }}>
                  <AlertCircle size={14} className="text-yellow-500 flex-shrink-0 mt-0.5" />
                  <span className="text-yellow-700">{w}</span>
                </div>
              ))}
              {unmapped.length > 0 && parseWarnings.length === 0 && (
                <div className="rounded-xl p-3 text-xs" style={{ background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.3)', color: 'var(--text-muted)' }}>
                  <span className="font-semibold text-yellow-600">自動認識できなかった列：</span>
                  {' '}{unmapped.map(c => c.label).join('、')}
                  （下のドロップダウンで手動設定できます）
                </div>
              )}

              {/* カラムマッピング */}
              <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                <table className="w-full text-xs">
                  <thead style={{ background: 'var(--bg)' }}>
                    <tr>
                      <th className="text-left px-3 py-2 font-medium" style={{ color: 'var(--text-muted)' }}>データ項目</th>
                      <th className="text-left px-3 py-2 font-medium" style={{ color: 'var(--text-muted)' }}>CSVのカラム</th>
                      <th className="text-right px-3 py-2 font-medium" style={{ color: 'var(--text-muted)' }}>先頭値</th>
                    </tr>
                  </thead>
                  <tbody>
                    {columns.map((col, i) => {
                      const idx = mapping[col.key];
                      const sampleVal = rows[0]?.[col.key];
                      return (
                        <tr key={col.key} style={{ borderTop: i > 0 ? '1px solid var(--border)' : undefined }}>
                          <td className="px-3 py-2 font-medium" style={{ color: 'var(--text)' }}>{col.label}</td>
                          <td className="px-3 py-2">
                            <select
                              value={idx ?? ''}
                              onChange={e => {
                                const v = e.target.value;
                                const newMap = { ...mapping };
                                if (v === '') delete newMap[col.key];
                                else newMap[col.key] = Number(v);
                                setMapping(newMap);
                                recalcRows(newMap);
                              }}
                              className="rounded-lg px-2 py-1 text-xs focus:outline-none"
                              style={{ background: idx !== undefined ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.08)', border: '1px solid var(--border)', color: 'var(--text)' }}>
                              <option value="">-- 未設定 --</option>
                              {headers.map((h, hi) => <option key={hi} value={hi}>{h}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2 text-right font-mono" style={{ color: 'var(--text-muted)' }}>
                            {sampleVal !== undefined && sampleVal !== '' ? String(sampleVal) : <span className="opacity-30">—</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* データプレビュー */}
              <div>
                <p className="text-xs mb-2 font-medium" style={{ color: 'var(--text-muted)' }}>データプレビュー（先頭3件）</p>
                <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid var(--border)' }}>
                  <table className="text-xs w-max min-w-full">
                    <thead style={{ background: 'var(--bg)' }}>
                      <tr>
                        {columns.filter(c => mapping[c.key] !== undefined).map(c => (
                          <th key={c.key} className="px-3 py-2 text-left font-medium whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>{c.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 3).map((row, ri) => (
                        <tr key={ri} style={{ borderTop: '1px solid var(--border)' }}>
                          {columns.filter(c => mapping[c.key] !== undefined).map(c => (
                            <td key={c.key} className="px-3 py-2 whitespace-nowrap font-mono" style={{ color: 'var(--text)' }}>
                              {String(row[c.key])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* フッター */}
        <div className="px-5 py-4 flex gap-3" style={{ borderTop: '1px solid var(--border)' }}>
          {parsed ? (
            <>
              <button onClick={() => { setParsed(false); setRows([]); setFileName(''); }}
                className="px-4 py-2.5 rounded-xl text-sm" style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                別のファイルを選ぶ
              </button>
              <button onClick={handleImport} disabled={rows.length === 0}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40">
                {rows.length}件をインポートする
              </button>
            </>
          ) : (
            <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm" style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              キャンセル
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
