import { useState, useRef, useEffect, useCallback } from 'react';
import type { AppState, QRCodeEntry, QRDestination, QRStatus } from '../types';
import QRCode from 'qrcode';
import { registerQrOnServer, fetchQrCounts, fetchQrLogs, testScanQr, syncQrDataToServer, type QrScanLog } from '../utils/serverApi';
import { Plus, Download, Copy, ExternalLink, ArrowLeft, QrCode, AlertTriangle, CheckCircle, Settings, Edit2, Globe, Pause, Play, Trash2, X, Save, RefreshCw, Smartphone, FlaskConical } from 'lucide-react';

interface Props { state: AppState; onUpdate: (s: Partial<AppState>) => void; }

function QRCanvas({ url, id }: { url: string; id: string }) {
  const [dataUrl, setDataUrl] = useState('');
  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, {
      width: 512,
      margin: 3,
      errorCorrectionLevel: 'Q',
      color: { dark: '#000000', light: '#ffffff' },
    }).then(setDataUrl).catch(() => {});
  }, [url]);
  return (
    <div style={{ position: 'relative' }}>
      {dataUrl
        ? <img src={dataUrl} alt="QRコード" data-qrid={id} width={220} height={220} className="rounded-lg border border-slate-200 block" />
        : <div style={{ width: 220, height: 220 }} className="rounded-lg border border-slate-200 bg-slate-50 animate-pulse" />
      }
    </div>
  );
}

const DESTINATIONS: { value: QRDestination; label: string }[] = [
  { value: 'line', label: '公式LINE' },
  { value: 'homepage', label: 'ホームページ' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'x', label: 'X（旧Twitter）' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'threads', label: 'Threads' },
  { value: 'gbp', label: 'Googleビジネスプロフィール' },
  { value: 'googlereview', label: 'Google口コミページ' },
  { value: 'form', label: '問い合わせフォーム' },
  { value: 'phone', label: '電話' },
  { value: 'appointment', label: '来店予約ページ' },
  { value: 'materials', label: '資料請求ページ' },
  { value: 'valuation', label: '査定依頼ページ' },
  { value: 'portal', label: 'ポータルサイト物件ページ' },
  { value: 'custom', label: '任意のURL' },
];

const STATUS_LABELS: Record<QRStatus, string> = {
  unused: '未使用', active: '使用中', distributing: '配布中',
  finished: '配布終了', paused: '停止中', deleted: '削除済み',
};
const STATUS_COLORS: Record<QRStatus, string> = {
  unused: 'text-slate-500 bg-slate-100 border-slate-200',
  active: 'text-green-700 bg-green-50 border-green-200',
  distributing: 'text-blue-700 bg-blue-50 border-blue-200',
  finished: 'text-slate-600 bg-slate-100 border-slate-200',
  paused: 'text-slate-600 bg-slate-100 border-slate-200',
  deleted: 'text-red-700 bg-red-50 border-red-200',
};

type UrlError = null | 'empty' | 'localhost' | 'invalid';

function validateUrl(url: string): UrlError {
  if (!url) return 'empty';
  if (/localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(url)) return 'localhost';
  if (!/^https?:\/\/.+\..+/i.test(url)) return 'invalid';
  return null;
}
function validateDomain(domain: string): UrlError {
  if (!domain) return 'empty';
  if (/localhost|127\.0\.0\.1/i.test(domain)) return 'localhost';
  if (!/^https?:\/\/.+\..+/i.test(domain)) return 'invalid';
  return null;
}
function UrlErrorMsg({ err, label = 'URL' }: { err: UrlError; label?: string }) {
  if (!err) return null;
  const msgs: Record<string, string> = {
    empty: `${label}が入力されていません`,
    localhost: 'localhostのURLはスマホから使用できません。公開URLを入力してください',
    invalid: `正しいURL形式（https://...）で入力してください`,
  };
  return (
    <div className="flex items-start gap-2 mt-1.5 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
      <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" /><span>{msgs[err]}</span>
    </div>
  );
}

// スキャン数を直接入力するインラインコンポーネント
function InlineScanInput({ current, onSave }: { current: number; onSave: (v: number) => void }) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(String(current));

  const commit = () => {
    const n = parseInt(val, 10);
    if (!isNaN(n) && n >= 0) onSave(n);
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => { setVal(String(current)); setOpen(true); }}
        className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg font-semibold"
        style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', color: '#60a5fa' }}>
        ＋ スキャン数を入力
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="number"
        value={val}
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setOpen(false); }}
        autoFocus
        min={0}
        className="w-20 rounded-lg px-2 py-1.5 text-sm font-bold text-center"
        style={{ background: 'var(--bg)', border: '1px solid rgba(59,130,246,0.4)', color: 'var(--text)' }}
      />
      <button onClick={commit}
        className="text-xs px-2.5 py-1.5 rounded-lg text-white font-semibold"
        style={{ background: 'var(--accent)' }}>
        保存
      </button>
      <button onClick={() => setOpen(false)}
        className="text-xs px-2 py-1.5 rounded-lg"
        style={{ color: 'var(--text-muted)' }}>
        ✕
      </button>
    </div>
  );
}

function resolveQrUrl(qr: QRCodeEntry, publicDomain: string | undefined): string {
  // 公開ドメインが有効なら計測URL経由
  if (publicDomain && validateDomain(publicDomain) === null) {
    return `${publicDomain.replace(/\/$/, '')}/r/${qr.id}`;
  }
  // trackingUrlが有効な公開URLなら使う（localhostや不正な場合は除外）
  if (qr.trackingUrl && validateUrl(qr.trackingUrl) === null) {
    return qr.trackingUrl;
  }
  // 最終フォールバック：遷移先URL
  return qr.destinationUrl;
}

