import { useState, useRef, useCallback } from 'react';
import {
  Plus, ChevronDown, ChevronRight, Play, ExternalLink,
  CheckCircle2, AlertCircle, XCircle, Clock,
  Trash2, Globe, Camera, MessageCircle, Building2,
  Star, QrCode, DollarSign, FileText, Search, Layers,
  Edit3, Image, PauseCircle, PlayCircle, X, Save, Eye,
  RefreshCw, Wifi, WifiOff, AlertTriangle
} from 'lucide-react';
import type { AppState, RegisteredChannel, ChannelCategoryType, DataInputMethod } from '../types';
import {
  runUrlAnalysis, calcChannelLevel,
  CHANNEL_LABELS, CHANNEL_GROUPS, URL_PLACEHOLDERS,
  MANUAL_NUMBER_FIELDS
} from '../utils/urlAnalysisEngine';
import {
  analyzeUrlOnServer, checkUrlReachable,
  statusLabel, statusColor,
  type ServerFetchResult
} from '../utils/serverApi';

interface Props {
  state: AppState;
  onUpdate: (u: Partial<AppState>) => void;
  onNavigate: (page: string) => void;
}

const GROUP_ICONS: Record<string, React.ReactNode> = {
  'SNS': <Camera size={13} />,
  'ホームページ・LP': <Globe size={13} />,
  '公式LINE': <MessageCircle size={13} />,
  'ポータルサイト': <Building2 size={13} />,
  'Google': <Star size={13} />,
  'チラシ・QR': <QrCode size={13} />,
  '広告': <DollarSign size={13} />,
  'その他': <FileText size={13} />,
};

const METHOD_LABELS: Record<DataInputMethod, string> = {
  url_only: 'URLのみ',
  manual: '手入力',
  screenshot: 'スクショ',
  csv: 'CSV',
  api: '公式連携',
};

const LEVEL_COLORS = ['text-gray-400', 'text-blue-400', 'text-yellow-400', 'text-orange-400', 'text-green-400', 'text-emerald-500'];

function LevelBadge({ level }: { level: number }) {
  return (
    <span className={`text-xs font-bold ${LEVEL_COLORS[level]}`}>
      Lv.{level}
    </span>
  );
}

