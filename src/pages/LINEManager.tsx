import { useState } from 'react';
import { Plus, ExternalLink, ChevronDown, ChevronUp, CheckCircle, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import type { AppState, LINEAccount, LINEAccountRole, LINEWeeklyData } from '../types';

interface Props {
  state: AppState;
  onUpdate: (update: Partial<AppState>) => void;
}

const ROLES: { id: LINEAccountRole; label: string; focus: string; metrics: string[] }[] = [
  { id: 'official',    label: '会社公式',       focus: '幅広い相談の入口',         metrics: ['友だち追加数', '相談メッセージ数', '問い合わせ数', '成約数'] },
  { id: 'president',  label: '社長個人',       focus: '信頼・人柄による相談誘導',   metrics: ['友だち追加数', '相談メッセージ数', '指名問い合わせ数', '成約数'] },
  { id: 'sale',       label: '売却相談',       focus: '査定・売却相談の獲得',       metrics: ['友だち追加数', '査定依頼数', '売却相談数', '面談予約数', '成約数'] },
  { id: 'inheritance',label: '相続相談',       focus: '相続・空き家相談の獲得',     metrics: ['友だち追加数', '相談メッセージ数', '資料請求数', '面談予約数', '成約数'] },
  { id: 'vacancy',    label: '空き家相談',     focus: '空き家オーナー相談の獲得',   metrics: ['友だち追加数', '相談メッセージ数', '問い合わせ数', '成約数'] },
  { id: 'purchase',   label: '購入相談',       focus: '購入検討者の相談獲得',       metrics: ['友だち追加数', '物件問い合わせ数', '来店予約数', '成約数'] },
  { id: 'rental',     label: '賃貸相談',       focus: '賃貸入居者の反響獲得',       metrics: ['友だち追加数', '内見予約数', '問い合わせ数'] },
  { id: 'investment', label: '投資用不動産',   focus: '投資家向け相談獲得',         metrics: ['友だち追加数', '資料請求数', '相談メッセージ数', '成約数'] },
  { id: 'owner',      label: 'オーナー向け',   focus: '既存顧客との関係維持・紹介',  metrics: ['配信開封率', '配信クリック率', '紹介発生数', '再相談数', 'ブロック率'] },
  { id: 'referral',   label: '紹介キャンペーン', focus: '紹介・口コミの促進',       metrics: ['登録数', '紹介フォーム入力数', '紹介件数', '紹介からの成約数'] },
  { id: 'existing',   label: '既存顧客向け',   focus: '再来店・紹介の促進',         metrics: ['配信クリック率', '再相談数', '紹介数', 'ブロック率'] },
  { id: 'recruit',    label: '採用',           focus: '求職者の獲得',              metrics: ['友だち追加数', '応募数', 'DM数'] },
  { id: 'other',      label: 'その他',         focus: 'カスタム目標',              metrics: ['友だち追加数', '相談メッセージ数', '問い合わせ数'] },
];

function getRoleInfo(role: LINEAccountRole) {
  return ROLES.find(r => r.id === role) ?? ROLES[0];
}

function emptyWeekly(): LINEWeeklyData {
  return {
    week: new Date().toISOString().slice(0, 10),
    friendsAdded: 0, blocked: 0, blockRate: 0, firstMessageRate: 0,
    richMenuClicks: 0, consultMessages: 0, valuationRequests: 0,
    storeReservations: 0, inquiries: 0, contracts: 0,
    broadcastSent: 0, broadcastClicks: 0, broadcastConsults: 0,
    adCost: 0, broadcastCost: 0, revenue: 0, grossProfit: 0,
  };
}

function calcScore(acc: LINEAccount): number {
  if (!acc.weeklyData.length) return 0;
  const w = acc.weeklyData[0];
  let score = 100;
  const consultRate = w.friendsAdded > 0 ? w.consultMessages / w.friendsAdded : 0;
  const inquiryRate = w.friendsAdded > 0 ? w.inquiries / w.friendsAdded : 0;
  if (consultRate < 0.05) score -= 25;
  else if (consultRate < 0.1) score -= 10;
  if (inquiryRate < 0.02) score -= 20;
  else if (inquiryRate < 0.05) score -= 10;
  if (w.blockRate > 30) score -= 25;
  else if (w.blockRate > 15) score -= 10;
  if (w.firstMessageRate < 20) score -= 15;
  if (w.richMenuClicks === 0 && w.friendsAdded > 10) score -= 10;
  return Math.max(0, Math.min(100, score));
}

function getVerdict(acc: LINEAccount): { label: string; color: string; bg: string } {
  if (!acc.weeklyData.length) return { label: 'データなし', color: 'var(--text-muted)', bg: 'var(--bg)' };
  const w = acc.weeklyData[0];
  const score = calcScore(acc);
  const cpi = (acc.weeklyData[0].adCost + acc.weeklyData[0].broadcastCost) > 0 && w.inquiries > 0
    ? (w.adCost + w.broadcastCost) / w.inquiries : 0;
  if (score >= 75 && w.inquiries > 0) return { label: '効果が出ています', color: 'var(--success)', bg: '#f0fdf4' };
  if (cpi > 150000) return { label: '撤退を検討', color: 'var(--danger)', bg: '#fff5f5' };
  if (w.blockRate > 30) return { label: '早急に改善を', color: 'var(--danger)', bg: '#fff5f5' };
  if (score >= 50) return { label: '継続して確認', color: 'var(--warn)', bg: '#fffbeb' };
  return { label: '改善が必要', color: 'var(--warn)', bg: '#fffbeb' };
}

function getAIComment(acc: LINEAccount): string {
  if (!acc.weeklyData.length) return `${acc.accountName}はまだデータが登録されていません。週次データを入力してください。`;
  const w = acc.weeklyData[0];
  const prev = acc.weeklyData[1];
  const roleInfo = getRoleInfo(acc.role);
  const consultRate = w.friendsAdded > 0 ? ((w.consultMessages / w.friendsAdded) * 100).toFixed(1) : '0';
  const inquiryRate = w.friendsAdded > 0 ? ((w.inquiries / w.friendsAdded) * 100).toFixed(1) : '0';
  const totalCost = w.adCost + w.broadcastCost;
  const cpi = totalCost > 0 && w.inquiries > 0 ? Math.round(totalCost / w.inquiries) : null;

  let comment = `【${roleInfo.label}】友だち追加${w.friendsAdded}件、相談${w.consultMessages}件（率${consultRate}%）、問い合わせ${w.inquiries}件（率${inquiryRate}%）。`;

  if (acc.role === 'sale' || acc.role === 'inheritance') {
    if (w.consultMessages > 5 && w.inquiries > 1) {
      comment += `相談率・問い合わせ率ともに良好です。チラシやSNSからの導線をこのLINEに集中させることを検討してください。`;
    } else if (w.friendsAdded > 20 && w.consultMessages < 3) {
      comment += `友だちは増えていますが相談につながっていません。初回メッセージとリッチメニューの内容を見直してください。`;
    }
  }

  if (acc.role === 'owner' || acc.role === 'existing') {
    if (w.blockRate > 20) {
      comment += `ブロック率${w.blockRate}%は高い水準です。配信頻度・内容を見直し、有益な情報に絞ってください。`;
    }
  }

  if (cpi !== null) {
    comment += `問い合わせ単価${cpi.toLocaleString()}円。`;
    if (cpi > 100000) comment += `問い合わせ単価が高い状態です。広告の飛び先や訴求を変えてから再テストしてください。`;
    else if (cpi < 20000) comment += `問い合わせ単価は良好です。予算を増やして拡張を検討してください。`;
  }

  if (prev) {
    const diff = w.inquiries - prev.inquiries;
    if (diff > 0) comment += `先週比+${diff}件と増加傾向です。`;
    else if (diff < 0) comment += `先週比${diff}件と減少しています。`;
  }

  comment += `重点指標：${roleInfo.metrics.slice(0, 3).join('・')}。`;
  return comment;
}

const emptyForm = (): Omit<LINEAccount, 'id' | 'createdAt' | 'weeklyData'> => ({
  accountName: '', role: 'official', lineId: '', friendAddUrl: '',
  manageUrl: 'https://manager.line.biz', status: 'manual',
  operator: '', includeInAnalysis: true, hasAds: false, notes: '',
});

type ViewMode = 'list' | 'add' | 'detail' | 'weekly';

export default function LINEManager({ state, onUpdate }: Props) {
  const [view, setView] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'inquiries' | 'friends' | 'score'>('inquiries');
  const [form, setForm] = useState(emptyForm());
  const [weeklyForm, setWeeklyForm] = useState<LINEWeeklyData>(emptyWeekly());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const accounts = state.lineAccounts ?? [];
  const selected = accounts.find(a => a.id === selectedId);

  const sorted = [...accounts].sort((a, b) => {
    const aw = a.weeklyData[0], bw = b.weeklyData[0];
    if (sortBy === 'inquiries') return (bw?.inquiries ?? 0) - (aw?.inquiries ?? 0);
    if (sortBy === 'friends') return (bw?.friendsAdded ?? 0) - (aw?.friendsAdded ?? 0);
    return calcScore(b) - calcScore(a);
  });

  const activeAccounts = accounts.filter(a => a.includeInAnalysis && a.weeklyData.length > 0);
  const totals = {
    friends: activeAccounts.reduce((s, a) => s + (a.weeklyData[0]?.friendsAdded ?? 0), 0),
    consults: activeAccounts.reduce((s, a) => s + (a.weeklyData[0]?.consultMessages ?? 0), 0),
    inquiries: activeAccounts.reduce((s, a) => s + (a.weeklyData[0]?.inquiries ?? 0), 0),
    contracts: activeAccounts.reduce((s, a) => s + (a.weeklyData[0]?.contracts ?? 0), 0),
    cost: activeAccounts.reduce((s, a) => s + (a.weeklyData[0]?.adCost ?? 0) + (a.weeklyData[0]?.broadcastCost ?? 0), 0),
  };

  const best = [...activeAccounts].sort((a, b) => (b.weeklyData[0]?.inquiries ?? 0) - (a.weeklyData[0]?.inquiries ?? 0))[0];
  const worst = [...activeAccounts].sort((a, b) => calcScore(a) - calcScore(b))[0];

  const handleAdd = () => {
    const newAcc: LINEAccount = { ...form, id: `line${Date.now()}`, createdAt: new Date().toISOString().slice(0, 10), weeklyData: [] };
    onUpdate({ lineAccounts: [...accounts, newAcc] });
    setView('list');
    setForm(emptyForm());
  };

  const handleAddWeekly = () => {
    if (!selectedId) return;
    const updated = accounts.map(a => a.id === selectedId ? { ...a, weeklyData: [weeklyForm, ...a.weeklyData] } : a);
    onUpdate({ lineAccounts: updated });
    setWeeklyForm(emptyWeekly());
    setView('detail');
  };

  const handleDelete = (id: string) => onUpdate({ lineAccounts: accounts.filter(a => a.id !== id) });

  // --- 追加フォーム ---
  if (view === 'add') {
    return (
      <div className="max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="text-sm" style={{ color: 'var(--accent)' }}>← 戻る</button>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>公式LINEアカウントを追加</h1>
        </div>
        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>LINEアカウント名</label>
              <input value={form.accountName} onChange={e => setForm(f => ({ ...f, accountName: e.target.value }))}
                placeholder="例: 売却相談専用LINE" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>アカウントの役割</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as LINEAccountRole }))}
                className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)' }}>
                {ROLES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>連携状態</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as LINEAccount['status'] }))}
                className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)' }}>
                <option value="manual">手入力</option>
                <option value="connected">API連携済み</option>
                <option value="disconnected">未設定</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>LINE ID</label>
              <input value={form.lineId} onChange={e => setForm(f => ({ ...f, lineId: e.target.value }))}
                placeholder="@xxxxxxxx" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>運用担当者</label>
              <input value={form.operator} onChange={e => setForm(f => ({ ...f, operator: e.target.value }))}
                placeholder="担当者名" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>友だち追加URL</label>
              <input value={form.friendAddUrl} onChange={e => setForm(f => ({ ...f, friendAddUrl: e.target.value }))}
                placeholder="https://lin.ee/xxxxxxx" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
            </div>
            <div className="flex items-center gap-4 col-span-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--text)' }}>
                <input type="checkbox" checked={form.includeInAnalysis} onChange={e => setForm(f => ({ ...f, includeInAnalysis: e.target.checked }))} />
                分析対象に含める
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--text)' }}>
                <input type="checkbox" checked={form.hasAds} onChange={e => setForm(f => ({ ...f, hasAds: e.target.checked }))} />
                広告費を管理する
              </label>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>備考</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={2} className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
            </div>
          </div>
          <div className="rounded-lg p-3" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>「{getRoleInfo(form.role).label}」の重点指標</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{getRoleInfo(form.role).metrics.join(' / ')}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>目標: {getRoleInfo(form.role).focus}</div>
          </div>
          <button onClick={handleAdd} disabled={!form.accountName}
            className="w-full py-3 rounded-lg text-sm font-semibold text-white disabled:opacity-40"
            style={{ background: 'var(--navy)' }}>
            LINEアカウントを追加する
          </button>
        </div>
      </div>
    );
  }

  // --- 週次データ入力 ---
  if (view === 'weekly' && selected) {
    return (
      <div className="max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('detail')} className="text-sm" style={{ color: 'var(--accent)' }}>← 戻る</button>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>週次データを入力</h1>
        </div>
        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>{selected.accountName} / {getRoleInfo(selected.role).label}</div>
        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>週開始日</label>
            <input type="date" value={weeklyForm.week} onChange={e => setWeeklyForm(f => ({ ...f, week: e.target.value }))}
              className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {([
              ['friendsAdded', '友だち追加数'],
              ['blocked', 'ブロック数'],
              ['blockRate', 'ブロック率(%)'],
              ['firstMessageRate', '初回反応率(%)'],
              ['richMenuClicks', 'リッチメニュークリック'],
              ['consultMessages', '相談メッセージ数'],
              ['valuationRequests', '査定依頼数'],
              ['storeReservations', '来店予約数'],
              ['inquiries', '問い合わせ数'],
              ['contracts', '成約数'],
            ] as const).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>{label}</label>
                <input type="number" min="0" step={key === 'blockRate' || key === 'firstMessageRate' ? '0.1' : '1'}
                  value={weeklyForm[key]}
                  onChange={e => setWeeklyForm(f => ({ ...f, [key]: Number(e.target.value) }))}
                  className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
              </div>
            ))}
          </div>
          <div className="pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>配信・費用</div>
            <div className="grid grid-cols-2 gap-3">
              {([
                ['broadcastSent', '配信数'],
                ['broadcastClicks', '配信クリック数'],
                ['broadcastConsults', '配信後相談数'],
                ['adCost', '広告費(円)'],
                ['broadcastCost', '配信費(円)'],
                ['grossProfit', '粗利(円)'],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>{label}</label>
                  <input type="number" min="0" value={weeklyForm[key]}
                    onChange={e => setWeeklyForm(f => ({ ...f, [key]: Number(e.target.value) }))}
                    className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
                </div>
              ))}
            </div>
          </div>
          <button onClick={handleAddWeekly}
            className="w-full py-3 rounded-lg text-sm font-semibold text-white" style={{ background: 'var(--navy)' }}>
            データを保存する
          </button>
        </div>
      </div>
    );
  }

  // --- 詳細画面 ---
  if (view === 'detail' && selected) {
    const roleInfo = getRoleInfo(selected.role);
    const verdict = getVerdict(selected);
    const score = calcScore(selected);
    const latest = selected.weeklyData[0];
    const prev = selected.weeklyData[1];

    const trend = (curr: number, prev?: number) => {
      if (prev === undefined) return null;
      const diff = curr - prev;
      if (diff > 0) return <span className="text-xs" style={{ color: 'var(--success)' }}><TrendingUp size={10} className="inline" />+{diff}</span>;
      if (diff < 0) return <span className="text-xs" style={{ color: 'var(--danger)' }}><TrendingDown size={10} className="inline" />{diff}</span>;
      return null;
    };

    return (
      <div className="max-w-3xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setView('list')} className="text-sm" style={{ color: 'var(--accent)' }}>← 一覧</button>
            <div>
              <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>{selected.accountName}</h1>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {roleInfo.label} / {selected.operator || '担当未設定'} / {selected.lineId || 'LINE ID未設定'}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <a href="https://manager.line.biz" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border"
              style={{ borderColor: 'var(--border)', color: 'var(--accent)', background: 'var(--card)' }}>
              <ExternalLink size={11} /> LINE管理画面
            </a>
            {selected.friendAddUrl && (
              <a href={selected.friendAddUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border"
                style={{ borderColor: 'var(--border)', color: 'var(--accent)', background: 'var(--card)' }}>
                <ExternalLink size={11} /> 友だち追加URL
              </a>
            )}
            <button onClick={() => { setView('weekly'); setWeeklyForm(emptyWeekly()); }}
              className="text-xs px-3 py-1.5 rounded-lg text-white" style={{ background: 'var(--navy)' }}>
              週次データを入力
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl p-4 text-center" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>課題スコア</div>
            <div className="text-3xl font-bold" style={{ color: score < 50 ? 'var(--danger)' : score < 70 ? 'var(--warn)' : 'var(--success)' }}>{score}</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>/ 100（低いほど要改善）</div>
          </div>
          <div className="col-span-2 rounded-xl p-4" style={{ background: verdict.bg, border: '1px solid var(--border)' }}>
            <div className="text-xs font-bold mb-1" style={{ color: verdict.color }}>{verdict.label}</div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>{getAIComment(selected)}</p>
          </div>
        </div>

        <div className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>役割別 重点指標: {roleInfo.focus}</div>
          <div className="flex flex-wrap gap-2">
            {roleInfo.metrics.map(m => (
              <span key={m} className="text-xs px-2 py-1 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>{m}</span>
            ))}
          </div>
        </div>

        {latest && (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <div className="px-4 py-2.5 text-xs font-bold" style={{ background: 'var(--navy)', color: 'white' }}>
              最新週（{latest.week}）
            </div>
            <div className="p-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
              {([
                ['friendsAdded', '友だち追加'],
                ['blockRate', 'ブロック率%'],
                ['firstMessageRate', '初回反応率%'],
                ['richMenuClicks', 'リッチメニュー'],
                ['consultMessages', '相談'],
                ['valuationRequests', '査定依頼'],
                ['storeReservations', '来店予約'],
                ['inquiries', '問い合わせ'],
                ['contracts', '成約'],
              ] as const).map(([key, label]) => {
                const val = latest[key];
                return (
                  <div key={key} className="text-center rounded-lg p-2" style={{ background: 'var(--bg)' }}>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</div>
                    <div className="text-base font-bold" style={{ color: 'var(--text)' }}>{val}</div>
                    {prev && trend(val, prev[key])}
                  </div>
                );
              })}
            </div>
            {(latest.adCost + latest.broadcastCost) > 0 && (
              <div className="px-4 pb-3 flex gap-4 flex-wrap text-sm">
                <div style={{ color: 'var(--text-muted)' }}>
                  広告費+配信費: <strong style={{ color: 'var(--text)' }}>{(latest.adCost + latest.broadcastCost).toLocaleString()}円</strong>
                </div>
                {latest.inquiries > 0 && (
                  <div style={{ color: 'var(--text-muted)' }}>
                    問い合わせ単価: <strong style={{ color: 'var(--text)' }}>{Math.round((latest.adCost + latest.broadcastCost) / latest.inquiries).toLocaleString()}円</strong>
                  </div>
                )}
                {latest.contracts > 0 && (
                  <div style={{ color: 'var(--text-muted)' }}>
                    成約単価: <strong style={{ color: 'var(--text)' }}>{Math.round((latest.adCost + latest.broadcastCost) / latest.contracts).toLocaleString()}円</strong>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {selected.weeklyData.length > 1 && (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <div className="px-4 py-2.5 text-xs font-bold" style={{ background: 'var(--navy)', color: 'white' }}>週次推移</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ background: 'var(--bg)' }}>
                    {['週', '友だち追加', '相談', '問合せ', '成約', '費用'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-semibold" style={{ color: 'var(--text-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selected.weeklyData.map((w, i) => (
                    <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>{w.week}</td>
                      <td className="px-3 py-2 font-medium" style={{ color: 'var(--text)' }}>{w.friendsAdded}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text)' }}>{w.consultMessages}</td>
                      <td className="px-3 py-2 font-bold" style={{ color: w.inquiries > 0 ? 'var(--success)' : 'var(--text-muted)' }}>{w.inquiries}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text)' }}>{w.contracts}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>{(w.adCost + w.broadcastCost) > 0 ? `${(w.adCost + w.broadcastCost).toLocaleString()}円` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!latest && (
          <div className="rounded-xl border p-8 text-center" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>まだ週次データがありません</p>
            <button onClick={() => { setView('weekly'); setWeeklyForm(emptyWeekly()); }}
              className="text-sm px-4 py-2 rounded-lg text-white" style={{ background: 'var(--navy)' }}>
              最初のデータを入力する
            </button>
          </div>
        )}
      </div>
    );
  }

  // --- 一覧 ---
  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>公式LINE管理</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            複数の公式LINEアカウントを役割別に管理し、成果を比較分析します
          </p>
        </div>
        <button onClick={() => setView('add')}
          className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg text-white font-medium"
          style={{ background: 'var(--navy)' }}>
          <Plus size={14} /> LINEを追加
        </button>
      </div>

      {/* 全体サマリー */}
      {accounts.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '友だち追加', value: totals.friends, unit: '件' },
            { label: '相談', value: totals.consults, unit: '件' },
            { label: '問い合わせ', value: totals.inquiries, unit: '件' },
            { label: '総費用', value: totals.cost > 0 ? `${(totals.cost / 10000).toFixed(1)}万` : '0', unit: '円' },
          ].map(m => (
            <div key={m.label} className="rounded-xl p-4 text-center" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{m.label}</div>
              <div className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{m.value}<span className="text-sm font-normal ml-0.5" style={{ color: 'var(--text-muted)' }}>{m.unit}</span></div>
            </div>
          ))}
        </div>
      )}

      {/* AI総合判定 */}
      {best && (
        <div className="rounded-xl border p-4 space-y-2" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs font-bold" style={{ color: 'var(--text)' }}>AI総合判定</div>
          <div className="flex gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs" style={{ background: '#f0fdf4', color: 'var(--success)' }}>
              <CheckCircle size={12} /> 最成果: {best.accountName}（問合せ{best.weeklyData[0]?.inquiries ?? 0}件）
            </div>
            {worst && worst.id !== best.id && (
              <div className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs" style={{ background: '#fff5f5', color: 'var(--danger)' }}>
                <AlertTriangle size={12} /> 要改善: {worst.accountName}（スコア{calcScore(worst)}）
              </div>
            )}
          </div>
          {totals.cost > 0 && totals.inquiries > 0 && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              今週の総費用{totals.cost.toLocaleString()}円に対し問い合わせ{totals.inquiries}件。全体問い合わせ単価
              <strong style={{ color: 'var(--text)' }}> {Math.round(totals.cost / totals.inquiries).toLocaleString()}円</strong>。
            </p>
          )}
          {/* アカウント比較 */}
          {accounts.filter(a => a.weeklyData.length > 0).length >= 2 && (
            <div className="pt-2 border-t text-xs" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
              {accounts.filter(a => a.weeklyData.length > 0).map(a => {
                const w = a.weeklyData[0];
                const consultRate = w.friendsAdded > 0 ? ((w.consultMessages / w.friendsAdded) * 100).toFixed(1) : '0';
                return (
                  <span key={a.id} className="mr-4">
                    {a.accountName}: 友だち{w.friendsAdded} / 相談率{consultRate}% / 問合せ{w.inquiries}件
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ソート */}
      {accounts.length > 0 && (
        <div className="flex items-center gap-2 justify-end">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>並び替え:</span>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="text-xs border rounded-lg px-2 py-1.5" style={{ borderColor: 'var(--border)', color: 'var(--text)' }}>
            <option value="inquiries">問い合わせ数順</option>
            <option value="friends">友だち追加数順</option>
            <option value="score">課題スコア順</option>
          </select>
        </div>
      )}

      {/* アカウント一覧 */}
      {accounts.length === 0 ? (
        <div className="rounded-xl border p-10 text-center" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <p className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>公式LINEアカウントがまだ登録されていません</p>
          <p className="text-xs mb-6" style={{ color: 'var(--text-muted)' }}>売却専用LINE・相続専用LINE・会社公式LINEなど複数アカウントを登録できます</p>
          <div className="flex flex-wrap gap-2 justify-center mb-4">
            {['会社公式LINE', '売却専用LINE', '相続専用LINE', 'オーナー向けLINE'].map((name, i) => {
              const roles: LINEAccountRole[] = ['official', 'sale', 'inheritance', 'owner'];
              return (
                <button key={name} onClick={() => { setForm(f => ({ ...f, accountName: name, role: roles[i] })); setView('add'); }}
                  className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }}>
                  + {name}を追加
                </button>
              );
            })}
          </div>
          <button onClick={() => setView('add')}
            className="text-sm px-5 py-2.5 rounded-lg text-white font-medium" style={{ background: 'var(--navy)' }}>
            最初のLINEアカウントを追加する
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map(acc => {
            const verdict = getVerdict(acc);
            const score = calcScore(acc);
            const latest = acc.weeklyData[0];
            const isExpanded = expandedId === acc.id;

            return (
              <div key={acc.id} className="rounded-xl border overflow-hidden" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                <div className="p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold"
                    style={{ background: '#06b6d4', color: 'white' }}>LINE</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{acc.accountName}</span>
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                        {getRoleInfo(acc.role).label}
                      </span>
                    </div>
                    {latest ? (
                      <div className="flex gap-3 flex-wrap text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span>友だち追加 <strong style={{ color: 'var(--text)' }}>{latest.friendsAdded}</strong></span>
                        <span>相談 <strong style={{ color: 'var(--text)' }}>{latest.consultMessages}</strong></span>
                        <span>問合せ <strong style={{ color: latest.inquiries > 0 ? 'var(--success)' : 'var(--text)' }}>{latest.inquiries}</strong></span>
                        <span>成約 <strong style={{ color: 'var(--text)' }}>{latest.contracts}</strong></span>
                        {(latest.adCost + latest.broadcastCost) > 0 && (
                          <span>費用 <strong style={{ color: 'var(--text)' }}>{(latest.adCost + latest.broadcastCost).toLocaleString()}円</strong></span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>データ未入力</span>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-bold" style={{ color: verdict.color }}>{verdict.label}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>スコア {score}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => { setSelectedId(acc.id); setView('detail'); }}
                        className="text-xs px-2.5 py-1.5 rounded-lg text-white" style={{ background: 'var(--navy)' }}>詳細</button>
                      <button onClick={() => setExpandedId(isExpanded ? null : acc.id)}
                        className="text-xs px-2 py-1.5 rounded-lg border" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>
                </div>
                {isExpanded && (
                  <div className="px-4 pb-4 border-t pt-3 space-y-2" style={{ borderColor: 'var(--border)' }}>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>{getAIComment(acc)}</p>
                    <div className="flex gap-2">
                      <button onClick={() => { setSelectedId(acc.id); setView('weekly'); setWeeklyForm(emptyWeekly()); }}
                        className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}>
                        週次データを入力
                      </button>
                      <button onClick={() => handleDelete(acc.id)}
                        className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: '#fca5a5', color: 'var(--danger)' }}>
                        削除
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
