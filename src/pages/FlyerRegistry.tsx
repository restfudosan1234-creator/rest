import { useState } from 'react';
import type { AppState, FlyerEntry } from '../types';
import { Plus, Upload, ArrowLeft, AlertTriangle, ChevronRight, TrendingDown, Edit2, Trash2, X, FileText, Link, BarChart2, Save } from 'lucide-react';

interface Props { state: AppState; onUpdate: (s: Partial<AppState>) => void; }
type View = 'list' | 'register' | 'edit' | 'analysis' | 'complete';

const emptyForm = (): Omit<FlyerEntry, 'id' | 'createdAt'> => ({
  name: '', imageDataUrl: undefined, fileType: undefined, fileName: undefined,
  area: '', count: 0, startDate: '', endDate: '',
  target: '', appeal: '', ctaText: '',
  linkedQRIds: [], adCost: 0, printCost: 0, distributionCost: 0, notes: '',
  qrScans: 0, arrivals: 0, lineRegistrations: 0, hpVisits: 0,
  formReach: 0, inquiries: 0, appointments: 0, visits: 0, contracts: 0,
});

function entryToForm(e: FlyerEntry): Omit<FlyerEntry, 'id' | 'createdAt'> {
  return {
    name: e.name, imageDataUrl: e.imageDataUrl, fileType: e.fileType, fileName: e.fileName,
    area: e.area, count: e.count, startDate: e.startDate, endDate: e.endDate,
    target: e.target, appeal: e.appeal, ctaText: e.ctaText,
    linkedQRIds: e.linkedQRIds, adCost: e.adCost, printCost: e.printCost,
    distributionCost: e.distributionCost, notes: e.notes,
    qrScans: e.qrScans, arrivals: e.arrivals, lineRegistrations: e.lineRegistrations,
    hpVisits: e.hpVisits, formReach: e.formReach, inquiries: e.inquiries,
    appointments: e.appointments, visits: e.visits, contracts: e.contracts,
  };
}

interface FunnelStep { label: string; value: number; rate?: string; rateLabel?: string; }

function buildFunnel(f: FlyerEntry): FunnelStep[] {
  return [
    { label: '配布枚数', value: f.count },
    { label: 'QR読み取り', value: f.qrScans, rate: f.count > 0 ? (f.qrScans / f.count * 100).toFixed(2) + '%' : '—', rateLabel: '読み取り率' },
    { label: '遷移先到達', value: f.arrivals, rate: f.qrScans > 0 ? (f.arrivals / f.qrScans * 100).toFixed(0) + '%' : '—', rateLabel: '到達率' },
    { label: 'LINE登録/HP閲覧', value: f.lineRegistrations + f.hpVisits, rate: f.arrivals > 0 ? ((f.lineRegistrations + f.hpVisits) / f.arrivals * 100).toFixed(0) + '%' : '—', rateLabel: 'アクション率' },
    { label: '問い合わせ', value: f.inquiries, rate: (f.lineRegistrations + f.hpVisits) > 0 ? (f.inquiries / (f.lineRegistrations + f.hpVisits) * 100).toFixed(1) + '%' : '—', rateLabel: '問い合わせ率' },
    { label: '来店', value: f.visits, rate: f.inquiries > 0 ? (f.visits / f.inquiries * 100).toFixed(0) + '%' : '—', rateLabel: '来店率' },
    { label: '成約', value: f.contracts, rate: f.visits > 0 ? (f.contracts / f.visits * 100).toFixed(0) + '%' : '—', rateLabel: '成約率' },
  ];
}

function findBiggestDrop(steps: FunnelStep[]): number {
  let maxDrop = 0; let maxIdx = -1;
  for (let i = 1; i < steps.length; i++) {
    const prev = steps[i - 1].value;
    if (prev === 0) continue;
    const drop = prev - steps[i].value;
    if (drop > maxDrop) { maxDrop = drop; maxIdx = i; }
  }
  return maxIdx;
}