// ============================================================
// URL取得結果パネル
// ============================================================
function FetchResultPanel({
  result,
  onRetry,
  onScreenshot,
  onManualInput,
  onEdit,
}: {
  result: ServerFetchResult;
  onRetry: () => void;
  onScreenshot: () => void;
  onManualInput: () => void;
  onEdit: () => void;
}) {
  const isSuccess = result.status === 'success' || result.status === 'partial';
  const isFailed = result.status === 'failed' || result.status === 'restricted' || result.status === 'error' || result.status === 'server_offline';

  return (
    <div className="rounded-xl p-4 space-y-3 text-xs" style={{ background: 'var(--bg)', border: `1px solid ${isSuccess ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
      {/* Status header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isSuccess ? <Wifi size={13} className="text-green-400" /> : <WifiOff size={13} className="text-red-400" />}
          <span className={`font-bold ${statusColor(result.status)}`}>
            URL取得状態：{statusLabel(result.status)}
          </span>
        </div>
        {result.fetchedAt && (
          <span style={{ color: 'var(--text-muted)' }}>
            {new Date(result.fetchedAt).toLocaleString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {/* Success: show step-by-step analysis */}
      {isSuccess && (
        <div className="space-y-3">
          {/* STEP 1: 取得できた情報 */}
          {result.obtained && result.obtained.length > 0 && (
            <div className="rounded-lg p-3" style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.15)' }}>
              <div className="font-semibold text-green-400 mb-2">① 取得できた情報</div>
              <div className="flex flex-wrap gap-1.5">
                {result.obtained.map((item, i) => (
                  <span key={i} className="px-2 py-0.5 rounded text-green-400" style={{ background: 'rgba(34,197,94,0.08)' }}>{item}</span>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: 良いところ */}
          {result.strengths && result.strengths.length > 0 && (
            <div className="rounded-lg p-3" style={{ background: 'rgba(34,197,94,0.04)', border: '1px solid rgba(34,197,94,0.1)' }}>
              <div className="font-semibold text-green-400 mb-1.5">② 良いところ</div>
              {result.strengths.map((s, i) => (
                <div key={i} className="flex gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span className="text-green-400 flex-shrink-0">✓</span>{s}
                </div>
              ))}
            </div>
          )}

          {/* STEP 3: 問題点 */}
          {result.issues && result.issues.length > 0 && (
            <div className="rounded-lg p-3" style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)' }}>
              <div className="font-semibold text-red-400 mb-1.5">③ 改善が必要な問題点</div>
              {result.issues.map((issue, i) => (
                <div key={i} className="flex gap-1.5 text-xs mb-1" style={{ color: 'var(--text)' }}>
                  <span className="text-red-400 flex-shrink-0 mt-0.5">⚠</span>{issue}
                </div>
              ))}
            </div>
          )}

          {/* STEP 4: 具体的な改善案 */}
          {result.concreteAction && (
            <div className="rounded-lg p-3" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)' }}>
              <div className="font-semibold text-blue-400 mb-1.5">④ 今すぐ直すこと・確認する数字</div>
              <p className="text-xs leading-relaxed whitespace-pre-line" style={{ color: 'var(--text)' }}>{result.concreteAction}</p>
            </div>
          )}

          {/* Channel note */}
          {result.channelNote && (
            <div className="rounded-lg p-2.5" style={{ background: 'rgba(234,179,8,0.06)', border: '1px solid rgba(234,179,8,0.15)' }}>
              <div className="text-xs text-yellow-400">📌 {result.channelNote}</div>
            </div>
          )}
        </div>
      )}

      {/* Server offline: show startup instructions */}
      {result.status === 'server_offline' && (
        <div className="space-y-3">
          <div className="rounded-lg p-3" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <div className="font-semibold text-red-400 mb-1 flex items-center gap-1.5">
              <WifiOff size={13} />分析サーバーが起動していません
            </div>
            <div style={{ color: 'var(--text-muted)' }} className="mb-2">
              ターミナルで以下のコマンドを実行して分析サーバーを起動してください。
            </div>
            <div className="rounded-lg px-3 py-2 font-mono text-sm text-green-400" style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(34,197,94,0.2)' }}>
              npm run dev:server
            </div>
            <div className="mt-2 text-yellow-400">
              起動後、「もう一度分析する」ボタンを押してください。
            </div>
          </div>
          <div className="space-y-1.5">
            <button onClick={onRetry} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left font-semibold" style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa' }}>
              <RefreshCw size={11} />もう一度分析する
            </button>
            {[
              { label: 'スクショを貼る（サーバー不要）', action: onScreenshot, icon: <Image size={11} /> },
              { label: '数字を手入力する（サーバー不要）', action: onManualInput, icon: <FileText size={11} /> },
              { label: 'URLを修正する', action: onEdit, icon: <Edit3 size={11} /> },
            ].map(({ label, action, icon }) => (
              <button key={label} onClick={action} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-colors" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}>
                <span className="text-blue-400">{icon}</span>{label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Failed: show reason and alternatives */}
      {isFailed && result.status !== 'server_offline' && (
        <div>
          <div className="rounded-lg p-3 mb-3" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
            <div className="font-semibold text-red-400 mb-1">{result.reason}</div>
            {result.detail && <div style={{ color: 'var(--text-muted)' }}>{result.detail}</div>}
            {result.channelNote && (
              <div className="mt-2 text-yellow-400">{result.channelNote}</div>
            )}
          </div>

          <div className="rounded-lg p-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="font-semibold mb-2" style={{ color: 'var(--text)' }}>それでも分析を続けられます</div>
            <div className="space-y-1.5">
              {[
                { label: 'もう一度取得する', action: onRetry, icon: <RefreshCw size={11} /> },
                { label: 'スクショを貼る', action: onScreenshot, icon: <Image size={11} /> },
                { label: '数字を手入力する', action: onManualInput, icon: <FileText size={11} /> },
                { label: 'URLを修正する', action: onEdit, icon: <Edit3 size={11} /> },
              ].map(({ label, action, icon }) => (
                <button key={label} onClick={action} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-colors" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}>
                  <span className="text-blue-400">{icon}</span>{label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Management numbers note */}
      {result.notObtained && result.notObtained.length > 0 && (
        <div>
          <div className="font-semibold mb-1 text-yellow-400">管理画面でしか分からない情報</div>
          <div className="flex flex-wrap gap-1">
            {result.notObtained.map((item, i) => (
              <span key={i} className="px-2 py-0.5 rounded text-yellow-400" style={{ background: 'rgba(234,179,8,0.08)' }}>{item}</span>
            ))}
          </div>
          <p className="mt-1.5" style={{ color: 'var(--text-muted)' }}>
            管理画面のスクショを貼るか、数字を手入力するとAIが成果を判定できます。
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 数字入力フォーム
// ============================================================
function NumberInputForm({
  type,
  initial,
  onSave,
  onCancel,
}: {
  type: ChannelCategoryType;
  initial: Record<string, number>;
  onSave: (nums: Record<string, number>) => void;
  onCancel: () => void;
}) {
  const fields = MANUAL_NUMBER_FIELDS[type] ?? [];
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    fields.forEach(f => { v[f.key] = initial[f.key] != null ? String(initial[f.key]) : ''; });
    return v;
  });

  const handleSave = () => {
    const nums: Record<string, number> = {};
    Object.entries(values).forEach(([k, v]) => {
      const n = parseFloat(v.replace(/,/g, ''));
      if (!isNaN(n)) nums[k] = n;
    });
    onSave(nums);
  };

  if (fields.length === 0) {
    return (
      <div className="p-4 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        このチャネルの手入力フィールドは設定されていません
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        分かる数字だけ入力してください。空欄でも保存できます。
      </p>
      <div className="space-y-3">
        {fields.map(f => (
          <div key={f.key}>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                {f.label} <span className="font-normal text-slate-400">（{f.unit}）</span>
              </label>
              {f.benchmark && (
                <span className="text-xs text-blue-400">{f.benchmark}</span>
              )}
            </div>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                value={values[f.key]}
                onChange={e => setValues(p => ({ ...p, [f.key]: e.target.value }))}
                className="flex-1 rounded-lg px-3 py-2 text-sm"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                placeholder="0"
              />
              <span className="text-xs w-6 flex-shrink-0" style={{ color: 'var(--text-muted)' }}>{f.unit}</span>
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{f.helpText}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2 pt-2">
        <button
          onClick={handleSave}
          className="flex-1 py-2 rounded-lg text-sm font-bold text-white"
          style={{ background: 'var(--accent)' }}>
          この数字で保存する
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-sm"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          キャンセル
        </button>
      </div>
    </div>
  );
}

// ============================================================
// スクショアップロード
// ============================================================
function ScreenshotUploader({
  type,
  onAdd,
  onCancel,
}: {
  type: ChannelCategoryType;
  onAdd: (imageDataUrl: string, nums: Record<string, number>) => void;
  onCancel: () => void;
}) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [step, setStep] = useState<'upload' | 'numbers'>('upload');
  const [nums, setNums] = useState<Record<string, number>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      setImgSrc(e.target?.result as string);
      setStep('numbers');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find(i => i.type.startsWith('image/'));
    if (item) handleFile(item.getAsFile()!);
  }, []);

  const handleSaveNumbers = (savedNums: Record<string, number>) => {
    setNums(savedNums);
    if (imgSrc) onAdd(imgSrc, savedNums);
  };

  return (
    <div className="space-y-4">
      {step === 'upload' && (
        <>
          <div
            ref={dropRef}
            onDrop={handleDrop}
            onDragOver={e => e.preventDefault()}
            onPaste={handlePaste}
            tabIndex={0}
            className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors focus:outline-none"
            style={{ borderColor: 'var(--accent)', background: 'rgba(59,130,246,0.04)' }}
            onClick={() => fileInputRef.current?.click()}
          >
            <Image size={32} className="mx-auto mb-3 text-blue-400" />
            <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text)' }}>
              スクショをここにドラッグ＆ドロップ
            </p>
            <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              または <span className="text-blue-400 underline">クリックしてファイルを選ぶ</span>
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Ctrl+V（Mac: ⌘+V）でクリップボードから貼り付けも可能
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </div>
          <div className="text-xs rounded-lg p-3" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <p className="font-semibold mb-1" style={{ color: 'var(--text)' }}>📱 スマホの場合</p>
            <p style={{ color: 'var(--text-muted)' }}>管理画面のスクショを撮影→このボタンから選択してください</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 py-2.5 rounded-lg text-sm font-bold text-white"
              style={{ background: 'var(--accent)' }}>
              📎 ファイルを選ぶ
            </button>
            <button onClick={onCancel} className="px-4 py-2.5 rounded-lg text-sm" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              キャンセル
            </button>
          </div>
        </>
      )}

      {step === 'numbers' && imgSrc && (
        <div className="space-y-4">
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
            <img src={imgSrc} alt="スクショ" className="w-full max-h-48 object-contain" style={{ background: '#000' }} />
          </div>
          <div className="rounded-lg p-3" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)' }}>
            <p className="text-xs font-semibold text-blue-400 mb-1">📊 スクショの数字を入力してください</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              スクショを見ながら、下の欄に数字を入力してください。
            </p>
          </div>
          <NumberInputForm
            type={type}
            initial={nums}
            onSave={handleSaveNumbers}
            onCancel={() => setStep('upload')}
          />
        </div>
      )}
    </div>
  );
}

// ============================================================
// 登録・編集モーダル（共通）
// ============================================================
interface ChannelFormProps {
  type: ChannelCategoryType;
  initial?: RegisteredChannel;
  onSave: (ch: RegisteredChannel, analyze?: boolean) => void;
  onCancel: () => void;
}

function ChannelForm({ type, initial, onSave, onCancel }: ChannelFormProps) {
  const isEdit = !!initial;
  const [name, setName] = useState(initial?.name ?? CHANNEL_LABELS[type]);
  const [url, setUrl] = useState(initial?.url ?? '');
  const [manageUrl, setManageUrl] = useState(initial?.manageUrl ?? '');
  const [role, setRole] = useState(initial?.role ?? '');
  const [operator, setOperator] = useState(initial?.operator ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [method, setMethod] = useState<DataInputMethod>(initial?.dataMethod ?? 'url_only');
  const [screenshots, setScreenshots] = useState<string[]>(initial?.screenshots ?? []);
  const [manualNumbers, setManualNumbers] = useState<Record<string, number>>(initial?.manualNumbers ?? {});
  const [tab, setTab] = useState<'basic' | 'numbers' | 'screenshot'>('basic');
  const [urlChanged, setUrlChanged] = useState(false);
  const [urlCheckState, setUrlCheckState] = useState<'idle' | 'checking' | 'ok' | 'warn'>('idle');
  const [urlCheckMsg, setUrlCheckMsg] = useState('');

  const checkUrl = async () => {
    if (!url) { setUrlCheckMsg('URLを入力してください'); setUrlCheckState('warn'); return; }
    setUrlCheckState('checking');
    setUrlCheckMsg('URLを確認しています…');
    const result = await checkUrlReachable(url);
    if (result.valid && result.reachable !== false) {
      setUrlCheckState('ok');
      setUrlCheckMsg('URLは正常に確認できました');
    } else if (result.reachable === undefined) {
      setUrlCheckState('ok');
      setUrlCheckMsg('URL形式は正常です（サーバーで詳細確認できます）');
    } else {
      setUrlCheckState('warn');
      setUrlCheckMsg(result.reason ?? 'URLを確認してください');
    }
  };

  const handleSave = (andAnalyze = false) => {
    const level = calcChannelLevel(url, method);
    const urlAnalysis = (url && (andAnalyze || !initial?.urlAnalysis || urlChanged))
      ? runUrlAnalysis(type, url, method)
      : initial?.urlAnalysis;
    const ch: RegisteredChannel = {
      id: initial?.id ?? `ch_${Date.now()}`,
      type,
      name: name || CHANNEL_LABELS[type],
      url,
      manageUrl: manageUrl || undefined,
      role: role || undefined,
      operator: operator || undefined,
      dataMethod: method,
      level,
      urlAnalysis,
      lastAnalyzedAt: andAnalyze || !initial?.lastAnalyzedAt ? new Date().toISOString() : initial.lastAnalyzedAt,
      notes,
      createdAt: initial?.createdAt ?? new Date().toISOString(),
      includeInAnalysis: initial?.includeInAnalysis ?? true,
      screenshots,
      manualNumbers: Object.keys(manualNumbers).length > 0 ? manualNumbers : undefined,
      status: initial?.status ?? 'active',
    };
    onSave(ch, andAnalyze);
  };

  const handleScreenshotAdd = (imgData: string, nums: Record<string, number>) => {
    setScreenshots(p => [...p, imgData]);
    setManualNumbers(p => ({ ...p, ...nums }));
    if (method === 'url_only') setMethod('screenshot');
    setTab('basic');
  };

  const removeScreenshot = (idx: number) => {
    setScreenshots(p => p.filter((_, i) => i !== idx));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-lg rounded-2xl flex flex-col max-h-[90vh]"
        style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0"
          style={{ borderColor: 'var(--border)' }}>
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text)' }}>
              {isEdit ? `編集：${initial?.name}` : `${CHANNEL_LABELS[type]}を登録する`}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              URLを貼るだけで公開ページの自動分析が始まります
            </p>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-white p-1">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
          {[
            { key: 'basic', label: '基本情報' },
            { key: 'numbers', label: `数字入力${Object.keys(manualNumbers).length > 0 ? ' ✓' : ''}` },
            { key: 'screenshot', label: `スクショ${screenshots.length > 0 ? ` (${screenshots.length})` : ''}` },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className="flex-1 py-2.5 text-xs font-semibold transition-colors"
              style={{
                color: tab === t.key ? 'var(--accent)' : 'var(--text-muted)',
                borderBottom: tab === t.key ? '2px solid var(--accent)' : '2px solid transparent',
                background: 'transparent',
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'basic' && (
            <>
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                  このアカウントの名前（任意）
                </label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 text-sm"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                  placeholder={CHANNEL_LABELS[type]}
                />
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  複数登録する場合は分かりやすい名前をつけてください（例：社長個人、売却専用）
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text)' }}>
                  URL <span className="text-blue-400 font-normal">（貼るだけで自動分析します）</span>
                </label>
                <div className="flex gap-2">
                  <input
                    value={url}
                    onChange={e => { setUrl(e.target.value); setUrlChanged(true); setUrlCheckState('idle'); }}
                    className="flex-1 rounded-lg px-3 py-2 text-sm font-mono"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                    placeholder={URL_PLACEHOLDERS[type] ?? 'https://...'}
                  />
                  {url && (
                    <button
                      onClick={checkUrl}
                      disabled={urlCheckState === 'checking'}
                      className="px-3 py-2 rounded-lg text-xs font-semibold flex-shrink-0"
                      style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                      {urlCheckState === 'checking' ? <RefreshCw size={12} className="animate-spin" /> : '確認'}
                    </button>
                  )}
                </div>
                {urlCheckMsg && (
                  <p className={`text-xs mt-1 ${urlCheckState === 'ok' ? 'text-green-400' : urlCheckState === 'warn' ? 'text-yellow-400' : ''}`}>
                    {urlCheckMsg}
                  </p>
                )}
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  分析したいページのURLを貼ってください。
                  InstagramならプロフィールURL、ホームページならトップページのURLです。
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                  管理画面URL（任意）
                </label>
                <input
                  value={manageUrl}
                  onChange={e => setManageUrl(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 text-sm font-mono"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                  placeholder="https://... （数字を見る管理画面のURLを貼ってください）"
                />
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  分からなければ空欄で大丈夫です。あとから追加できます。
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                    役割・用途
                  </label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 text-sm"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: role ? 'var(--text)' : 'var(--text-muted)' }}>
                    <option value="">選択してください</option>
                    {['会社公式', '社長個人', '売却相談', '相続相談', '空き家相談', '購入相談', 'リノベーション', '賃貸', '投資', 'オーナー', '採用', '紹介キャンペーン', 'その他'].map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                    担当者名
                  </label>
                  <input
                    value={operator}
                    onChange={e => setOperator(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 text-sm"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                    placeholder="山田"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>
                  数字の入れ方を選んでください（後から変更できます）
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { m: 'url_only' as DataInputMethod, title: 'まずはURLだけで分析する', desc: '一番簡単。URLを貼るだけで公開ページを自動分析します', lv: 1 },
                    { m: 'manual' as DataInputMethod, title: '管理画面の数字を手入力する', desc: 'リーチ数や問い合わせ数などを自分で入力します', lv: 2 },
                    { m: 'screenshot' as DataInputMethod, title: 'スクショを貼る', desc: '管理画面のスクショを撮って貼るだけ', lv: 3 },
                    { m: 'csv' as DataInputMethod, title: 'CSVでまとめて入れる', desc: '管理画面からCSVをダウンロードして使います', lv: 3 },
                    { m: 'api' as DataInputMethod, title: '自動でつなぐ（公式連携）', desc: '一度設定すれば自動でデータが入ってきます', lv: 4 },
                  ].map(({ m, title, desc, lv }) => (
                    <button
                      key={m}
                      onClick={() => setMethod(m)}
                      className={`text-left px-4 py-3 rounded-xl border-2 transition-colors ${method === m ? 'border-blue-500' : 'border-transparent'}`}
                      style={{ background: method === m ? 'rgba(59,130,246,0.08)' : 'var(--bg)' }}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold" style={{ color: method === m ? 'var(--accent)' : 'var(--text)' }}>
                          {title}
                        </span>
                        <span className={`text-xs font-bold ${LEVEL_COLORS[lv]}`}>Lv.{lv}</span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                  メモ・備考（任意）
                </label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg px-3 py-2 text-sm resize-none"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                  placeholder="例：月末にスクショを追加する、広告費は別途入力"
                />
              </div>
            </>
          )}

          {tab === 'numbers' && (
            <NumberInputForm
              type={type}
              initial={manualNumbers}
              onSave={nums => { setManualNumbers(nums); if (method === 'url_only') setMethod('manual'); setTab('basic'); }}
              onCancel={() => setTab('basic')}
            />
          )}

          {tab === 'screenshot' && (
            <>
              {screenshots.length > 0 && (
                <div className="space-y-2 mb-4">
                  <p className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                    登録済みスクショ（{screenshots.length}枚）
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {screenshots.map((s, i) => (
                      <div key={i} className="relative group">
                        <img src={s} alt={`スクショ${i + 1}`} className="w-full h-20 object-cover rounded-lg" style={{ border: '1px solid var(--border)' }} />
                        <button
                          onClick={() => removeScreenshot(i)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <ScreenshotUploader
                type={type}
                onAdd={handleScreenshotAdd}
                onCancel={() => setTab('basic')}
              />
            </>
          )}
        </div>

        {/* Footer */}
        {tab === 'basic' && (
          <div className="px-5 py-4 border-t flex gap-2 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
            <button
              onClick={() => handleSave(true)}
              className="flex-1 py-2.5 rounded-lg text-sm font-bold text-white flex items-center justify-center gap-2"
              style={{ background: 'var(--accent)' }}>
              <Play size={14} />{url ? '保存して自動分析する' : '保存する（URLなし）'}
            </button>
            <button
              onClick={() => handleSave(false)}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-1.5"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              <Save size={13} />保存のみ
            </button>
            {manageUrl && (
              <a href={manageUrl} target="_blank" rel="noopener noreferrer"
                className="px-3 py-2.5 rounded-lg text-sm flex items-center gap-1"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <ExternalLink size={13} />管理画面
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// 分析結果パネル（判定カード先頭・詳細折りたたみ）
// ============================================================
function AnalysisPanel({
  ch,
  onClose,
  onRetryFetch,
  onScreenshot,
  onManualInput,
  onEdit,
}: {
  ch: RegisteredChannel;
  onClose: () => void;
  onRetryFetch: () => void;
  onScreenshot: () => void;
  onManualInput: () => void;
  onEdit: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const ua = ch.urlAnalysis;
  const sr = ch.serverFetchResult as ServerFetchResult | undefined;
  const hasNumbers = ch.manualNumbers && Object.keys(ch.manualNumbers).length > 0;
  const fields = MANUAL_NUMBER_FIELDS[ch.type] ?? [];

  // ── 判定を決定 ─────────────────────────────────────────
  const issues = sr?.issues ?? ua?.warnPoints ?? [];
  const topIssue = sr?.topIssue ?? issues[0] ?? null;
  const concreteAction = sr?.concreteAction ?? (ua?.nextActions[0] ? `今すぐ実行：${ua.nextActions[0]}` : null);
  const strengths = sr?.strengths ?? ua?.goodPoints ?? [];
  const missingNums = sr?.notObtained ?? ua?.missingNumbers ?? [];
  const verdict = !sr ? 'check' : (sr.status === 'success' || sr.status === 'partial') && issues.length === 0 ? 'good' : issues.length > 0 ? 'bad' : 'check';
  const verdictConfig = {
    good: { label: '問題なし', color: 'text-green-400', bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.25)', icon: '🟢' },
    bad: { label: '改善が必要です', color: 'text-red-400', bg: 'rgba(239,68,68,0.06)', border: 'rgba(239,68,68,0.25)', icon: '🔴' },
    check: { label: '確認が必要です', color: 'text-yellow-400', bg: 'rgba(234,179,8,0.06)', border: 'rgba(234,179,8,0.2)', icon: '🟡' },
  }[verdict];

  // 円のマーケティング: 次にお客様が見るチャネル
  const nextChannelHints: Record<string, string[]> = {
    instagram: ['ホームページ', 'Google口コミ', 'LINE'],
    youtube: ['ホームページ', 'LINE', 'Instagram'],
    homepage: ['LINE', 'Google口コミ', 'Instagram', 'ポータルサイト'],
    line_official: ['ホームページ', '問い合わせフォーム'],
    suumo: ['ホームページ', 'Google口コミ', 'Instagram'],
    homes: ['ホームページ', 'Google口コミ', 'Instagram'],
    google_biz: ['ホームページ', 'Instagram', 'ポータルサイト'],
    flyer: ['QRコード先LP', 'LINE', 'ホームページ'],
  };
  const nextChannels = nextChannelHints[ch.type] ?? ['LINE', 'ホームページ'];

  return (
    <div className="mt-3 rounded-xl text-xs overflow-hidden"
      style={{ border: `1px solid ${verdictConfig.border}`, background: verdictConfig.bg }}>

      {/* ── 判定カード（常に表示） ── */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base">{verdictConfig.icon}</span>
            <span className={`font-bold text-sm ${verdictConfig.color}`}>判定：{verdictConfig.label}</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white px-2 py-1 rounded text-xs">閉じる</button>
        </div>

        {/* 一番の問題 */}
        {topIssue && (
          <div className="rounded-lg p-3" style={{ background: 'rgba(0,0,0,0.15)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <div className="text-red-400 font-semibold mb-1">⚠ 一番の問題</div>
            <p style={{ color: 'var(--text)' }}>{topIssue.slice(0, 120)}{topIssue.length > 120 ? '…' : ''}</p>
          </div>
        )}

        {/* 今すぐ直すこと */}
        {concreteAction && (
          <div className="rounded-lg p-3" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
            <div className="text-blue-400 font-semibold mb-1">→ 今すぐ直すこと</div>
            <p className="text-blue-200 leading-relaxed whitespace-pre-line" style={{ fontSize: 11 }}>{concreteAction.slice(0, 200)}{concreteAction.length > 200 ? '…' : ''}</p>
          </div>
        )}

        {/* 確認する数字 */}
        {missingNums.length > 0 && (
          <div>
            <div className="font-semibold mb-1.5 text-yellow-400">確認する数字</div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {missingNums.slice(0, 5).map((n, i) => (
                <span key={i} className="px-2 py-0.5 rounded text-yellow-400" style={{ background: 'rgba(234,179,8,0.1)' }}>{n}</span>
              ))}
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={onScreenshot} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-white" style={{ background: 'var(--accent)', fontSize: 11 }}>
                <Image size={10} />スクショを貼る
              </button>
              <button onClick={onManualInput} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 11 }}>
                <FileText size={10} />手入力する
              </button>
            </div>
          </div>
        )}

        {/* サーバー未取得の場合 */}
        {!sr && ch.url && (
          <div className="rounded-lg p-2.5" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.15)' }}>
            <p className="text-blue-400">「再分析」ボタンを押してURLを自動取得すると、より詳しい判定ができます。</p>
          </div>
        )}
        {sr && (sr.status === 'failed' || sr.status === 'restricted' || sr.status === 'server_offline') && (
          <FetchResultPanel result={sr} onRetry={onRetryFetch} onScreenshot={onScreenshot} onManualInput={onManualInput} onEdit={onEdit} />
        )}

        {/* 円のマーケティング */}
        <div className="rounded-lg p-2.5" style={{ background: 'rgba(0,0,0,0.1)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>お客様は次にどこを見る？</div>
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-blue-300 font-bold text-xs">{CHANNEL_LABELS[ch.type]}</span>
            <span className="text-slate-500">→</span>
            {nextChannels.map((c, i) => (
              <span key={i} className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>{c}</span>
            ))}
          </div>
          <p className="mt-1.5" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
            このチャネルから次に進む導線があるか確認してください
          </p>
        </div>

        {/* ボタン行 */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setExpanded(v => !v)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs"
            style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            {expanded ? '▲ 簡略表示' : '▼ 詳しく見る'}
          </button>
          {ch.url && (
            <button onClick={onRetryFetch} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-blue-400"
              style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
              <RefreshCw size={10} />再分析
            </button>
          )}
        </div>
      </div>

      {/* ── 詳細（展開時のみ） ── */}
      {expanded && (
        <div className="border-t p-4 space-y-3" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>

          {/* URL取得結果（成功/部分成功の場合） */}
          {sr && (sr.status === 'success' || sr.status === 'partial') && (
            <FetchResultPanel result={sr} onRetry={onRetryFetch} onScreenshot={onScreenshot} onManualInput={onManualInput} onEdit={onEdit} />
          )}

          {/* 良いところ */}
          {strengths.length > 0 && (
            <div>
              <div className="font-semibold mb-1 text-green-400">✓ 良いところ</div>
              {strengths.map((p, i) => (
                <div key={i} className="flex gap-1.5 mb-0.5" style={{ color: 'var(--text-muted)' }}>
                  <span className="text-green-400 flex-shrink-0">•</span>{p}
                </div>
              ))}
            </div>
          )}

          {/* 全問題点 */}
          {issues.length > 1 && (
            <div>
              <div className="font-semibold mb-1 text-red-400">⚠ 全ての改善ポイント</div>
              {issues.map((issue, i) => (
                <div key={i} className="flex gap-1.5 mb-1" style={{ color: 'var(--text)' }}>
                  <span className="text-red-400 flex-shrink-0 mt-0.5">{i + 1}.</span>{issue}
                </div>
              ))}
            </div>
          )}

          {/* 登録済み数字 */}
          {hasNumbers && (
            <div className="rounded-lg p-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="font-semibold mb-2" style={{ color: 'var(--text)' }}>📊 登録済みの数字</div>
              <div className="space-y-1.5">
                {fields.filter(f => ch.manualNumbers?.[f.key] != null).map(f => (
                  <div key={f.key} className="flex items-center justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>{f.label}</span>
                    <span className="font-bold text-green-400">{ch.manualNumbers![f.key].toLocaleString()} {f.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* チェックリスト */}
          {ua && ua.contentChecklist.length > 0 && (
            <div>
              <div className="font-semibold mb-1.5" style={{ color: 'var(--text)' }}>📋 お客様目線チェックリスト</div>
              {ua.contentChecklist.filter(i => i.importance === 'critical').map((item, i) => (
                <div key={i} className="flex gap-1.5 mb-1">
                  <span className="text-red-400 flex-shrink-0 mt-0.5">□</span>
                  <span style={{ color: 'var(--text)' }}>{item.item}</span>
                </div>
              ))}
              {ua.contentChecklist.filter(i => i.importance === 'high').map((item, i) => (
                <div key={i} className="flex gap-1.5 mb-1">
                  <span className="text-yellow-400 flex-shrink-0 mt-0.5">□</span>
                  <span style={{ color: 'var(--text-muted)' }}>{item.item}</span>
                </div>
              ))}
            </div>
          )}

          {/* 次にやること */}
          {ua && ua.nextActions.length > 0 && (
            <div>
              <div className="font-semibold mb-1" style={{ color: 'var(--text)' }}>📌 次にやること（優先順）</div>
              <ol className="space-y-1">
                {ua.nextActions.map((a, i) => (
                  <li key={i} className="flex gap-2" style={{ color: 'var(--text-muted)' }}>
                    <span className="text-blue-400 font-bold flex-shrink-0">{i + 1}.</span>{a}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// チャネルカード（登録済み）
// ============================================================
function ChannelCard({
  ch,
  onEdit,
  onDelete,
  onReanalyze,
  onTogglePause,
  isAnalyzing,
}: {
  ch: RegisteredChannel;
  onEdit: () => void;
  onDelete: () => void;
  onReanalyze: () => void;
  onTogglePause: () => void;
  isAnalyzing: boolean;
}) {
  const [showAnalysis, setShowAnalysis] = useState(false);
  const isPaused = ch.status === 'paused';
  const serverResult = ch.serverFetchResult as ServerFetchResult | undefined;

  const fetchStatus = serverResult?.status;
  const fetchIcon = !serverResult ? null :
    fetchStatus === 'success' ? <Wifi size={10} className="text-green-400" /> :
    fetchStatus === 'partial' ? <Wifi size={10} className="text-yellow-400" /> :
    <WifiOff size={10} className="text-red-400" />;

  return (
    <div className={`rounded-xl p-4 space-y-2 transition-opacity ${isPaused ? 'opacity-50' : ''}`}
      style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
      <div className="flex items-start gap-3">
        {/* Status icon */}
        <div className="mt-0.5 flex-shrink-0">
          {isAnalyzing ? <RefreshCw size={14} className="text-blue-400 animate-spin" /> :
            isPaused ? <PauseCircle size={14} className="text-gray-400" /> :
            ch.level === 0 ? <XCircle size={14} className="text-gray-400" /> :
            ch.level === 1 ? <Clock size={14} className="text-blue-400" /> :
            ch.level >= 4 ? <CheckCircle2 size={14} className="text-green-400" /> :
            <AlertCircle size={14} className="text-yellow-400" />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{ch.name}</span>
            {ch.role && (
              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                {ch.role}
              </span>
            )}
            <LevelBadge level={ch.level} />
            {isPaused && <span className="text-xs text-gray-400">停止中</span>}
            {isAnalyzing && <span className="text-xs text-blue-400">取得中…</span>}
          </div>

          {ch.url && (
            <a href={ch.url} target="_blank" rel="noopener noreferrer"
              className="text-xs text-blue-400 hover:underline flex items-center gap-1 mt-0.5 truncate max-w-xs">
              <ExternalLink size={9} />{ch.url}
            </a>
          )}

          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              {METHOD_LABELS[ch.dataMethod]}
            </span>
            {fetchIcon && serverResult && (
              <span className={`text-xs flex items-center gap-1 px-1.5 py-0.5 rounded ${statusColor(serverResult.status)}`}
                style={{ background: 'rgba(0,0,0,0.15)' }}>
                {fetchIcon}{statusLabel(serverResult.status)}
              </span>
            )}
            {ch.screenshots && ch.screenshots.length > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded text-blue-400" style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}>
                📷 スクショ{ch.screenshots.length}枚
              </span>
            )}
            {ch.manualNumbers && Object.keys(ch.manualNumbers).length > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded text-green-400" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)' }}>
                📊 数字あり
              </span>
            )}
            {ch.lastAnalyzedAt && (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                分析: {new Date(ch.lastAnalyzedAt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-1 flex-shrink-0 flex-wrap justify-end">
          {ch.urlAnalysis && (
            <button onClick={() => setShowAnalysis(v => !v)}
              className={`text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors ${showAnalysis ? 'text-white' : ''}`}
              style={{ background: showAnalysis ? 'var(--accent)' : 'var(--bg)', color: showAnalysis ? 'white' : 'var(--text-muted)', border: '1px solid var(--border)' }}>
              <Eye size={11} />分析
            </button>
          )}
          <button onClick={onEdit}
            className="text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
            style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
            <Edit3 size={11} />編集
          </button>
          {ch.url && (
            <button onClick={onReanalyze}
              disabled={isAnalyzing}
              className="text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors disabled:opacity-50"
              style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              {isAnalyzing ? <RefreshCw size={11} className="animate-spin" /> : <Play size={11} />}
              {isAnalyzing ? '取得中' : '再分析'}
            </button>
          )}
          {ch.manageUrl && (
            <a href={ch.manageUrl} target="_blank" rel="noopener noreferrer"
              className="text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
              style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              <ExternalLink size={11} />管理画面
            </a>
          )}
          <button onClick={onTogglePause}
            className="text-xs px-2 py-1.5 rounded-lg transition-colors"
            style={{ background: 'var(--bg)', color: isPaused ? 'var(--success)' : 'var(--text-muted)', border: '1px solid var(--border)' }}
            title={isPaused ? '再開する' : '停止する'}>
            {isPaused ? <PlayCircle size={11} /> : <PauseCircle size={11} />}
          </button>
          <button onClick={onDelete}
            className="text-xs px-2 py-1.5 rounded-lg transition-colors"
            style={{ background: 'var(--bg)', color: 'var(--danger)', border: '1px solid var(--border)' }}
            title="削除する">
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {showAnalysis && ch.urlAnalysis && (
        <AnalysisPanel
          ch={ch}
          onClose={() => setShowAnalysis(false)}
          onRetryFetch={onReanalyze}
          onScreenshot={() => { setShowAnalysis(false); onEdit(); }}
          onManualInput={() => { setShowAnalysis(false); onEdit(); }}
          onEdit={onEdit}
        />
      )}
    </div>
  );
}

// ============================================================
// メインページ
// ============================================================
export default function ChannelStatus({ state, onUpdate, onNavigate }: Props) {
  const [formType, setFormType] = useState<{ type: ChannelCategoryType; editId?: string; initialTab?: 'basic' | 'numbers' | 'screenshot' } | null>(null);
  const [expandedGroup, setExpandedGroup] = useState<string | null>('SNS');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());

  const channels = state.registeredChannels ?? [];

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const doServerAnalyze = async (ch: RegisteredChannel): Promise<RegisteredChannel> => {
    if (!ch.url) return ch;
    setAnalyzingIds(prev => new Set(prev).add(ch.id));
    try {
      const serverResult = await analyzeUrlOnServer(ch.url, ch.type);
      const urlAnalysis = runUrlAnalysis(ch.type, ch.url, ch.dataMethod);
      return {
        ...ch,
        urlAnalysis,
        serverFetchResult: serverResult,
        lastAnalyzedAt: new Date().toISOString(),
        level: calcChannelLevel(ch.url, ch.dataMethod),
      };
    } finally {
      setAnalyzingIds(prev => { const s = new Set(prev); s.delete(ch.id); return s; });
    }
  };

  const saveChannel = async (ch: RegisteredChannel, analyze = false) => {
    const exists = channels.find(c => c.id === ch.id);
    let finalCh = ch;

    if (analyze && ch.url) {
      showToast('URLの自動取得を開始しています…', 'info');
      finalCh = await doServerAnalyze(ch);
      const sr = finalCh.serverFetchResult as ServerFetchResult | undefined;
      if (sr?.status === 'success') {
        showToast(`「${ch.name}」を登録し、URL取得に成功しました`);
      } else if (sr?.status === 'partial') {
        showToast(`「${ch.name}」を登録しました。一部情報のみ取得できました`);
      } else {
        showToast(`「${ch.name}」を登録しました。URL取得できませんでしたが、スクショや手入力で続けられます`, 'info');
      }
    } else if (exists) {
      showToast(`「${ch.name}」を更新しました`);
    } else {
      showToast(`「${ch.name}」を登録しました。「分析」ボタンでURL自動取得を試してください`);
    }

    const updated = exists ? channels.map(c => c.id === ch.id ? finalCh : c) : [...channels, finalCh];
    onUpdate({ registeredChannels: updated });
    setFormType(null);
  };

  const deleteChannel = (id: string) => {
    const ch = channels.find(c => c.id === id);
    onUpdate({ registeredChannels: channels.filter(c => c.id !== id) });
    setDeleteConfirm(null);
    showToast(`「${ch?.name ?? 'チャネル'}」を削除しました`, 'error');
  };

  const reanalyzeChannel = async (id: string) => {
    const ch = channels.find(c => c.id === id);
    if (!ch || !ch.url) { showToast('URLが登録されていません', 'error'); return; }
    showToast('URLの自動取得を開始しています…', 'info');
    const updated_ch = await doServerAnalyze(ch);
    const sr = updated_ch.serverFetchResult as ServerFetchResult | undefined;
    const updated = channels.map(c => c.id === id ? updated_ch : c);
    onUpdate({ registeredChannels: updated });
    if (sr?.status === 'success') {
      showToast('URL取得と分析が完了しました');
    } else if (sr?.status === 'partial') {
      showToast('一部取得成功。スクショや手入力で分析を補完できます');
    } else {
      showToast(`取得に問題がありました: ${sr?.reason ?? '不明'}`, 'info');
    }
  };

  const togglePause = (id: string) => {
    const updated = channels.map(c => {
      if (c.id !== id) return c;
      const next: 'active' | 'paused' = c.status === 'paused' ? 'active' : 'paused';
      return { ...c, status: next };
    });
    onUpdate({ registeredChannels: updated });
    const ch = channels.find(c => c.id === id);
    showToast(ch?.status === 'paused' ? `「${ch?.name}」を再開しました` : `「${ch?.name}」を停止しました`);
  };

  const bulkAnalyze = async () => {
    const active = channels.filter(c => c.status !== 'paused' && c.url);
    if (active.length === 0) {
      showToast('分析できるチャネルがありません。URLを登録してください', 'error');
      return;
    }
    showToast(`${active.length}件のURL自動取得を開始しています…`, 'info');

    // Analyze one by one to avoid rate limits
    let successCount = 0;
    const updatedChannels = [...channels];
    for (const ch of active) {
      const result = await doServerAnalyze(ch);
      const sr = result.serverFetchResult as ServerFetchResult | undefined;
      if (sr?.status === 'success' || sr?.status === 'partial') successCount++;
      const idx = updatedChannels.findIndex(c => c.id === ch.id);
      if (idx >= 0) updatedChannels[idx] = result;
      onUpdate({ registeredChannels: [...updatedChannels] });
    }

    showToast(`${successCount}件成功・${active.length - successCount}件取得困難。分析ダッシュボードで詳細を確認できます`);
    onNavigate('analysis');
  };

  const totalRegistered = channels.length;

  const hasData = channels.filter(c => c.level >= 2 && c.status !== 'paused').length;
  const fetchSucceeded = channels.filter(c => {
    const sr = c.serverFetchResult as ServerFetchResult | undefined;
    return sr?.status === 'success' || sr?.status === 'partial';
  }).length;

  const editingChannel = formType?.editId ? channels.find(c => c.id === formType.editId) : undefined;
  const filteredChannels = searchQuery.length >= 1
    ? channels.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        CHANNEL_LABELS[c.type].includes(searchQuery) ||
        c.url.includes(searchQuery) ||
        (c.role ?? '').includes(searchQuery)
      )
    : null;

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg transition-all flex items-center gap-2`}
          style={{ background: toast.type === 'success' ? 'var(--success)' : toast.type === 'error' ? 'var(--danger)' : 'var(--accent)', color: 'white' }}>
          {toast.type === 'info' && <RefreshCw size={14} className="animate-spin" />}
          {toast.msg}
        </div>
      )}

      {/* ── ヒーローセクション：登録の流れ + 7カテゴリボタン ── */}
      <div className="rounded-2xl p-5 space-y-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>チャネル分析の入口</h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              URLを貼るだけで、お客様目線の自動分析ができます
            </p>
          </div>
          {totalRegistered > 0 && (
            <button onClick={bulkAnalyze}
              disabled={analyzingIds.size > 0}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-white flex-shrink-0 disabled:opacity-50"
              style={{ background: 'var(--accent)' }}>
              {analyzingIds.size > 0 ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
              {analyzingIds.size > 0 ? '分析中…' : '登録済みを一括分析'}
            </button>
          )}
        </div>

        {/* 分析の流れ */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {[
            { n: 1, label: 'URLを貼る' },
            { n: 2, label: '自動分析' },
            { n: 3, label: '数字を入力' },
            { n: 4, label: '改善案を確認' },
            { n: 5, label: 'PDCAを追加' },
          ].map((step, i, arr) => (
            <div key={step.n} className="flex items-center gap-1 flex-shrink-0">
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <span className="w-4 h-4 rounded-full text-white flex items-center justify-center font-bold flex-shrink-0" style={{ background: 'var(--accent)', fontSize: 9 }}>{step.n}</span>
                <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>{step.label}</span>
              </div>
              {i < arr.length - 1 && <span className="text-slate-600 text-xs">→</span>}
            </div>
          ))}
        </div>

        {/* 7カテゴリ大ボタン */}
        <div>
          <p className="text-xs font-semibold mb-2.5" style={{ color: 'var(--text-muted)' }}>登録するチャネルを選んでください</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { types: ['instagram', 'youtube', 'tiktok', 'x', 'facebook'] as ChannelCategoryType[], label: 'SNS', icon: <Camera size={16} />, color: '#e1306c', bg: 'rgba(225,48,108,0.1)', border: 'rgba(225,48,108,0.25)' },
              { types: ['homepage', 'lp'] as ChannelCategoryType[], label: 'HP・LP', icon: <Globe size={16} />, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.25)' } as const,
              { types: ['line_official'] as ChannelCategoryType[], label: '公式LINE', icon: <MessageCircle size={16} />, color: '#06c755', bg: 'rgba(6,199,85,0.1)', border: 'rgba(6,199,85,0.25)' },
              { types: ['suumo', 'homes', 'athome', 'rehouse'] as ChannelCategoryType[], label: 'ポータル', icon: <Building2 size={16} />, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)' },
              { types: ['google_biz', 'google_analytics', 'google_ads'] as ChannelCategoryType[], label: 'Google', icon: <Star size={16} />, color: '#4285f4', bg: 'rgba(66,133,244,0.1)', border: 'rgba(66,133,244,0.25)' },
              { types: ['qr_flyer'] as ChannelCategoryType[], label: 'チラシ・QR', icon: <QrCode size={16} />, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', border: 'rgba(139,92,246,0.25)' },
              { types: ['ad_account'] as ChannelCategoryType[], label: '広告', icon: <DollarSign size={16} />, color: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)' },
            ].map(cat => {
              const registered = channels.filter(c => cat.types.includes(c.type)).length;
              const firstType = cat.types.find(t => CHANNEL_GROUPS.some(g => g.types.includes(t))) ?? cat.types[0];
              return (
                <button key={cat.label}
                  onClick={() => {
                    setExpandedGroup(CHANNEL_GROUPS.find(g => g.types.some(t => cat.types.includes(t)))?.label ?? null);
                    setFormType({ type: firstType });
                  }}
                  className="flex items-center gap-2.5 px-3 py-3 rounded-xl text-left transition-all hover:scale-[1.02]"
                  style={{ background: cat.bg, border: `1px solid ${cat.border}` }}>
                  <span style={{ color: cat.color }}>{cat.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold" style={{ color: cat.color }}>{cat.label}</div>
                    {registered > 0
                      ? <div className="text-xs" style={{ color: cat.color, opacity: 0.7 }}>{registered}件登録済み</div>
                      : <div className="text-xs text-slate-500">未登録</div>
                    }
                  </div>
                  <Plus size={13} style={{ color: cat.color, opacity: 0.7, flexShrink: 0 }} />
                </button>
              );
            })}
          </div>
        </div>

        {/* サマリバッジ */}
        {totalRegistered > 0 && (
          <div className="flex items-center gap-3 flex-wrap pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
            <span className="text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: 'rgba(59,130,246,0.1)', color: '#60a5fa' }}>{totalRegistered}件登録済み</span>
            {fetchSucceeded > 0 && <span className="text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: 'rgba(34,197,94,0.1)', color: '#4ade80' }}>自動取得{fetchSucceeded}件成功</span>}
            {hasData > 0 && <span className="text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: 'rgba(234,179,8,0.1)', color: '#facc15' }}>数字入力{hasData}件</span>}
          </div>
        )}
      </div>

      {/* Search */}
      {totalRegistered > 3 && (
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)' }}
            placeholder="チャネル名・URLで検索" />
        </div>
      )}

      {/* Search results */}
      {filteredChannels && (
        <div className="space-y-3">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            検索結果：{filteredChannels.length}件
          </div>
          {filteredChannels.map(ch => (
            <ChannelCard key={ch.id} ch={ch}
              isAnalyzing={analyzingIds.has(ch.id)}
              onEdit={() => setFormType({ type: ch.type, editId: ch.id })}
              onDelete={() => setDeleteConfirm(ch.id)}
              onReanalyze={() => reanalyzeChannel(ch.id)}
              onTogglePause={() => togglePause(ch.id)}
            />
          ))}
        </div>
      )}

      {/* Group accordions */}
      {!filteredChannels && CHANNEL_GROUPS.map(group => {
        const groupChannels = channels.filter(c => group.types.includes(c.type));
        const isExpanded = expandedGroup === group.label;
        const activeCount = groupChannels.filter(c => c.status !== 'paused').length;

        return (
          <div key={group.label} className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
            <button onClick={() => setExpandedGroup(isExpanded ? null : group.label)}
              className="w-full flex items-center justify-between px-4 py-3"
              style={{ background: 'var(--navy)' }}>
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                {GROUP_ICONS[group.label]} {group.label}
                {groupChannels.length > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full bg-blue-500/30 text-blue-300">
                    {activeCount}件登録済み
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400">{group.types.length}チャネル</span>
                {isExpanded ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
              </div>
            </button>

            {isExpanded && (
              <div className="p-4 space-y-3" style={{ background: 'var(--card)' }}>
                {/* Registered channels */}
                {groupChannels.map(ch => (
                  <ChannelCard key={ch.id} ch={ch}
                    isAnalyzing={analyzingIds.has(ch.id)}
                    onEdit={() => setFormType({ type: ch.type, editId: ch.id })}
                    onDelete={() => setDeleteConfirm(ch.id)}
                    onReanalyze={() => reanalyzeChannel(ch.id)}
                    onTogglePause={() => togglePause(ch.id)}
                  />
                ))}

                {/* Add another */}
                {groupChannels.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {group.types.map(type => (
                      <button key={type}
                        onClick={() => setFormType({ type })}
                        className="text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                        style={{ background: 'var(--bg)', color: 'var(--accent)', border: '1px solid rgba(59,130,246,0.3)' }}>
                        <Plus size={10} />{CHANNEL_LABELS[type]}を追加
                      </button>
                    ))}
                  </div>
                )}

                {/* Unregistered types */}
                {groupChannels.length === 0 && (
                  <div className="grid grid-cols-1 gap-2">
                    {group.types.map(type => (
                      <div key={type}
                        className="flex items-center justify-between px-4 py-3 rounded-xl"
                        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                        <div className="flex items-center gap-2">
                          <XCircle size={13} className="text-gray-500" />
                          <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                            {CHANNEL_LABELS[type]}
                          </span>
                        </div>
                        <button onClick={() => setFormType({ type })}
                          className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-white transition-colors"
                          style={{ background: 'var(--navy)' }}>
                          <Plus size={11} /> 登録する
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Empty state */}
      {totalRegistered === 0 && !filteredChannels && (
        <div className="rounded-xl p-8 text-center" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <Layers size={32} className="mx-auto mb-3 text-slate-500" />
          <h3 className="text-sm font-bold mb-1" style={{ color: 'var(--text)' }}>チャネルがまだ登録されていません</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            上のグループを開いて「登録する」を押してください。<br />
            URLを貼るだけで、公開ページの自動取得・分析が始まります。
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {(['instagram', 'homepage', 'line_official', 'suumo', 'google_biz'] as ChannelCategoryType[]).map(t => (
              <button key={t} onClick={() => {
                setExpandedGroup(CHANNEL_GROUPS.find(g => g.types.includes(t))?.label ?? null);
                setFormType({ type: t });
              }} className="text-xs px-3 py-1.5 rounded-lg text-white transition-colors" style={{ background: 'var(--navy)' }}>
                + {CHANNEL_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Data entry shortcuts */}
      {totalRegistered > 0 && (
        <div className="rounded-xl p-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="text-xs font-semibold mb-3" style={{ color: 'var(--text)' }}>数字を追加・管理する</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'SNS週次データ入力', page: 'snsmanager' },
              { label: 'LINE週次データ入力', page: 'linemanager' },
              { label: 'ホームページデータ', page: 'homepage' },
              { label: 'ポータルデータ', page: 'portal' },
              { label: 'Google口コミデータ', page: 'googlebiz' },
              { label: 'チラシ・QRデータ', page: 'qrmanager' },
              { label: '広告費・ROI入力', page: 'adbudget' },
              { label: '全チャネル一括分析', page: 'analysis' },
            ].map(({ label, page }) => (
              <button key={page} onClick={() => onNavigate(page)}
                className="flex items-center justify-between text-xs px-3 py-2 rounded-lg transition-colors"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                {label}<ChevronRight size={11} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-sm rounded-2xl p-6 space-y-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-red-400 flex-shrink-0" />
              <h3 className="text-base font-bold" style={{ color: 'var(--text)' }}>本当に削除しますか？</h3>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              「{channels.find(c => c.id === deleteConfirm)?.name}」を削除します。この操作は元に戻せません。
            </p>
            <div className="flex gap-3">
              <button onClick={() => deleteChannel(deleteConfirm)}
                className="flex-1 py-2.5 rounded-lg text-sm font-bold text-white"
                style={{ background: 'var(--danger)' }}>
                削除する
              </button>
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-lg text-sm"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                キャンセル
            </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit form modal */}
      {formType && (
        <ChannelForm
          type={formType.type}
          initial={editingChannel}
          onSave={saveChannel}
          onCancel={() => setFormType(null)}
        />
      )}
    </div>
  );
}