function urlStatus(qr: QRCodeEntry, publicDomain: string | undefined) {
  const err = validateUrl(qr.destinationUrl);
  if (err === 'localhost') return { ok: false, label: '遷移先がlocalhostです', color: 'text-red-600', bg: 'bg-red-50 border-red-200' };
  if (err === 'empty') return { ok: false, label: '遷移先URLが未設定', color: 'text-red-600', bg: 'bg-red-50 border-red-200' };
  if (err === 'invalid') return { ok: false, label: 'URLの形式が正しくありません', color: 'text-red-600', bg: 'bg-red-50 border-red-200' };
  if (!publicDomain) return { ok: true, label: '直接リンクモード（手動入力）', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' };
  if (validateDomain(publicDomain) !== null) return { ok: true, label: '直接リンクモード（手動入力）', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' };
  return { ok: true, label: '計測URL経由（正常）', color: 'text-green-700', bg: 'bg-green-50 border-green-200' };
}

type FormData = Omit<QRCodeEntry, 'id' | 'trackingUrl' | 'scans' | 'arrivals' | 'lineRegistrations' | 'inquiries' | 'appointments' | 'contracts' | 'createdAt' | 'urlChangedAt' | 'urlChangedFrom'>;

const emptyForm = (): FormData => ({
  name: '', flyerName: '', campaign: '', destination: 'line', destinationUrl: '',
  usage: '', target: '', area: '', plannedCount: 0, startDate: '', endDate: '', notes: '',
  status: 'unused', includeInAnalysis: true, adCost: 0, printCost: 0, distributionCost: 0, ctaText: '',
});

function qrToForm(qr: QRCodeEntry): FormData {
  return {
    name: qr.name, flyerName: qr.flyerName, campaign: qr.campaign,
    destination: qr.destination, destinationUrl: qr.destinationUrl,
    usage: qr.usage, target: qr.target, area: qr.area,
    plannedCount: qr.plannedCount, startDate: qr.startDate, endDate: qr.endDate, notes: qr.notes,
    status: qr.status || 'active', includeInAnalysis: qr.includeInAnalysis !== false,
    adCost: Number(qr.adCost) || 0, printCost: Number(qr.printCost) || 0, distributionCost: Number(qr.distributionCost) || 0,
    ctaText: qr.ctaText || '',
  };
}

type View = 'list' | 'create' | 'detail' | 'edit';

// ── Delete Confirmation Modal ─────────────────────────────────────────────
function DeleteModal({ qr, onClose, onPause, onExclude, onDelete }: {
  qr: QRCodeEntry;
  onClose: () => void;
  onPause: () => void;
  onExclude: () => void;
  onDelete: () => void;
}) {
  const hasData = qr.scans > 0 || qr.inquiries > 0;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="text-red-500" />
          </div>
          <div>
            <h3 className="font-bold text-gray-800">このQRコードを削除しますか？</h3>
            <p className="text-sm text-gray-500 mt-1">{qr.name}</p>
          </div>
          <button onClick={onClose} className="ml-auto text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>

        {hasData && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4 text-sm text-blue-800">
            <p className="font-semibold mb-1">過去データが記録されています</p>
            <div className="flex gap-4 text-xs">
              <span>読み取り数：{qr.scans}件</span>
              <span>問い合わせ：{qr.inquiries}件</span>
              <span>成約：{qr.contracts}件</span>
            </div>
          </div>
        )}

        {qr.flyerName && (
          <div className="rounded-xl p-4 mb-4 text-sm" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)', color: 'var(--text)' }}>
            <p className="font-semibold">⚠ チラシに印刷されている可能性があります</p>
            <p className="text-xs mt-1">紐づきチラシ：{qr.flyerName}</p>
            <p className="text-xs mt-1">完全削除するとQRを読み取った人がアクセスできなくなります。<br />まずは「停止」をおすすめします。</p>
          </div>
        )}

        <div className="space-y-2">
          <button onClick={onPause}
            className="w-full flex items-center gap-3 p-4 rounded-xl border-2 transition-colors text-left" style={{ borderColor: 'var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
            <Pause size={18} className="shrink-0" />
            <div>
              <p className="text-sm font-semibold">停止する（おすすめ）</p>
              <p className="text-xs opacity-80">データは残す。分析から外す。いつでも再開できる。</p>
            </div>
          </button>
          <button onClick={onExclude}
            className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors text-left">
            <X size={18} className="shrink-0" />
            <div>
              <p className="text-sm font-semibold">分析対象から外す</p>
              <p className="text-xs opacity-70">QRコードは残すが、今後の分析に含めない。</p>
            </div>
          </button>
          <button onClick={onDelete}
            className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-red-200 text-red-700 hover:bg-red-50 transition-colors text-left">
            <Trash2 size={18} className="shrink-0" />
            <div>
              <p className="text-sm font-semibold">完全削除する</p>
              <p className="text-xs opacity-70">登録データを削除します。この操作は取り消せません。</p>
            </div>
          </button>
        </div>

        <button onClick={onClose} className="w-full mt-3 py-2.5 rounded-xl border border-gray-200 text-gray-500 text-sm hover:bg-gray-50">
          キャンセル
        </button>
      </div>
    </div>
  );
}

// ── Form Component (shared by Create and Edit) ────────────────────────────
function QRForm({
  form, setF, onSubmit, onCancel, isEdit, formUrlError, setFormUrlError,
  publicDomain, onDelete, onPause,
}: {
  form: FormData;
  setF: (k: string, v: unknown) => void;
  onSubmit: () => void;
  onCancel: () => void;
  isEdit: boolean;
  formUrlError: UrlError;
  setFormUrlError: (e: UrlError) => void;
  publicDomain?: string;
  onDelete?: () => void;
  onPause?: () => void;
}) {
  const STATUS_OPTIONS: { value: QRStatus; label: string }[] = [
    { value: 'unused', label: '未使用' }, { value: 'active', label: '使用中' },
    { value: 'distributing', label: '配布中' }, { value: 'finished', label: '配布終了' },
    { value: 'paused', label: '停止中' },
  ];

  return (
    <div className="space-y-6">
      <button onClick={onCancel} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
        <ArrowLeft size={14} /> 一覧に戻る
      </button>
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>{isEdit ? 'QRコードを編集' : 'QRコードを作成'}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          {isEdit ? 'チラシ印刷後でも、遷移先URLはここから変更できます。' : 'チラシごとに専用のQRコードを作成してください。'}
        </p>
      </div>

      {!publicDomain && !isEdit && (
        <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.2)' }}>
          <AlertTriangle size={16} className="text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-blue-300">直接リンクモード（スキャン自動計測なし）</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>一覧画面のドメイン設定でサーバーURLを登録すると自動計測が有効になります。</p>
          </div>
        </div>
      )}

      <div className="rounded-xl p-6 space-y-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        {/* Basic */}
        <div className="grid grid-cols-2 gap-4">
          <Field label="QRコード名 *">
            <CInput value={form.name} onChange={v => setF('name', v)} placeholder="例：相続チラシA-LINE誘導" />
          </Field>
          <Field label="紐づけるチラシ名">
            <CInput value={form.flyerName} onChange={v => setF('flyerName', v)} placeholder="例：相続チラシ A4（6月）" />
          </Field>
        </div>
        <Field label="キャンペーン名">
          <CInput value={form.campaign} onChange={v => setF('campaign', v)} placeholder="例：2024年6月 相続キャンペーン" />
        </Field>
        <Field label="CTA文言">
          <CInput value={form.ctaText || ''} onChange={v => setF('ctaText', v)} placeholder="例：今すぐ相続相談はこちら" />
        </Field>
        <Field label="遷移先チャネル *">
          <select value={form.destination} onChange={e => setF('destination', e.target.value)}
            className="w-full rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}>
            {DESTINATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </Field>
        <Field label="遷移先URL *" hint="QRコードを読み取った時に開くURL（変更可能）">
          <CInput value={form.destinationUrl} onChange={v => { setF('destinationUrl', v); setFormUrlError(null); }} placeholder="https://lin.ee/..." type="url" />
          <UrlErrorMsg err={formUrlError} label="遷移先URL" />
          {isEdit && form.destinationUrl && (
            <div className="flex gap-2 mt-2">
              <a href={form.destinationUrl} target="_blank" rel="noopener noreferrer"
                className="text-xs flex items-center gap-1 text-blue-400 hover:text-blue-300">
                <ExternalLink size={11} /> 新しい遷移先を確認する
              </a>
            </div>
          )}
        </Field>

        {/* Distribution */}
        <div className="grid grid-cols-2 gap-4">
          <Field label="目的"><CInput value={form.usage} onChange={v => setF('usage', v)} placeholder="例：LINE登録獲得" /></Field>
          <Field label="ターゲット"><CInput value={form.target} onChange={v => setF('target', v)} placeholder="例：50〜70代・相続検討者" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="配布エリア"><CInput value={form.area} onChange={v => setF('area', v)} placeholder="例：豊橋市北部" /></Field>
          <Field label="配布予定枚数"><CInput value={form.plannedCount || ''} onChange={v => setF('plannedCount', Number(v))} placeholder="3000" type="number" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="配布開始日"><CInput value={form.startDate} onChange={v => setF('startDate', v)} type="date" /></Field>
          <Field label="配布終了予定日"><CInput value={form.endDate} onChange={v => setF('endDate', v)} type="date" /></Field>
        </div>

        {/* Costs */}
        <div className="grid grid-cols-3 gap-4">
          <Field label="広告費（円）"><CInput value={form.adCost || ''} onChange={v => setF('adCost', Number(v))} placeholder="0" type="number" /></Field>
          <Field label="印刷費（円）"><CInput value={form.printCost || ''} onChange={v => setF('printCost', Number(v))} placeholder="0" type="number" /></Field>
          <Field label="配布費（円）"><CInput value={form.distributionCost || ''} onChange={v => setF('distributionCost', Number(v))} placeholder="0" type="number" /></Field>
        </div>
        {((Number(form.adCost) || 0) + (Number(form.printCost) || 0) + (Number(form.distributionCost) || 0)) > 0 && (
          <div className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
            合計費用：¥{((Number(form.adCost) || 0) + (Number(form.printCost) || 0) + (Number(form.distributionCost) || 0)).toLocaleString()}
          </div>
        )}

        {/* Status */}
        <div className="grid grid-cols-2 gap-4">
          <Field label="ステータス">
            <select value={form.status || 'unused'} onChange={e => setF('status', e.target.value)}
              className="w-full rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}>
              {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="分析対象">
            <div className="flex gap-2 mt-1">
              {[{ v: true, label: '含める' }, { v: false, label: '含めない' }].map(({ v, label }) => (
                <button key={label} onClick={() => setF('includeInAnalysis', v)}
                  className={`flex-1 py-2 rounded-lg text-sm border-2 font-medium transition-all ${
                    (form.includeInAnalysis !== false) === v
                      ? 'border-blue-500 bg-blue-500/10 text-blue-300'
                      : 'border-gray-700 text-gray-500'
                  }`}>{label}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <Field label="備考">
          <textarea value={form.notes} onChange={e => setF('notes', e.target.value)} rows={2} placeholder="QRサイズ・位置など"
            className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
        </Field>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-2">
          <button onClick={onSubmit} disabled={!form.name || !form.destinationUrl}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2">
            <Save size={15} /> {isEdit ? '変更を保存する' : 'QRコードを作成'}
          </button>
          {isEdit && (
            <div className="grid grid-cols-2 gap-2">
              {onPause && (
                <button onClick={onPause}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-sm"
                  style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <Pause size={14} /> 停止する
                </button>
              )}
              {onDelete && (
                <button onClick={onDelete}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-red-500/30 text-red-400 text-sm hover:bg-red-500/10">
                  <Trash2 size={14} /> 削除する
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function QRManager({ state, onUpdate }: Props) {
  const [view, setView] = useState<View>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [copied, setCopied] = useState(false);
  const [showDomainSettings, setShowDomainSettings] = useState(false);
  const [domainInput, setDomainInput] = useState(state.publicDomain || '');
  const [editDestUrl, setEditDestUrl] = useState(false);
  const [editDestUrlValue, setEditDestUrlValue] = useState('');
  const [formUrlError, setFormUrlError] = useState<UrlError>(null);
  const [deleteTarget, setDeleteTarget] = useState<QRCodeEntry | null>(null);
  const [showReanalyzePrompt, setShowReanalyzePrompt] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [serverLocalIp, setServerLocalIp] = useState<string | null>(null);
  const [scanLogs, setScanLogs] = useState<QrScanLog[]>([]);
  const [scanLogsLoading, setScanLogsLoading] = useState(false);
  const [testScanLoading, setTestScanLoading] = useState(false);
  const [testScanResult, setTestScanResult] = useState<'success' | 'fail' | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const allQrCodes = state.qrCodes || [];
  const qrCodes = allQrCodes.filter(q => q.status !== 'deleted');
  const selected = allQrCodes.find(q => q.id === selectedId);
  const publicDomain = state.publicDomain;

  const setF = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));
  const updateQr = (id: string, patch: Partial<QRCodeEntry>) =>
    onUpdate({ qrCodes: allQrCodes.map(q => q.id === id ? { ...q, ...patch } : q) });

  // トラッキングURL生成（公開ドメインが設定されていれば /r/:id 経由）
  const makeTrackingUrl = (id: string, destUrl: string) =>
    publicDomain ? `${publicDomain.replace(/\/$/, '')}/r/${id}` : destUrl;

  // スキャン数をサーバーから同期
  const syncScans = useCallback(async () => {
    if (!publicDomain) return;
    const counts = await fetchQrCounts();
    if (Object.keys(counts).length === 0) return;
    onUpdate({
      qrCodes: allQrCodes.map(q => {
        const serverScans = counts[q.id];
        if (serverScans != null && serverScans !== q.scans) return { ...q, scans: serverScans };
        return q;
      }),
    });
  }, [publicDomain, allQrCodes, onUpdate]);

  // サーバーのローカルIPを取得 & QRデータをサーバーに同期（再起動後の復元）
  useEffect(() => {
    fetch('/api/health').then(r => r.json()).then((d: { localIp?: string }) => {
      if (d.localIp && d.localIp !== 'localhost') setServerLocalIp(d.localIp);
    }).catch(() => {});
    // サーバーが起動したらlocalStorageのスキャン数を送って復元
    const qrToSync = (state.qrCodes || [])
      .filter(q => q.status !== 'deleted' && q.destinationUrl)
      .map(q => ({ id: q.id, destinationUrl: q.destinationUrl, scans: q.scans ?? 0 }));
    if (qrToSync.length > 0) syncQrDataToServer(qrToSync);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // マウント時 & 10秒ごとにスキャン数同期（計測有効時）
  useEffect(() => {
    syncScans();
    if (!publicDomain) return;
    const timer = setInterval(syncScans, 10_000);
    return () => clearInterval(timer);
  }, [publicDomain]); // eslint-disable-line react-hooks/exhaustive-deps

  // スキャンログ取得
  const loadScanLogs = useCallback(async (qrId: string) => {
    setScanLogsLoading(true);
    const result = await fetchQrLogs(qrId);
    setScanLogs(result.logs);
    // スキャン数をQRとリンクチラシに反映
    if (result.scans > 0) {
      const qr = allQrCodes.find(q => q.id === qrId);
      const updatedQrCodes = allQrCodes.map(q => q.id === qrId ? { ...q, scans: result.scans } : q);
      const updates: Partial<typeof state> = { qrCodes: updatedQrCodes };
      if (qr?.flyerName && state.flyers) {
        const updatedFlyers = state.flyers.map(f =>
          f.name === qr.flyerName ? { ...f, qrScans: Math.max(f.qrScans ?? 0, result.scans) } : f
        );
        (updates as Record<string, unknown>).flyers = updatedFlyers;
      }
      onUpdate(updates as Parameters<typeof onUpdate>[0]);
    }
    setScanLogsLoading(false);
  }, [allQrCodes, onUpdate, state.flyers]);

  // テスト計測
  const handleTestScan = async (qrId: string) => {
    setTestScanLoading(true);
    setTestScanResult(null);
    const result = await testScanQr(qrId);
    if (result.ok) {
      setTestScanResult('success');
      onUpdate({ qrCodes: allQrCodes.map(q => q.id === qrId ? { ...q, scans: result.scans ?? q.scans + 1 } : q) });
      await loadScanLogs(qrId);
      showToast('テスト読み取りを記録しました ✅', 'success');
    } else {
      setTestScanResult('fail');
      showToast(result.error || 'テスト計測に失敗しました', 'error');
    }
    setTestScanLoading(false);
    setTimeout(() => setTestScanResult(null), 5000);
  };

  const handleCreate = async () => {
    const urlErr = validateUrl(form.destinationUrl);
    if (urlErr) { setFormUrlError(urlErr); return; }
    const id = `qr${Date.now()}`;
    const trackingUrl = makeTrackingUrl(id, form.destinationUrl);
    const entry: QRCodeEntry = {
      ...form, id,
      trackingUrl,
      scans: 0, arrivals: 0, lineRegistrations: 0,
      inquiries: 0, appointments: 0, contracts: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      status: form.status || 'unused',
      includeInAnalysis: form.includeInAnalysis !== false,
    };
    onUpdate({ qrCodes: [...allQrCodes, entry] });
    setSelectedId(id);
    setView('detail');
    showToast(`「${form.name || 'QRコード'}」を作成しました`);
    // サーバーに登録（非同期・失敗してもOK）
    if (publicDomain) {
      await registerQrOnServer(id, form.destinationUrl);
    }
  };

  const handleSaveEdit = async () => {
    if (!selected) return;
    const urlErr = validateUrl(form.destinationUrl);
    if (urlErr) { setFormUrlError(urlErr); return; }
    const urlChanged = form.destinationUrl !== selected.destinationUrl;
    const trackingUrl = makeTrackingUrl(selected.id, form.destinationUrl);
    updateQr(selected.id, {
      ...form,
      trackingUrl,
      ...(urlChanged ? {
        urlChangedAt: new Date().toISOString(),
        urlChangedFrom: selected.destinationUrl,
      } : {}),
    });
    if (urlChanged) {
      setShowReanalyzePrompt(true);
      if (publicDomain) await registerQrOnServer(selected.id, form.destinationUrl);
    }
    setView('detail');
    showToast('変更を保存しました');
  };

  const handleSaveDomain = async () => {
    const trimmed = domainInput.trim().replace(/\/$/, '');
    // localhostはQRコードで使用できないのでブロック
    if (trimmed && validateDomain(trimmed) === 'localhost') {
      showToast('localhostはQRに使用できません。スマホからアクセスできる公開URLを入力してください', 'error');
      return;
    }
    onUpdate({ publicDomain: trimmed || undefined });
    // トラッキングURLを更新
    if (trimmed) {
      const updatedQrCodes = allQrCodes.map(q => ({
        ...q,
        trackingUrl: `${trimmed}/r/${q.id}`,
      }));
      onUpdate({ qrCodes: updatedQrCodes, publicDomain: trimmed });
      // 全QRをサーバーに登録
      for (const q of qrCodes) {
        await registerQrOnServer(q.id, q.destinationUrl);
      }
      showToast(`ドメインを設定しました。${qrCodes.length}件のQRコードをサーバーに登録しました`);
    } else {
      // ドメイン削除：trackingUrlを元に戻す
      const updatedQrCodes = allQrCodes.map(q => ({ ...q, trackingUrl: q.destinationUrl }));
      onUpdate({ qrCodes: updatedQrCodes, publicDomain: undefined });
      showToast('ドメイン設定を解除しました');
    }
    setShowDomainSettings(false);
  };

  const handleSaveDestUrl = async () => {
    if (!selected) return;
    const err = validateUrl(editDestUrlValue);
    if (err) return;
    const trackingUrl = makeTrackingUrl(selected.id, editDestUrlValue);
    updateQr(selected.id, {
      destinationUrl: editDestUrlValue,
      trackingUrl,
      urlChangedAt: new Date().toISOString(),
      urlChangedFrom: selected.destinationUrl,
    });
    setEditDestUrl(false);
    setShowReanalyzePrompt(true);
    showToast('リンク先URLを更新しました');
    if (publicDomain) await registerQrOnServer(selected.id, editDestUrlValue);
  };

  const handleDownload = async (qr: QRCodeEntry) => {
    const url = resolveQrUrl(qr, publicDomain);
    if (!url) return;
    const dataUrl = await QRCode.toDataURL(url, {
      width: 1024,
      margin: 4,
      errorCorrectionLevel: 'Q',
      color: { dark: '#000000', light: '#ffffff' },
    });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `QR_${qr.name}.png`;
    a.click();
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Delete handlers
  const handlePause = (qr: QRCodeEntry) => {
    updateQr(qr.id, { status: 'paused', includeInAnalysis: false });
    setDeleteTarget(null);
    if (view === 'detail') setView('list');
    showToast(`「${qr.name}」を一時停止しました`);
  };
  const handleExclude = (qr: QRCodeEntry) => {
    updateQr(qr.id, { includeInAnalysis: false });
    setDeleteTarget(null);
    showToast(`「${qr.name}」を分析から除外しました`);
  };
  const handleDelete = (qr: QRCodeEntry) => {
    updateQr(qr.id, { status: 'deleted' });
    setDeleteTarget(null);
    if (view === 'detail' || view === 'edit') setView('list');
    showToast(`「${qr.name}」を削除しました`, 'error');
  };

  // 詳細ビューに入ったときスキャンログをロード
  useEffect(() => {
    if (view === 'detail' && selectedId && publicDomain) {
      loadScanLogs(selectedId);
    }
  }, [view, selectedId, publicDomain]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── EDIT VIEW ────────────────────────────────────────────────────────────
  if (view === 'edit' && selected) {
    return (
      <div className="max-w-2xl space-y-6">
        {toast && (
          <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg text-white"
            style={{ background: toast.type === 'success' ? '#16a34a' : toast.type === 'error' ? '#dc2626' : '#2563eb' }}>
            {toast.msg}
          </div>
        )}
        {deleteTarget && (
          <DeleteModal qr={deleteTarget} onClose={() => setDeleteTarget(null)}
            onPause={() => handlePause(deleteTarget)}
            onExclude={() => handleExclude(deleteTarget)}
            onDelete={() => handleDelete(deleteTarget)} />
        )}
        <QRForm form={form} setF={setF} onSubmit={handleSaveEdit} onCancel={() => setView('detail')}
          isEdit formUrlError={formUrlError} setFormUrlError={setFormUrlError} publicDomain={publicDomain}
          onDelete={() => setDeleteTarget(selected)}
          onPause={() => handlePause(selected)} />
      </div>
    );
  }

  // ── CREATE VIEW ──────────────────────────────────────────────────────────
  if (view === 'create') {
    return (
      <div className="max-w-2xl space-y-6">
        <QRForm form={form} setF={setF} onSubmit={handleCreate} onCancel={() => setView('list')}
          isEdit={false} formUrlError={formUrlError} setFormUrlError={setFormUrlError} publicDomain={publicDomain} />
      </div>
    );
  }

  // ── DETAIL VIEW ──────────────────────────────────────────────────────────
  if (view === 'detail' && selected) {
    // (toast rendered inside this view's return below)
    const qrUrl = resolveQrUrl(selected, publicDomain);
    const status = urlStatus(selected, publicDomain);
    const scanRate = selected.plannedCount > 0 ? (selected.scans / selected.plannedCount * 100).toFixed(2) : '—';
    const convRate = selected.arrivals > 0 ? (selected.inquiries / selected.arrivals * 100).toFixed(1) : '—';
    const destUrlErr = validateUrl(selected.destinationUrl);
    const totalCost = (selected.adCost || 0) + (selected.printCost || 0) + (selected.distributionCost || 0);

    return (
      <div className="max-w-2xl space-y-6">
        {toast && (
          <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg text-white"
            style={{ background: toast.type === 'success' ? '#16a34a' : toast.type === 'error' ? '#dc2626' : '#2563eb' }}>
            {toast.msg}
          </div>
        )}
        {deleteTarget && (
          <DeleteModal qr={deleteTarget} onClose={() => setDeleteTarget(null)}
            onPause={() => handlePause(deleteTarget)}
            onExclude={() => handleExclude(deleteTarget)}
            onDelete={() => handleDelete(deleteTarget)} />
        )}

        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            <ArrowLeft size={14} /> 一覧に戻る
          </button>
          <div className="flex gap-2 ml-auto">
            <button onClick={() => { setForm(qrToForm(selected)); setFormUrlError(null); setView('edit'); }}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
              style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              <Edit2 size={12} /> 編集
            </button>
            {selected.status === 'paused' ? (
              <button onClick={() => updateQr(selected.id, { status: 'active', includeInAnalysis: true })}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-green-600 text-white">
                <Play size={12} /> 再開する
              </button>
            ) : (
              <button onClick={() => updateQr(selected.id, { status: 'paused', includeInAnalysis: false })}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border" style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <Pause size={12} /> 停止する
              </button>
            )}
            <button onClick={() => setDeleteTarget(selected)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400">
              <Trash2 size={12} /> 削除
            </button>
          </div>
        </div>

        {/* Reanalyze prompt */}
        {showReanalyzePrompt && (
          <div className="rounded-xl p-4 border border-blue-500/30 bg-blue-500/10">
            <p className="text-sm text-blue-300 font-semibold mb-2">遷移先URLを変更しました。QRコード画像はそのまま使えます。</p>
            <div className="flex gap-2 flex-wrap">
              <a href={selected.destinationUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg">
                <ExternalLink size={12} /> 新しい遷移先を確認する
              </a>
              <button onClick={() => setShowReanalyzePrompt(false)}
                className="text-xs text-blue-400 hover:text-blue-300 px-3 py-1.5">閉じる</button>
            </div>
          </div>
        )}

        <div className="rounded-xl p-6 space-y-6" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>{selected.name}</h2>
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[selected.status || 'active']}`}>
                  {STATUS_LABELS[selected.status || 'active']}
                </span>
                {selected.includeInAnalysis === false && (
                  <span className="text-xs px-2 py-0.5 rounded-full border border-gray-400 text-gray-400">分析対象外</span>
                )}
              </div>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {selected.flyerName || '—'} / {DESTINATIONS.find(d => d.value === selected.destination)?.label}
              </p>
            </div>
            <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>{selected.id}</span>
          </div>

          {selected.status === 'paused' && (
            <div className="rounded-xl p-4" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>このQRコードは停止中です</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>現在の分析対象外です。いつでも再開できます。</p>
              <button onClick={() => updateQr(selected.id, { status: 'active', includeInAnalysis: true })}
                className="flex items-center gap-1.5 text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg mt-2 hover:bg-green-700">
                <Play size={12} /> 再開する
              </button>
            </div>
          )}

          {/* URL Status */}
          <div className={`rounded-xl p-4 border ${status.bg} flex items-start gap-3`}>
            {status.ok ? <CheckCircle size={16} className={status.color} /> : <AlertTriangle size={16} className={status.color} />}
            <div>
              <p className={`text-sm font-semibold ${status.color}`}>{status.label}</p>
              {!status.ok && <p className="text-xs mt-0.5 text-red-600">このQRコードは使用できません。遷移先URLを修正してください。</p>}
            </div>
          </div>

          {/* QR Code */}
          {status.ok && selected.status !== 'paused' ? (
            <div className="flex flex-col items-center gap-4 p-6 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
              <QRCanvas url={qrUrl} id={selected.id} />
              <div className="w-full space-y-2 text-xs">
                <div className="flex items-center gap-2 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <Globe size={13} style={{ color: 'var(--text-muted)' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-slate-400 mb-0.5">QRコードに埋め込まれたURL</div>
                    <div className="font-mono break-all" style={{ color: 'var(--text)' }}>{qrUrl}</div>
                  </div>
                </div>
                {publicDomain && (
                  <div className="flex items-center gap-2 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <ExternalLink size={13} style={{ color: 'var(--text-muted)' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-slate-400 mb-0.5">リダイレクト先</div>
                      <div className="font-mono break-all" style={{ color: 'var(--text)' }}>{selected.destinationUrl}</div>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-2 flex-wrap justify-center">
                <button onClick={() => copyUrl(qrUrl)}
                  className="flex items-center gap-1.5 text-xs px-4 py-2 rounded-lg border"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}>
                  <Copy size={13} /> {copied ? 'コピーしました' : 'URLをコピー'}
                </button>
                <button onClick={() => handleDownload(selected)}
                  className="flex items-center gap-1.5 text-xs bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                  <Download size={13} /> QR画像をDL
                </button>
                <a href={selected.destinationUrl} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs px-4 py-2 rounded-lg border border-green-500/40 text-green-400 hover:bg-green-500/10">
                  <ExternalLink size={13} /> 遷移先を確認
                </a>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center py-8 text-center">
              <QrCode size={48} className="opacity-20 mb-3" style={{ color: 'var(--text-muted)' }} />
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {selected.status === 'paused' ? '停止中のためQRコードは非表示です' : 'URLを修正するとQRコードが表示されます'}
              </p>
            </div>
          )}

          {/* Edit destination URL inline */}
          <div className="rounded-xl p-4 space-y-2" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>遷移先URL（チラシ印刷後でも変更可能）</span>
              {!editDestUrl && (
                <button onClick={() => { setEditDestUrl(true); setEditDestUrlValue(selected.destinationUrl); }}
                  className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
                  <Edit2 size={12} /> 変更
                </button>
              )}
            </div>
            {editDestUrl ? (
              <div className="space-y-2">
                <input type="url" value={editDestUrlValue} onChange={e => setEditDestUrlValue(e.target.value)}
                  placeholder="https://..." autoFocus
                  className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
                {validateUrl(editDestUrlValue) && <UrlErrorMsg err={validateUrl(editDestUrlValue)} label="遷移先URL" />}
                <div className="flex gap-2">
                  <button onClick={() => setEditDestUrl(false)}
                    className="flex-1 text-xs py-2 rounded-lg border" style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    キャンセル
                  </button>
                  <button onClick={handleSaveDestUrl} disabled={!!validateUrl(editDestUrlValue)}
                    className="flex-1 text-xs py-2 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-40">
                    保存
                  </button>
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  チラシ印刷後でも、ここを変更するだけでQRコードの遷移先を切り替えられます
                </p>
              </div>
            ) : (
              <div>
                {destUrlErr ? <UrlErrorMsg err={destUrlErr} label="遷移先URL" /> : (
                  <>
                    <p className="text-xs font-mono break-all" style={{ color: 'var(--text)' }}>{selected.destinationUrl}</p>
                    {selected.urlChangedAt && (
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                        最終変更: {new Date(selected.urlChangedAt).toLocaleString('ja-JP')}
                        {selected.urlChangedFrom && ` (変更前: ${selected.urlChangedFrom})`}
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* 計測設定バナー（publicDomainなし） */}
          {!publicDomain && status.ok && (
            <div className="rounded-xl p-4 space-y-3" style={{ background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.3)' }}>
              <div className="flex items-start gap-2">
                <AlertTriangle size={15} className="text-yellow-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-yellow-400">計測URLが未設定です — QR読み取り数を自動計測できません</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    このQRコードは直接遷移先URLへ飛ぶため、読み取り数が記録されません。<br />
                    計測するには「ドメイン設定」でサーバーURLを登録してください。
                  </p>
                </div>
              </div>
              {serverLocalIp && (
                <button onClick={() => setShowDomainSettings(true)}
                  className="text-xs px-3 py-2 rounded-lg font-semibold text-green-400 flex items-center gap-1.5"
                  style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
                  <Smartphone size={12} /> ドメイン設定を開く（同じWi-Fiなら http://{serverLocalIp}:3001 で計測できます）
                </button>
              )}
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                ※ QRコードを印刷する前にドメイン設定を行い、QRを再作成してください。
              </p>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'QR読み取り', value: selected.scans, sub: `読み取り率 ${scanRate}%` },
              { label: '遷移先到達', value: selected.arrivals, sub: '件' },
              { label: '問い合わせ', value: selected.inquiries, sub: `転換率 ${convRate}%` },
            ].map(s => (
              <div key={s.label} className="rounded-xl p-4 text-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}>
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
                <div className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{s.value}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.sub}</div>
              </div>
            ))}
          </div>

          {/* テスト読み取り・スキャンログ（publicDomain有効時のみ） */}
          {publicDomain && status.ok && selected.status !== 'paused' && (
            <div className="rounded-xl p-4 space-y-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>QR計測テスト・ログ</p>
                <button onClick={() => { syncScans(); if (selectedId) loadScanLogs(selectedId); }}
                  className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
                  <RefreshCw size={11} /> 今すぐ更新
                </button>
              </div>

              {/* テスト読み取りボタン */}
              <div className="rounded-lg p-3 space-y-2" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)' }}>
                <p className="text-xs font-semibold text-blue-400 flex items-center gap-1.5">
                  <FlaskConical size={12} /> テスト読み取り（スマホなしで動作確認）
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  ボタンを押すとサーバーにテスト計測を記録します。計測URLが正しく機能しているか確認できます。
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => handleTestScan(selected.id)}
                    disabled={testScanLoading}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg font-semibold text-white disabled:opacity-50"
                    style={{ background: 'var(--accent)' }}>
                    <FlaskConical size={12} />
                    {testScanLoading ? '計測中...' : 'テスト読み取りを記録する'}
                  </button>
                  {testScanResult === 'success' && (
                    <span className="text-xs text-green-400 flex items-center gap-1">
                      <CheckCircle size={12} /> 計測確認済み — 読み取り数に反映されました
                    </span>
                  )}
                  {testScanResult === 'fail' && (
                    <span className="text-xs text-red-400 flex items-center gap-1">
                      <AlertTriangle size={12} /> 計測失敗 — サーバーに接続できません
                    </span>
                  )}
                </div>
              </div>

              {/* スキャンログ */}
              {scanLogsLoading ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>ログ読み込み中...</p>
              ) : scanLogs.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    直近の読み取りログ（{scanLogs.length}件）
                  </p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {scanLogs.map((log, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs px-2 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
                        <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${log.isTest ? 'text-blue-400 bg-blue-500/10' : 'text-green-400 bg-green-500/10'}`}>
                          {log.isTest ? 'テスト' : 'スキャン'}
                        </span>
                        <span style={{ color: 'var(--text)' }}>{log.device}</span>
                        <span className="flex-1" style={{ color: 'var(--text-muted)' }}>
                          {new Date(log.readAt).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>まだ読み取りログがありません。上のボタンでテスト計測できます。</p>
              )}
            </div>
          )}

          {/* Info */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: '配布エリア', value: selected.area || '—' },
              { label: '配布予定枚数', value: selected.plannedCount ? `${selected.plannedCount.toLocaleString()}枚` : '—' },
              { label: '配布期間', value: selected.startDate ? `${selected.startDate} 〜 ${selected.endDate || '—'}` : '—' },
              { label: '作成日', value: selected.createdAt },
              { label: '合計費用', value: totalCost ? `¥${totalCost.toLocaleString()}` : '—' },
              { label: 'CTA文言', value: selected.ctaText || '—' },
            ].map(r => (
              <div key={r.label} className="rounded-lg p-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
                <div className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>{r.label}</div>
                <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>{r.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── LIST VIEW ────────────────────────────────────────────────────────────
  return (
    <div className="max-w-4xl space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg flex items-center gap-2 text-white"
          style={{ background: toast.type === 'success' ? '#16a34a' : toast.type === 'error' ? '#dc2626' : '#2563eb' }}>
          {toast.msg}
        </div>
      )}
      {deleteTarget && (
        <DeleteModal qr={deleteTarget} onClose={() => setDeleteTarget(null)}
          onPause={() => handlePause(deleteTarget)}
          onExclude={() => handleExclude(deleteTarget)}
          onDelete={() => handleDelete(deleteTarget)} />
      )}

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>QRコード管理</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>チラシに貼るQRコードを作成・管理します</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowDomainSettings(s => !s)}
            className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            <Settings size={13} /> ドメイン設定
          </button>
          <button onClick={() => { setForm(emptyForm()); setFormUrlError(null); setView('create'); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl">
            <Plus size={15} /> QRコードを作成
          </button>
        </div>
      </div>

      {showDomainSettings && (
        <div className="rounded-xl p-5 space-y-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2">
            <Globe size={16} className="text-blue-400" />
            <h2 className="font-semibold text-sm" style={{ color: 'var(--text)' }}>QR計測サーバーの設定</h2>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            QRコードのリンク先をこのサーバー経由にすることで、スキャン数を自動計測できます。
          </p>
          {/* ローカルサーバーのクイック設定 */}
          <div className="rounded-lg p-3 space-y-2" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)' }}>
            <p className="text-xs font-semibold text-blue-400">📡 このアプリのサーバーを使う（社内Wi-Fi向け）</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              同じWi-Fiに繋がったスマホでスキャンすれば自動計測されます。
            </p>
            <div className="flex gap-2 flex-wrap">
              {serverLocalIp && (
                <button
                  onClick={() => setDomainInput(`http://${serverLocalIp}:3001`)}
                  className="text-xs px-3 py-1.5 rounded-lg font-semibold text-green-400"
                  style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
                  ✅ http://{serverLocalIp}:3001（推奨・スマホ対応）
                </button>
              )}
              <button
                onClick={() => setDomainInput('http://localhost:3001')}
                className="text-xs px-3 py-1.5 rounded-lg font-semibold text-blue-400"
                style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)' }}>
                http://localhost:3001（PCのみ）
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <input type="url" value={domainInput} onChange={e => setDomainInput(e.target.value)}
              placeholder="https://あなたのサーバー.com  または  http://localhost:3001"
              className="flex-1 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
            <button onClick={handleSaveDomain} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 font-semibold">保存</button>
            <button onClick={() => setShowDomainSettings(false)} className="text-sm px-3 py-2 rounded-lg border" style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>閉じる</button>
          </div>
          {domainInput && <UrlErrorMsg err={validateDomain(domainInput)} label="ドメイン" />}
          {publicDomain && (
            <button onClick={() => setDomainInput('')} className="text-xs text-red-400 hover:underline">設定を解除する</button>
          )}
        </div>
      )}

      {!publicDomain && !showDomainSettings && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
          <CheckCircle size={15} className="text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs text-blue-400 font-semibold">手動入力モード</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>各カードの「読み取り数を入力」ボタンでスキャン数を手動で更新できます。自動計測するには「ドメイン設定」を押してください。</p>
          </div>
        </div>
      )}

      {publicDomain && !showDomainSettings && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}>
          <CheckCircle size={15} className="text-green-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-green-400 font-semibold">自動計測モード（30秒ごとに同期）</p>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>計測URL: {publicDomain}/r/:id</p>
          </div>
        </div>
      )}

      {qrCodes.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <QrCode size={48} className="opacity-20 mb-4" style={{ color: 'var(--text-muted)' }} />
          <p className="font-medium mb-1" style={{ color: 'var(--text)' }}>QRコードがまだ登録されていません</p>
          <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>チラシごとに専用のQRコードを作成してください</p>
          <button onClick={() => { setForm(emptyForm()); setFormUrlError(null); setView('create'); }}
            className="bg-blue-600 text-white text-sm px-6 py-2.5 rounded-xl hover:bg-blue-700 font-semibold">
            最初のQRコードを作成
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {qrCodes.map(qr => {
            const scanRate = qr.plannedCount > 0 ? (qr.scans / qr.plannedCount * 100).toFixed(2) : null;
            const dest = DESTINATIONS.find(d => d.value === qr.destination);
            const qrStatus = qr.status || 'active';
            return (
              <div key={qr.id} className={`rounded-xl p-4 space-y-3 ${qrStatus === 'paused' ? 'opacity-60' : ''}`}
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                {/* Top row: icon + name + status */}
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center mt-0.5"
                    style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <QrCode size={20} style={{ color: 'var(--text-muted)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      <span className="font-semibold text-sm truncate" style={{ color: 'var(--text)' }}>{qr.name}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium shrink-0 ${STATUS_COLORS[qrStatus]}`}>
                        {STATUS_LABELS[qrStatus]}
                      </span>
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{qr.flyerName || '—'} → {dest?.label}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{qr.area} {qr.startDate}</p>
                  </div>
                </div>
                {/* Stats row + inline scan input */}
                <div className="flex gap-3 items-end flex-wrap">
                  <div className="text-center min-w-[56px]">
                    <div className="text-xl font-bold" style={{ color: 'var(--text)' }}>{qr.scans}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>読み取り</div>
                  </div>
                  <div className="text-center min-w-[56px]">
                    <div className="text-xl font-bold" style={{ color: 'var(--text)' }}>{scanRate ? `${scanRate}%` : '—'}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>読取率</div>
                  </div>
                  <div className="text-center min-w-[56px]">
                    <div className="text-xl font-bold" style={{ color: 'var(--text)' }}>{qr.inquiries}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>問い合わせ</div>
                  </div>
                  {/* スキャン数手動更新 */}
                  {!publicDomain && (
                    <InlineScanInput
                      current={qr.scans}
                      onSave={val => { updateQr(qr.id, { scans: val }); showToast(`読み取り数を${val}件に更新しました`); }}
                    />
                  )}
                </div>
                {/* Action buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button onClick={() => { setSelectedId(qr.id); setView('detail'); }}
                    className="text-xs px-3 py-1.5 rounded-lg border"
                    style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    詳細
                  </button>
                  <button onClick={() => { setSelectedId(qr.id); setForm(qrToForm(qr)); setFormUrlError(null); setView('edit'); }}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border"
                    style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    <Edit2 size={11} /> 編集
                  </button>
                  {qrStatus === 'paused' ? (
                    <button onClick={() => updateQr(qr.id, { status: 'active', includeInAnalysis: true })}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-green-400 border border-green-500/30">
                      <Play size={11} /> 再開
                    </button>
                  ) : (
                    <button onClick={() => updateQr(qr.id, { status: 'paused', includeInAnalysis: false })}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border"
                      style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                      <Pause size={11} /> 停止
                    </button>
                  )}
                  <button onClick={() => setDeleteTarget(qr)}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-red-400 border border-red-500/30">
                    <Trash2 size={11} /> 削除
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>
        {label}{hint && <span className="font-normal ml-1 text-xs opacity-70">— {hint}</span>}
      </label>
      {children}
    </div>
  );
}

function CInput({ value, onChange, placeholder, type = 'text' }: { value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className="w-full rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
  );
}