function getAIJudgment(f: FlyerEntry): string {
  const steps = buildFunnel(f);
  const dropIdx = findBiggestDrop(steps);
  const scanRate = f.count > 0 ? f.qrScans / f.count * 100 : 0;
  const lineRate = f.arrivals > 0 ? f.lineRegistrations / f.arrivals * 100 : 0;
  const totalCost = f.adCost + f.printCost + f.distributionCost;
  const costPerInquiry = f.inquiries > 0 ? Math.round(totalCost / f.inquiries) : 0;
  if (scanRate < 1.0) {
    return `QR読み取り率が${scanRate.toFixed(2)}%と低い状態です（目標1.5%以上）。${f.count.toLocaleString()}枚配布してQR読み取りが${f.qrScans}件にとどまっています。\n\nチラシ自体の改善が必要です。QRコードのサイズ・位置・周辺の誘導文言・オファー内容を見直してください。\n\nQRを拡大（最低3×3cm）し、「無料相談はこちら」より「相続で損しない無料診断はこちら」などより具体的な文言に変更することを推奨します。`;
  }
  if (dropIdx === 3 && lineRate < 15) {
    return `QR読み取り${f.qrScans}件に対してLINE登録は${f.lineRegistrations}件（${lineRate.toFixed(1)}%）と少ない状態です。\n\nチラシ自体は反応が出ています。問題はQRを読んだ後の遷移先にある可能性が高いです。\n\nLINE登録画面の特典・登録理由・初回メッセージを改善してください。「無料相談」より「相続不動産チェックリスト（無料）プレゼント」など具体的な特典を設定することを推奨します。`;
  }
  if (dropIdx === 4 && f.lineRegistrations > 10) {
    return `LINE登録${f.lineRegistrations}件に対して問い合わせが${f.inquiries}件のみです。登録後に相談メッセージを送ってもらえていません。\n\nLINE登録後の初回自動返信に「3択ボタン」を設置し、相談への壁を下げることを推奨します。「不動産売却の相談」「実家・空き家の相続相談」「まずは資料だけ見たい」の3択が効果的です。`;
  }
  if (f.inquiries > 0) {
    return `問い合わせ${f.inquiries}件を獲得しています。${totalCost > 0 ? `1件あたりの費用は${costPerInquiry.toLocaleString()}円です。` : ''}${steps[dropIdx] ? `最も落ちている部分は「${steps[dropIdx - 1]?.label} → ${steps[dropIdx].label}」です。ここを改善することで成果が伸びる可能性があります。` : ''}`;
  }
  return '配布数や流入数を入力して分析を開始してください。';
}

// ─── サムネイル表示コンポーネント ───────────────────────────────────────────
function FlyerThumbnail({ entry, size = 'md' }: { entry: Pick<FlyerEntry, 'imageDataUrl' | 'fileType' | 'fileName' | 'name'>; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = size === 'sm' ? 'w-14 h-18' : size === 'lg' ? 'w-32 h-40' : 'w-20 h-26';
  const isPDF = entry.fileType === 'application/pdf' || (entry.imageDataUrl?.startsWith('data:application/pdf'));

  if (entry.imageDataUrl && !isPDF) {
    return <img src={entry.imageDataUrl} alt={entry.name} className={`${sizeClass} object-cover rounded-lg border border-slate-200 flex-shrink-0`} style={{ width: size === 'sm' ? 56 : size === 'lg' ? 128 : 80, height: size === 'sm' ? 72 : size === 'lg' ? 160 : 104 }} />;
  }
  if (isPDF) {
    return (
      <div className="flex-shrink-0 bg-red-50 border border-red-200 rounded-lg flex flex-col items-center justify-center gap-1" style={{ width: size === 'sm' ? 56 : size === 'lg' ? 128 : 80, height: size === 'sm' ? 72 : size === 'lg' ? 160 : 104 }}>
        <FileText size={size === 'sm' ? 20 : 28} className="text-red-500" />
        <span className="text-xs font-bold text-red-600">PDF</span>
        {entry.fileName && size !== 'sm' && <span className="text-xs text-red-400 text-center px-1 leading-tight break-all" style={{ fontSize: 9 }}>{entry.fileName.replace(/\.pdf$/i, '')}</span>}
      </div>
    );
  }
  return (
    <div className="flex-shrink-0 bg-slate-100 rounded-lg flex items-center justify-center" style={{ width: size === 'sm' ? 56 : size === 'lg' ? 128 : 80, height: size === 'sm' ? 72 : size === 'lg' ? 160 : 104 }}>
      <Upload size={size === 'sm' ? 16 : 24} className="text-slate-400" />
    </div>
  );
}

// ─── 削除確認モーダル ─────────────────────────────────────────────────────────
function DeleteModal({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div>
            <p className="font-bold text-slate-800">チラシを削除しますか？</p>
            <p className="text-xs text-slate-500 mt-0.5">「{name}」</p>
          </div>
          <button onClick={onCancel} className="ml-auto text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <p className="text-sm text-slate-600 mb-5">削除すると元に戻せません。このチラシの分析データも失われます。</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50">キャンセル</button>
          <button onClick={onConfirm} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold">削除する</button>
        </div>
      </div>
    </div>
  );
}

// ─── フォームパーツ ───────────────────────────────────────────────────────────
function F({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 block mb-1">
        {label}{hint && <span className="font-normal text-slate-400 ml-1">— {hint}</span>}
      </label>
      {children}
    </div>
  );
}
function I({ value, onChange, placeholder, type = 'text' }: { value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />;
}
function CostCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-3 ${highlight ? 'bg-red-50 border border-red-200' : 'bg-slate-50 border border-slate-100'}`}>
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className={`text-lg font-bold ${highlight ? 'text-red-600' : 'text-slate-900'}`}>{value}</div>
    </div>
  );
}
function Stat({ label, value, sub, warn }: { label: string; value: number | string; sub?: string; warn?: boolean }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`text-base font-bold ${warn ? 'text-red-600' : 'text-slate-900'}`}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
      {sub && <div className={`text-xs ${warn ? 'text-red-500' : 'text-slate-400'}`}>{sub}</div>}
    </div>
  );
}

// ─── アップロードエリア ───────────────────────────────────────────────────────
function UploadArea({ form, onFileChange }: {
  form: { imageDataUrl?: string; fileType?: string; fileName?: string };
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const isPDF = form.fileType === 'application/pdf' || form.imageDataUrl?.startsWith('data:application/pdf');
  return (
    <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-blue-400 bg-slate-50 overflow-hidden transition-colors">
      {form.imageDataUrl
        ? isPDF
          ? <div className="flex flex-col items-center gap-2 p-4">
              <div className="w-12 h-14 bg-red-100 border border-red-300 rounded-lg flex flex-col items-center justify-center gap-1">
                <FileText size={20} className="text-red-500" />
                <span className="text-xs font-bold text-red-600">PDF</span>
              </div>
              <span className="text-xs text-slate-600 text-center break-all max-w-xs">{form.fileName || 'ファイル.pdf'}</span>
              <span className="text-xs text-blue-500">クリックして差し替える</span>
            </div>
          : <div className="relative w-full h-full">
              <img src={form.imageDataUrl} alt="preview" className="w-full h-full object-contain" />
              <div className="absolute inset-0 bg-black/0 hover:bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-xl">
                <span className="text-white text-xs font-medium bg-black/50 px-2 py-1 rounded">クリックして差し替える</span>
              </div>
            </div>
        : <>
            <Upload size={24} className="text-slate-400 mb-2" />
            <span className="text-sm text-slate-500 font-medium">クリックして画像またはPDFをアップロード</span>
            <span className="text-xs text-slate-400 mt-1">JPEG・PNG・WEBP・PDF に対応</span>
          </>
      }
      <input type="file" accept="image/jpeg,image/png,image/webp,.pdf,application/pdf" className="hidden" onChange={onFileChange} />
    </label>
  );
}

// ─── チラシフォーム（登録・編集共通）────────────────────────────────────────
function FlyerForm({
  form, setF, qrCodes, onSubmit, onCancel, isEdit,
}: {
  form: Omit<FlyerEntry, 'id' | 'createdAt'>;
  setF: (k: string, v: unknown) => void;
  qrCodes: AppState['qrCodes'];
  onSubmit: () => void;
  onCancel: () => void;
  isEdit: boolean;
}) {
  const totalCost = (Number(form.adCost) || 0) + (Number(form.printCost) || 0) + (Number(form.distributionCost) || 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setF('fileName', file.name);
    setF('fileType', file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'));
    if (!form.name) {
      setF('name', file.name.replace(/\.[^.]+$/, ''));
    }
    const reader = new FileReader();
    reader.onload = ev => setF('imageDataUrl', ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <F label="チラシ名 *">
        <I value={form.name} onChange={v => setF('name', v)} placeholder="例：相続不動産相談チラシ A4版（2026年6月）" />
      </F>

      <F label="チラシ画像またはPDF（JPEG / PNG / WEBP / PDF）">
        <UploadArea form={form} onFileChange={handleFileChange} />
      </F>

      <div className="grid grid-cols-2 gap-4">
        <F label="配布エリア"><I value={form.area} onChange={v => setF('area', v)} placeholder="豊橋市北部" /></F>
        <F label="配布予定枚数"><I value={form.count || ''} onChange={v => setF('count', Number(v))} type="number" placeholder="3000" /></F>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <F label="配布開始日"><I value={form.startDate} onChange={v => setF('startDate', v)} type="date" /></F>
        <F label="配布終了日"><I value={form.endDate} onChange={v => setF('endDate', v)} type="date" /></F>
      </div>
      <F label="ターゲット"><I value={form.target} onChange={v => setF('target', v)} placeholder="例：50〜70代・実家相続検討者" /></F>
      <F label="目的（訴えたい内容）"><I value={form.appeal} onChange={v => setF('appeal', v)} placeholder="例：相続不動産で損しない3つのポイント" /></F>
      <F label="CTA文言"><I value={form.ctaText} onChange={v => setF('ctaText', v)} placeholder="例：無料相談はこちら" /></F>

      <F label="貼り付けたQRコード" hint="このチラシに使用したQRコードを選択">
        {qrCodes.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">QRコードが登録されていません。先にQRコード管理から作成してください。</p>
        ) : (
          <div className="space-y-2">
            {qrCodes.map(qr => (
              <label key={qr.id} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input type="checkbox" checked={form.linkedQRIds.includes(qr.id)}
                  onChange={e => {
                    const ids = e.target.checked ? [...form.linkedQRIds, qr.id] : form.linkedQRIds.filter(i => i !== qr.id);
                    setF('linkedQRIds', ids);
                  }} className="accent-blue-600" />
                <div>
                  <div className="text-sm font-medium text-slate-800">{qr.name}</div>
                  <div className="text-xs text-slate-400">{qr.destination} — {qr.destinationUrl.slice(0, 40)}</div>
                </div>
              </label>
            ))}
          </div>
        )}
      </F>

      <div className="border-t border-slate-100 pt-4">
        <p className="text-sm font-semibold text-slate-700 mb-3">費用</p>
        <div className="grid grid-cols-3 gap-3">
          <F label="広告費（円）"><I value={form.adCost || ''} onChange={v => setF('adCost', Number(v))} type="number" placeholder="0" /></F>
          <F label="印刷費（円）"><I value={form.printCost || ''} onChange={v => setF('printCost', Number(v))} type="number" placeholder="45000" /></F>
          <F label="配布費（円）"><I value={form.distributionCost || ''} onChange={v => setF('distributionCost', Number(v))} type="number" placeholder="75000" /></F>
        </div>
        {totalCost > 0 && (
          <div className="mt-2 text-right text-sm font-semibold text-slate-700">
            合計費用：<span className="text-lg text-slate-900">{totalCost.toLocaleString()}円</span>
          </div>
        )}
      </div>

      <F label="備考">
        <textarea value={form.notes} onChange={e => setF('notes', e.target.value)} rows={2}
          placeholder="配布方法・特記事項など"
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
      </F>

      <div className="flex gap-3 pt-2">
        <button onClick={onCancel} className="px-5 py-3 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50">
          キャンセル
        </button>
        <button onClick={onSubmit} disabled={!form.name}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold py-3 rounded-xl text-sm">
          {isEdit ? '変更を保存する' : 'チラシを登録する'}
        </button>
      </div>
    </div>
  );
}

// ─── メインコンポーネント ─────────────────────────────────────────────────────
export default function FlyerRegistry({ state, onUpdate }: Props) {
  const [view, setView] = useState<View>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [deleteTarget, setDeleteTarget] = useState<FlyerEntry | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const allEntries = state.flyerEntries || [];
  const entries = allEntries.filter(e => e.status !== 'deleted');
  const allQrCodes = state.qrCodes || [];
  const qrCodes = allQrCodes.filter(q => q.status !== 'deleted');
  const selected = entries.find(f => f.id === selectedId);

  const setF = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleRegister = () => {
    const entry: FlyerEntry = {
      ...form,
      id: `fe${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'active',
    };
    onUpdate({ flyerEntries: [...allEntries, entry] });
    setSelectedId(entry.id);
    setView('complete');
  };

  const handleSaveEdit = () => {
    if (!selectedId) return;
    onUpdate({ flyerEntries: allEntries.map(e => e.id === selectedId ? { ...e, ...form } : e) });
    showToast('チラシ情報を更新しました');
    setView('analysis');
  };

  const handleDelete = (entry: FlyerEntry) => {
    onUpdate({ flyerEntries: entries.map(e => e.id === entry.id ? { ...e, status: 'deleted' as const } : e) });
    setDeleteTarget(null);
    showToast(`「${entry.name}」を削除しました`, 'error');
    if (selectedId === entry.id) { setSelectedId(null); setView('list'); }
  };

  const handleUpdateStats = (id: string, field: keyof FlyerEntry, value: number) => {
    onUpdate({ flyerEntries: allEntries.map(e => e.id === id ? { ...e, [field]: value } : e) });
  };

  // ── 登録完了画面 ─────────────────────────────────────────────────────────────
  if (view === 'complete' && selected) {
    const linkedQRs = qrCodes.filter(q => selected.linkedQRIds.includes(q.id));
    return (
      <div className="max-w-2xl space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✅</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">チラシを登録しました</h2>
          <p className="text-sm text-slate-500">登録内容は一覧からいつでも編集・分析できます</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">登録内容</p>
          <div className="flex gap-4 items-start">
            <FlyerThumbnail entry={selected} size="md" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-800">{selected.name}</p>
              <p className="text-xs text-slate-400">ファイル形式：{selected.fileType?.includes('pdf') ? 'PDF' : selected.fileType ? '画像' : '—'}</p>
              <p className="text-xs text-slate-400">登録日：{selected.createdAt}</p>
              <p className="text-xs text-slate-400">配布エリア：{selected.area || '—'}</p>
              <p className="text-xs text-slate-400">配布予定枚数：{selected.count ? selected.count.toLocaleString() + '枚' : '—'}</p>
              {linkedQRs.length > 0 && <p className="text-xs text-slate-400">紐づきQR：{linkedQRs.map(q => q.name).join('、')}</p>}
            </div>
          </div>
        </div>
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
          <p className="text-sm font-semibold text-slate-700 mb-3">次にやること</p>
          <ol className="space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold shrink-0">1</span>QRコードを紐づける</li>
            <li className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold shrink-0">2</span>配布枚数・エリアを入力する</li>
            <li className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold shrink-0">3</span>配布後に実績数値を入力して分析する</li>
          </ol>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => setView('edit')} className="py-3 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-2">
            <Edit2 size={15} /> チラシを編集する
          </button>
          <button onClick={() => { setSelectedId(selected.id); setView('analysis'); }} className="py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 flex items-center justify-center gap-2">
            <BarChart2 size={15} /> 分析画面を開く
          </button>
        </div>
        <button onClick={() => setView('list')} className="w-full py-2.5 text-sm text-slate-500 hover:text-slate-700">
          ← チラシ一覧に戻る
        </button>
      </div>
    );
  }

  // ── 登録フォーム ─────────────────────────────────────────────────────────────
  if (view === 'register') {
    return (
      <div className="max-w-2xl space-y-6">
        <button onClick={() => setView('list')} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
          <ArrowLeft size={14} /> 一覧に戻る
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">チラシを登録する</h1>
          <p className="text-sm text-slate-500 mt-1">作成済みのチラシを登録して、QRコードや流入数と紐づけて管理します。</p>
        </div>
        <FlyerForm form={form} setF={setF} qrCodes={qrCodes} onSubmit={handleRegister} onCancel={() => setView('list')} isEdit={false} />
      </div>
    );
  }

  // ── 編集画面（専用・タブ付き）────────────────────────────────────────────────
  if (view === 'edit' && selected) {
    const editTabs = ['基本情報', '費用', '実績入力'] as const;
    type EditTab = typeof editTabs[number];
    const EditScreen = () => {
      const [tab, setTab] = useState<EditTab>('基本情報');
      const totalCost = (Number(form.adCost) || 0) + (Number(form.printCost) || 0) + (Number(form.distributionCost) || 0);

      const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setF('fileName', file.name);
        setF('fileType', file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'));
        const reader = new FileReader();
        reader.onload = ev => setF('imageDataUrl', ev.target?.result as string);
        reader.readAsDataURL(file);
      };

      return (
        <div className="max-w-2xl">
          {toast && (
            <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg text-white"
              style={{ background: toast.type === 'success' ? '#16a34a' : toast.type === 'error' ? '#dc2626' : '#2563eb' }}>
              {toast.msg}
            </div>
          )}

          {/* ヘッダー */}
          <div className="flex items-center gap-3 mb-5">
            <button onClick={() => setView('analysis')} className="text-sm text-blue-600 hover:underline flex items-center gap-1 flex-shrink-0">
              <ArrowLeft size={14} /> 戻る
            </button>
            <div className="flex items-center gap-3 flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-4 py-3">
              <FlyerThumbnail entry={selected} size="sm" />
              <div className="min-w-0">
                <p className="text-xs text-slate-400">編集中</p>
                <p className="font-semibold text-slate-800 text-sm truncate">{selected.name}</p>
              </div>
            </div>
            <button onClick={handleSaveEdit}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 flex-shrink-0">
              <Save size={14} /> 保存する
            </button>
          </div>

          {/* タブ */}
          <div className="flex border-b border-slate-200 mb-5">
            {editTabs.map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}>
                {t}
              </button>
            ))}
          </div>

          {/* 基本情報タブ */}
          {tab === '基本情報' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">チラシ名 <span className="text-red-500">*</span></label>
                <input value={form.name} onChange={e => setF('name', e.target.value)}
                  placeholder="例：相続不動産相談チラシ A4版（2026年6月）"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">チラシ画像・PDF</label>
                <UploadArea form={form} onFileChange={handleFileChange} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">配布エリア</label>
                  <input value={form.area} onChange={e => setF('area', e.target.value)}
                    placeholder="豊橋市北部"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">配布予定枚数</label>
                  <input type="number" value={form.count || ''} onChange={e => setF('count', Number(e.target.value))}
                    placeholder="3000"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">配布開始日</label>
                  <input type="date" value={form.startDate} onChange={e => setF('startDate', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">配布終了日</label>
                  <input type="date" value={form.endDate} onChange={e => setF('endDate', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">ターゲット</label>
                <input value={form.target} onChange={e => setF('target', e.target.value)}
                  placeholder="例：50〜70代・実家相続検討者"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">訴えたい内容（目的）</label>
                <input value={form.appeal} onChange={e => setF('appeal', e.target.value)}
                  placeholder="例：相続不動産で損しない3つのポイント"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">CTA文言（行動を促す言葉）</label>
                <input value={form.ctaText} onChange={e => setF('ctaText', e.target.value)}
                  placeholder="例：無料相談はこちら"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-2">紐づけるQRコード</label>
                {qrCodes.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">QRコードがまだありません。先にQRコード管理から作成してください。</p>
                ) : (
                  <div className="space-y-2">
                    {qrCodes.map(qr => (
                      <label key={qr.id} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={form.linkedQRIds.includes(qr.id)}
                          onChange={e => {
                            const ids = e.target.checked ? [...form.linkedQRIds, qr.id] : form.linkedQRIds.filter(i => i !== qr.id);
                            setF('linkedQRIds', ids);
                          }} className="accent-blue-600" />
                        <div>
                          <div className="text-sm font-medium text-slate-800">{qr.name}</div>
                          <div className="text-xs text-slate-400">{qr.destination} — スキャン {qr.scans}件</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">備考</label>
                <textarea value={form.notes} onChange={e => setF('notes', e.target.value)} rows={2}
                  placeholder="配布方法・特記事項など"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
            </div>
          )}

          {/* 費用タブ */}
          {tab === '費用' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <p className="text-xs text-slate-500">チラシにかかった費用を入力してください。1件あたりのコストが自動計算されます。</p>
              <div className="grid grid-cols-1 gap-4">
                {([
                  ['adCost', '広告費', 'ポスティング会社への依頼費など'],
                  ['printCost', '印刷費', 'チラシの印刷・制作費'],
                  ['distributionCost', '配布費', '配布スタッフ・交通費など'],
                ] as [keyof FlyerEntry, string, string][]).map(([key, label, hint]) => (
                  <div key={key}>
                    <label className="text-xs font-medium text-slate-600 block mb-1">{label}（円）<span className="font-normal text-slate-400 ml-1">— {hint}</span></label>
                    <input type="number" value={(form[key] as number) || ''}
                      onChange={e => setF(key, Number(e.target.value))}
                      placeholder="0"
                      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                ))}
              </div>
              {totalCost > 0 && (
                <div className="rounded-xl p-4 bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">合計費用</span>
                    <span className="font-bold text-slate-900">¥{totalCost.toLocaleString()}</span>
                  </div>
                  {form.count > 0 && (
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>1枚あたり</span>
                      <span>¥{(totalCost / form.count).toFixed(1)}</span>
                    </div>
                  )}
                  {(form.qrScans as number) > 0 && (
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>1スキャンあたり</span>
                      <span>¥{Math.round(totalCost / (form.qrScans as number)).toLocaleString()}</span>
                    </div>
                  )}
                  {(form.inquiries as number) > 0 && (
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">1問い合わせあたり</span>
                      <span className="text-blue-700">¥{Math.round(totalCost / (form.inquiries as number)).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 実績入力タブ */}
          {tab === '実績入力' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <p className="text-xs text-slate-500">チラシを配布した後の実績数値を入力してください。ファネル分析の精度が上がります。</p>
              <div className="space-y-3">
                {([
                  ['qrScans', 'QR読み取り数', 'チラシのQRコードをスキャンした人数'],
                  ['arrivals', '遷移先到達数', 'QR先のページに到達した人数'],
                  ['lineRegistrations', 'LINE登録数', 'LINEに登録した人数'],
                  ['hpVisits', 'HP閲覧数', 'ホームページを閲覧した人数'],
                  ['formReach', 'フォーム到達数', '問い合わせフォームを開いた人数'],
                  ['inquiries', '問い合わせ数', '実際に問い合わせが来た件数'],
                  ['appointments', '予約数', '来店・相談の予約が入った件数'],
                  ['visits', '来店数', '実際に来店した件数'],
                  ['contracts', '成約数', '成約・契約になった件数'],
                ] as [keyof FlyerEntry, string, string][]).map(([key, label, hint]) => (
                  <div key={key} className="flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-700">{label}</div>
                      <div className="text-xs text-slate-400">{hint}</div>
                    </div>
                    <input type="number" value={(form[key] as number) || ''}
                      onChange={e => setF(key, Number(e.target.value))}
                      placeholder="0"
                      className="w-24 border border-slate-200 rounded-lg px-3 py-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <span className="text-xs text-slate-400 w-4">件</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 下部ボタン */}
          <div className="flex gap-3 mt-5">
            <button onClick={() => setView('analysis')}
              className="px-5 py-3 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50">
              キャンセル
            </button>
            <button onClick={handleSaveEdit} disabled={!form.name}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold py-3 rounded-xl text-sm">
              <Save size={15} /> 変更を保存する
            </button>
            <button onClick={() => setDeleteTarget(selected)}
              className="px-4 py-3 border border-red-200 rounded-xl text-sm text-red-500 hover:bg-red-50">
              <Trash2 size={15} />
            </button>
          </div>
          {deleteTarget && (
            <DeleteModal name={deleteTarget.name} onConfirm={() => handleDelete(deleteTarget)} onCancel={() => setDeleteTarget(null)} />
          )}
        </div>
      );
    };
    return <EditScreen />;
  }

  // ── 分析詳細 ─────────────────────────────────────────────────────────────────
  if (view === 'analysis' && selected) {
    const steps = buildFunnel(selected);
    const dropIdx = findBiggestDrop(steps);
    const totalCost = selected.adCost + selected.printCost + selected.distributionCost;
    const linkedQRs = qrCodes.filter(q => selected.linkedQRIds.includes(q.id));
    const aiText = getAIJudgment(selected);

    return (
      <div className="max-w-2xl space-y-6">
        {toast && (
          <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg text-white"
            style={{ background: toast.type === 'success' ? '#16a34a' : toast.type === 'error' ? '#dc2626' : '#2563eb' }}>
            {toast.msg}
          </div>
        )}
        <button onClick={() => setView('list')} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
          <ArrowLeft size={14} /> 一覧に戻る
        </button>

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <FlyerThumbnail entry={selected} size="md" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">{selected.name}</h1>
              <p className="text-sm text-slate-500 mt-0.5">{selected.area} / {selected.count.toLocaleString()}枚 / {selected.startDate} 〜 {selected.endDate}</p>
              <div className="flex gap-2 mt-1">
                {selected.fileType?.includes('pdf') && <span className="text-xs bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded">PDF</span>}
                <span className="text-xs text-slate-400">登録日：{selected.createdAt}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button onClick={() => { setForm(entryToForm(selected)); setView('edit'); }}
              className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
              <Edit2 size={14} /> 編集
            </button>
            <button onClick={() => setDeleteTarget(selected)}
              className="flex items-center gap-1.5 px-3 py-2 border border-red-200 rounded-lg text-sm text-red-600 hover:bg-red-50">
              <Trash2 size={14} /> 削除
            </button>
          </div>
        </div>

        {linkedQRs.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5"><Link size={12} />紐づきQRコード</p>
            {linkedQRs.map(qr => (
              <div key={qr.id} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800">{qr.name}</div>
                  <div className="text-xs text-slate-400">{qr.destination} — {qr.area}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-900">{qr.scans}</div>
                  <div className="text-xs text-slate-400">読み取り</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-semibold text-slate-700 mb-4">流入ファネル（集客の流れ）</p>
          <div className="space-y-2">
            {steps.map((step, i) => {
              const isMax = selected.count > 0 ? selected.count : 1;
              const pct = (step.value / isMax) * 100;
              const isBigDrop = i === dropIdx;
              return (
                <div key={step.label}>
                  {i > 0 && (
                    <div className="flex items-center gap-2 py-1 pl-4">
                      <TrendingDown size={12} className={isBigDrop ? 'text-red-500' : 'text-slate-300'} />
                      {step.rate && (
                        <span className={`text-xs ${isBigDrop ? 'text-red-600 font-semibold' : 'text-slate-400'}`}>
                          {step.rateLabel} {step.rate}{isBigDrop && ' ← 最大の離脱ポイント'}
                        </span>
                      )}
                    </div>
                  )}
                  <div className={`rounded-xl p-3 border ${isBigDrop ? 'border-red-300 bg-red-50' : 'border-slate-100 bg-slate-50'}`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-sm font-medium ${isBigDrop ? 'text-red-700' : 'text-slate-700'}`}>{step.label}</span>
                      <span className={`text-xl font-bold ${isBigDrop ? 'text-red-700' : 'text-slate-900'}`}>{step.value.toLocaleString()}</span>
                    </div>
                    <div className="h-2 bg-white rounded-full border border-slate-200">
                      <div className={`h-full rounded-full ${isBigDrop ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {totalCost > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm font-semibold text-slate-700 mb-3">費用効率</p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <CostCard label="合計費用" value={`¥${totalCost.toLocaleString()}`} />
              <CostCard label="1読み取りあたり" value={selected.qrScans > 0 ? `¥${Math.round(totalCost / selected.qrScans).toLocaleString()}` : '—'} />
              <CostCard label="1問い合わせあたり" value={selected.inquiries > 0 ? `¥${Math.round(totalCost / selected.inquiries).toLocaleString()}` : '—'} highlight={selected.inquiries === 0} />
            </div>
          </div>
        )}

        <div className="bg-slate-900 rounded-xl p-5 text-white">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-amber-400" />
            <span className="text-sm font-semibold text-amber-400">AI分析・改善判定</span>
          </div>
          <p className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">{aiText}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-semibold text-slate-700 mb-4">実績数値を入力する（配布後に更新）</p>
          <div className="grid grid-cols-2 gap-3">
            {([
              ['qrScans', 'QR読み取り数'],
              ['arrivals', '遷移先到達数'],
              ['lineRegistrations', 'LINE登録数'],
              ['hpVisits', 'HP閲覧数'],
              ['inquiries', '問い合わせ数'],
              ['visits', '来店数'],
              ['contracts', '成約数'],
            ] as [keyof FlyerEntry, string][]).map(([key, label]) => (
              <div key={key}>
                <label className="text-xs text-slate-500 block mb-1">{label}</label>
                <input type="number" defaultValue={selected[key] as number}
                  onBlur={e => handleUpdateStats(selected.id, key, Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── 一覧 ─────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-4xl space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg text-white"
          style={{ background: toast.type === 'success' ? '#16a34a' : toast.type === 'error' ? '#dc2626' : '#2563eb' }}>
          {toast.msg}
        </div>
      )}
      {deleteTarget && (
        <DeleteModal name={deleteTarget.name} onConfirm={() => handleDelete(deleteTarget)} onCancel={() => setDeleteTarget(null)} />
      )}

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">チラシ登録・分析</h1>
          <p className="text-sm text-slate-500 mt-1">配布済みチラシを登録し、QRコードからの流入・離脱ポイントを可視化します。</p>
        </div>
        <button onClick={() => { setForm(emptyForm()); setView('register'); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl">
          <Plus size={15} /> チラシを登録する
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Upload size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500 font-medium">チラシがまだ登録されていません</p>
          <p className="text-slate-400 text-sm mt-1 mb-4">作成済みのチラシ画像またはPDFをアップロードして登録してください</p>
          <button onClick={() => { setForm(emptyForm()); setView('register'); }}
            className="bg-blue-600 text-white text-sm px-6 py-2.5 rounded-xl hover:bg-blue-700">
            最初のチラシを登録する
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map(entry => {
            const scanRate = entry.count > 0 ? (entry.qrScans / entry.count * 100).toFixed(2) : null;
            const totalCost = entry.adCost + entry.printCost + entry.distributionCost;
            const linkedQRs = qrCodes.filter(q => entry.linkedQRIds.includes(q.id));
            const isLow = scanRate !== null && Number(scanRate) < 1.0;
            const aiJudgment = getAIJudgment(entry);
            const firstLine = aiJudgment.split('\n')[0];
            const isGood = entry.inquiries > 0;
            const isNoData = entry.count === 0;
            return (
              <div key={entry.id} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-start gap-4">
                  <FlyerThumbnail entry={entry} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-slate-900 text-sm">{entry.name}</h3>
                      {entry.fileType?.includes('pdf') && <span className="text-xs bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded">PDF</span>}
                      {isLow && <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-medium">⚠ QR読み取り率低</span>}
                      {isGood && <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-medium">✓ 問い合わせ獲得中</span>}
                    </div>
                    <p className="text-xs text-slate-400">{entry.area || '配布エリア未設定'} / {entry.count > 0 ? entry.count.toLocaleString() + '枚' : '枚数未入力'}{entry.startDate ? ' / ' + entry.startDate : ''}</p>
                    {linkedQRs.length > 0 && (
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <Link size={10} />QR: {linkedQRs.map(q => q.name).join('、')}
                        <span className="ml-1 text-blue-500 font-medium">計{linkedQRs.reduce((s, q) => s + q.scans, 0)}読み取り</span>
                      </p>
                    )}
                    {linkedQRs.length === 0 && (
                      <p className="text-xs text-amber-500 mt-0.5">⚠ QR未紐づけ — QRコードを紐づけると読み取り数が反映されます</p>
                    )}
                    <div className="flex gap-4 mt-3">
                      <Stat label="QR読み取り" value={entry.qrScans} sub={scanRate ? `${scanRate}%` : undefined} warn={isLow} />
                      <Stat label="問い合わせ" value={entry.inquiries} />
                      <Stat label="来店" value={entry.visits} />
                      <Stat label="成約" value={entry.contracts} />
                      {totalCost > 0 && <Stat label="合計費用" value={`¥${totalCost.toLocaleString()}`} />}
                    </div>
                    {/* AI判定サマリ */}
                    {!isNoData && (
                      <div className={`mt-3 px-3 py-2 rounded-lg text-xs ${isGood ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`} style={{ border: `1px solid ${isGood ? '#bbf7d0' : '#fde68a'}` }}>
                        <span className="font-semibold">{isGood ? '✓ AI判定：' : '⚠ AI判定：'}</span>{firstLine}
                      </div>
                    )}
                    {isNoData && (
                      <div className="mt-3 px-3 py-2 rounded-lg text-xs bg-slate-50 text-slate-500 border border-slate-100">
                        配布枚数・QR読み取り数を入力すると分析が始まります
                      </div>
                    )}
                  </div>
                </div>
                {/* アクションボタン */}
                <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
                  <button onClick={() => { setSelectedId(entry.id); setView('analysis'); }}
                    className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50">
                    <ChevronRight size={13} /> 詳細を見る
                  </button>
                  <button onClick={() => { setSelectedId(entry.id); setForm(entryToForm(entry)); setView('edit'); }}
                    className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50">
                    <Edit2 size={13} /> 編集する
                  </button>
                  <button onClick={() => { setSelectedId(entry.id); setView('analysis'); }}
                    className="flex items-center gap-1.5 px-3 py-2 border border-blue-200 rounded-lg text-xs text-blue-600 hover:bg-blue-50">
                    <BarChart2 size={13} /> 分析する
                  </button>
                  <button onClick={() => setDeleteTarget(entry)}
                    className="flex items-center gap-1.5 px-3 py-2 border border-red-200 rounded-lg text-xs text-red-600 hover:bg-red-50 ml-auto">
                    <Trash2 size={13} /> 削除する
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
