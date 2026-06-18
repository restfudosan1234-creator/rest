import { useState } from 'react';
import {
  Camera, Video, MessageCircle, Globe, Plus, ExternalLink,
  ChevronDown, ChevronUp, TrendingUp, TrendingDown, Minus,
  Users, BarChart2, AlertTriangle, CheckCircle, ArrowRight,
  FileImage, PenLine, Wifi
} from 'lucide-react';
import type { AppState, SNSAccount, SNSPlatform, SNSAccountRole, SNSWeeklyData } from '../types';
import NumInput from '../components/NumInput';

interface Props {
  state: AppState;
  onUpdate: (update: Partial<AppState>) => void;
}

const PLATFORMS: { id: SNSPlatform; label: string; icon: React.ReactNode; manageUrl: string; adUrl?: string }[] = [
  { id: 'instagram', label: 'Instagram', icon: <Camera size={14} />, manageUrl: 'https://business.facebook.com/', adUrl: 'https://adsmanager.facebook.com/' },
  { id: 'youtube', label: 'YouTube', icon: <Video size={14} />, manageUrl: 'https://studio.youtube.com', adUrl: 'https://ads.google.com/' },
  { id: 'tiktok', label: 'TikTok', icon: <BarChart2 size={14} />, manageUrl: 'https://www.tiktok.com/tiktokstudio/', adUrl: 'https://ads.tiktok.com/' },
  { id: 'x', label: 'X (Twitter)', icon: <Globe size={14} />, manageUrl: 'https://twitter.com/home', adUrl: 'https://ads.twitter.com/' },
  { id: 'facebook', label: 'Facebook', icon: <Users size={14} />, manageUrl: 'https://business.facebook.com/', adUrl: 'https://adsmanager.facebook.com/' },
  { id: 'threads', label: 'Threads', icon: <MessageCircle size={14} />, manageUrl: 'https://www.threads.net/' },
  { id: 'linevoom', label: 'LINE VOOM', icon: <MessageCircle size={14} />, manageUrl: 'https://manager.line.biz/' },
  { id: 'pinterest', label: 'Pinterest', icon: <Globe size={14} />, manageUrl: 'https://www.pinterest.jp/business/hub/' },
  { id: 'note', label: 'note', icon: <Globe size={14} />, manageUrl: 'https://note.com/dashboard' },
  { id: 'blog', label: 'ブログ', icon: <Globe size={14} />, manageUrl: '' },
  { id: 'other', label: 'その他', icon: <Globe size={14} />, manageUrl: '' },
];

const ROLES: { id: SNSAccountRole; label: string }[] = [
  { id: 'official', label: '会社公式' },
  { id: 'president', label: '社長個人' },
  { id: 'store', label: '店舗' },
  { id: 'sale', label: '売却専門' },
  { id: 'inheritance', label: '相続専門' },
  { id: 'vacancy', label: '空き家専門' },
  { id: 'purchase', label: '購入専門' },
  { id: 'rental', label: '賃貸専門' },
  { id: 'investment', label: '投資用不動産専門' },
  { id: 'renovation', label: 'リノベーション専門' },
  { id: 'recruit', label: '採用' },
  { id: 'owner', label: 'オーナー向け' },
  { id: 'referral', label: '紹介キャンペーン用' },
  { id: 'other', label: 'その他' },
];

const ROLE_FOCUS: Record<SNSAccountRole, { metrics: string[]; goal: string }> = {
  official: { metrics: ['HPへの流入数', '会社概要閲覧数', '問い合わせ数', 'Google検索増加'], goal: '会社認知と信頼の構築' },
  president: { metrics: ['プロフィールアクセス数', '保存数', 'LINE登録数', '指名問い合わせ数'], goal: '人柄・専門性の伝達と相談化' },
  store: { metrics: ['来店予約数', '電話タップ数', 'マップクリック数', '問い合わせ数'], goal: '来店誘導' },
  sale: { metrics: ['査定依頼数', 'LINE登録数', '売却相談数', '問い合わせ単価'], goal: '売却・査定相談の獲得' },
  inheritance: { metrics: ['LINE登録数', '相続相談数', 'HPへの流入数', '問い合わせ単価'], goal: '相続・空き家の相談獲得' },
  vacancy: { metrics: ['LINE登録数', '空き家相談数', '問い合わせ数'], goal: '空き家オーナーの相談獲得' },
  purchase: { metrics: ['物件ページ流入数', '来店予約数', '問い合わせ数'], goal: '購入検討者の問い合わせ獲得' },
  rental: { metrics: ['内見予約数', '問い合わせ数', 'LINE登録数'], goal: '賃貸入居者の反響獲得' },
  investment: { metrics: ['資料請求数', 'LINE登録数', '問い合わせ数', '投資相談数'], goal: '投資家向け相談獲得' },
  renovation: { metrics: ['事例閲覧数', 'LINE登録数', '問い合わせ数'], goal: 'リノベ検討者の相談獲得' },
  recruit: { metrics: ['採用ページ流入数', '応募数', 'DM数', 'プロフィールアクセス数'], goal: '採用候補者の獲得' },
  owner: { metrics: ['オーナー向け問い合わせ数', 'LINE登録数', '管理依頼数'], goal: 'オーナーからの管理依頼獲得' },
  referral: { metrics: ['紹介経由問い合わせ数', 'LINE登録数', '成約数'], goal: '紹介・口コミの促進' },
  other: { metrics: ['問い合わせ数', 'LINE登録数', 'クリック数'], goal: 'カスタム目標' },
};

function getPlatformLabel(p: SNSPlatform) {
  return PLATFORMS.find(x => x.id === p)?.label ?? p;
}
function getRoleLabel(r: SNSAccountRole) {
  return ROLES.find(x => x.id === r)?.label ?? r;
}
function getPlatformInfo(p: SNSPlatform) {
  return PLATFORMS.find(x => x.id === p);
}

function calcScore(acc: SNSAccount): number {
  if (acc.weeklyData.length === 0) return 0;
  const latest = acc.weeklyData[0];
  const reach = latest.reach;
  const inquiryRate = reach > 0 ? (latest.inquiries / reach) * 100 : 0;
  const lineRate = reach > 0 ? (latest.lineRegistrations / reach) * 100 : 0;
  const clickRate = reach > 0 ? (latest.linkClicks / reach) * 100 : 0;
  let score = 100;
  if (inquiryRate < 0.05) score -= 30;
  else if (inquiryRate < 0.1) score -= 15;
  if (lineRate < 0.1) score -= 20;
  else if (lineRate < 0.3) score -= 10;
  if (clickRate < 0.3) score -= 20;
  else if (clickRate < 0.6) score -= 10;
  if (latest.posts === 0) score -= 20;
  else if (latest.posts < 3) score -= 10;
  if (acc.status === 'disconnected') score = 0;
  return Math.max(0, Math.min(100, score));
}

function getVerdict(acc: SNSAccount): { label: string; color: string; bg: string } {
  if (acc.weeklyData.length === 0 || acc.status === 'disconnected') {
    return { label: 'データなし', color: 'var(--text-muted)', bg: 'var(--bg)' };
  }
  const score = calcScore(acc);
  const latest = acc.weeklyData[0];
  const cpi = latest.adCost > 0 && latest.inquiries > 0 ? latest.adCost / latest.inquiries : 0;
  if (score >= 70 && latest.inquiries > 0) return { label: '効果が出ています', color: 'var(--success)', bg: '#f0fdf4' };
  if (cpi > 100000) return { label: '撤退を検討', color: 'var(--danger)', bg: '#fff5f5' };
  if (latest.reach > 5000 && latest.inquiries === 0) return { label: '早急に改善を', color: 'var(--danger)', bg: '#fff5f5' };
  if (score >= 50) return { label: '改善で継続可能', color: 'var(--warn)', bg: '#fffbeb' };
  return { label: '様子を見てください', color: 'var(--text-muted)', bg: 'var(--bg)' };
}

function getAIComment(acc: SNSAccount): string {
  if (acc.weeklyData.length === 0) {
    return `${getPlatformLabel(acc.platform)}（${getRoleLabel(acc.role)}）はまだデータが登録されていません。週次データを入力してください。`;
  }
  const latest = acc.weeklyData[0];
  const prev = acc.weeklyData[1];
  const reach = latest.reach;
  const inquiryRate = reach > 0 ? (latest.inquiries / reach * 100).toFixed(2) : '0';
  const lineRate = reach > 0 ? (latest.lineRegistrations / reach * 100).toFixed(2) : '0';
  const cpi = latest.adCost > 0 && latest.inquiries > 0 ? Math.round(latest.adCost / latest.inquiries) : null;
  const focus = ROLE_FOCUS[acc.role];

  let comment = `【${getRoleLabel(acc.role)}】リーチ${reach.toLocaleString()}件、LINE登録${latest.lineRegistrations}件（率${lineRate}%）、問い合わせ${latest.inquiries}件（率${inquiryRate}%）。`;

  if (acc.role === 'president' || acc.role === 'sale' || acc.role === 'inheritance') {
    if (latest.lineRegistrations > 10 && latest.inquiries > 2) {
      comment += `このアカウントは問い合わせへの転換率が高く、予算・投稿数を寄せる優先候補です。`;
    } else if (latest.lineRegistrations < 5 && reach > 3000) {
      comment += `リーチは取れていますが、LINE登録が少ない状態です。プロフィールのLINEリンクと登録特典の訴求を強化してください。`;
    }
  }

  if (cpi !== null) {
    comment += `広告費${latest.adCost.toLocaleString()}円に対し問い合わせ単価${cpi.toLocaleString()}円。`;
    if (cpi > 100000) comment += `問い合わせ単価が高すぎます。広告の飛び先・訴求文を変えてから再テストしてください。`;
    else if (cpi < 30000) comment += `問い合わせ単価は良好です。予算を増やして拡張を検討してください。`;
  }

  if (prev) {
    const diff = latest.inquiries - prev.inquiries;
    if (diff > 0) comment += `先週比+${diff}件と増加傾向です。`;
    else if (diff < 0) comment += `先週比${diff}件と減少しています。投稿内容・頻度を見直してください。`;
  }

  comment += `重点指標：${focus.metrics.slice(0, 3).join('・')}。`;
  return comment;
}

// Instagram ファネル分析
function InstagramFunnel({ w }: { w: SNSWeeklyData }) {
  const steps = [
    { label: 'リーチ', value: w.reach, icon: '👁' },
    { label: 'プロフィール訪問', value: w.profileVisits, icon: '👤' },
    { label: 'リンクClick', value: w.linkClicks, icon: '🔗' },
    { label: 'LINE登録', value: w.lineRegistrations, icon: '💬' },
    { label: '問い合わせ', value: w.inquiries, icon: '📩' },
    { label: '来店', value: w.visits, icon: '🏠' },
    { label: '成約', value: w.contracts, icon: '✅' },
  ];

  const bottleneckIdx = steps.reduce((worst, step, i) => {
    if (i === 0 || step.value === 0) return worst;
    const prev = steps[i - 1].value;
    const rate = prev > 0 ? step.value / prev : 1;
    const worstRate = steps[worst].value > 0 && worst > 0
      ? steps[worst].value / steps[worst - 1].value
      : 1;
    return rate < worstRate ? i : worst;
  }, 1);

  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
      <div className="px-4 py-2.5 text-xs font-bold flex items-center gap-2" style={{ background: 'var(--navy)', color: 'white' }}>
        <Camera size={12} /> Instagram ファネル分析
      </div>
      <div className="p-4">
        <div className="flex items-center gap-1 flex-wrap">
          {steps.map((step, i) => {
            const prev = i > 0 ? steps[i - 1].value : null;
            const rate = prev && prev > 0 ? ((step.value / prev) * 100).toFixed(1) : null;
            const isBottleneck = i === bottleneckIdx && step.value < (steps[i - 1]?.value ?? 1);
            return (
              <div key={i} className="flex items-center gap-1">
                {i > 0 && (
                  <div className="text-center px-1">
                    <ArrowRight size={12} style={{ color: 'var(--text-muted)' }} />
                    {rate && <div className="text-xs" style={{ color: isBottleneck ? 'var(--danger)' : 'var(--text-muted)' }}>{rate}%</div>}
                  </div>
                )}
                <div className={`rounded-lg p-2 text-center min-w-[52px]`}
                  style={{ background: isBottleneck ? 'rgba(239,68,68,0.1)' : 'var(--bg)', border: `1px solid ${isBottleneck ? 'rgba(239,68,68,0.4)' : 'var(--border)'}` }}>
                  <div className="text-base">{step.icon}</div>
                  <div className="text-xs font-bold" style={{ color: isBottleneck ? 'var(--danger)' : 'var(--text)' }}>{step.value.toLocaleString()}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>{step.label}</div>
                </div>
              </div>
            );
          })}
        </div>
        {steps[bottleneckIdx].value < (steps[bottleneckIdx - 1]?.value ?? Infinity) && (
          <p className="text-xs mt-3 px-3 py-2 rounded-lg" style={{ background: 'rgba(239,68,68,0.08)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.2)' }}>
            ボトルネック: 「{steps[bottleneckIdx - 1].label}→{steps[bottleneckIdx].label}」の転換率が最も低い（{((steps[bottleneckIdx].value / (steps[bottleneckIdx - 1]?.value || 1)) * 100).toFixed(1)}%）。ここを改善することで最も効果が出ます。
          </p>
        )}
      </div>
    </div>
  );
}

// Instagram 連携方法選択
const IG_METHODS = [
  {
    id: 'api' as const,
    icon: <Wifi size={20} />,
    label: '公式API連携',
    badge: '自動取得',
    badgeColor: '#10b981',
    desc: 'Instagramのデータを自動で取り込みます。ビジネスアカウント＋Facebookページが必要です。',
    requirements: [
      'Instagramプロアカウント（ビジネス/クリエイター）に変更済み',
      'Facebookビジネスページと連携済み',
      'Meta Business Suite にアクセスできる',
    ],
    note: '要件を満たしていない場合は「手入力」を選んでください。',
  },
  {
    id: 'screenshot' as const,
    icon: <FileImage size={20} />,
    label: 'スクショで入力',
    badge: '簡単',
    badgeColor: '#3b82f6',
    desc: 'Instagramアプリのインサイト画面をスクリーンショットして、数値を見ながら入力します。',
    requirements: [
      'スマホのInstagramアプリを開く',
      '「インサイト」→「リーチしたアカウント数」等を確認',
      'この画面で表示された数字を入力するだけ',
    ],
    note: 'API不要・初心者の方におすすめです。',
  },
  {
    id: 'manual' as const,
    icon: <PenLine size={20} />,
    label: '手入力',
    badge: '自由入力',
    badgeColor: '#8b5cf6',
    desc: '手元にある数字を自由に入力します。他のツールや記録からの転記にも対応。',
    requirements: [],
    note: 'わかる項目だけ入力すれば分析できます。',
  },
];

const emptyForm = (): Omit<SNSAccount, 'id' | 'createdAt' | 'weeklyData'> => ({
  platform: 'instagram',
  accountName: '',
  accountUrl: '',
  role: 'official',
  operator: '',
  status: 'manual',
  connectionMethod: 'manual',
  manageUrl: '',
  includeInAnalysis: true,
  hasAds: false,
  notes: '',
});

const emptyWeekly = (): SNSWeeklyData => ({
  week: new Date().toISOString().slice(0, 10),
  posts: 0, impressions: 0, reach: 0, clicks: 0, profileVisits: 0,
  linkClicks: 0, saves: 0, shares: 0, comments: 0, followersGained: 0,
  lineRegistrations: 0, hpVisits: 0, inquiries: 0, appointments: 0,
  visits: 0, contracts: 0, adCost: 0,
});

type ViewMode = 'list' | 'add' | 'detail' | 'weekly';

export default function SNSManager({ state, onUpdate }: Props) {
  const [view, setView] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterPlatform, setFilterPlatform] = useState<SNSPlatform | 'all'>('all');
  const [sortBy, setSortBy] = useState<'inquiries' | 'reach' | 'score' | 'adcost'>('inquiries');
  const [form, setForm] = useState(emptyForm());
  const [weeklyForm, setWeeklyForm] = useState<SNSWeeklyData>(emptyWeekly());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // Instagramアカウント追加時の連携方法選択ステップ
  const [igMethodStep, setIgMethodStep] = useState<'select' | 'confirm' | 'form'>('select');
  const [igMethod, setIgMethod] = useState<'api' | 'screenshot' | 'manual' | null>(null);

  const accounts = state.snsAccounts ?? [];

  const filtered = accounts
    .filter(a => filterPlatform === 'all' || a.platform === filterPlatform)
    .sort((a, b) => {
      const aw = a.weeklyData[0];
      const bw = b.weeklyData[0];
      if (sortBy === 'inquiries') return (bw?.inquiries ?? 0) - (aw?.inquiries ?? 0);
      if (sortBy === 'reach') return (bw?.reach ?? 0) - (aw?.reach ?? 0);
      if (sortBy === 'score') return calcScore(b) - calcScore(a);
      if (sortBy === 'adcost') return (bw?.adCost ?? 0) - (aw?.adCost ?? 0);
      return 0;
    });

  const selected = accounts.find(a => a.id === selectedId);

  const usedPlatforms = [...new Set(accounts.map(a => a.platform))];

  const totalLatest = accounts
    .filter(a => a.includeInAnalysis && a.weeklyData.length > 0)
    .map(a => a.weeklyData[0]);
  const totals = {
    reach: totalLatest.reduce((s, w) => s + w.reach, 0),
    inquiries: totalLatest.reduce((s, w) => s + w.inquiries, 0),
    lineRegistrations: totalLatest.reduce((s, w) => s + w.lineRegistrations, 0),
    adCost: totalLatest.reduce((s, w) => s + w.adCost, 0),
    contracts: totalLatest.reduce((s, w) => s + w.contracts, 0),
  };

  const ranked = accounts
    .filter(a => a.weeklyData.length > 0 && a.includeInAnalysis)
    .sort((a, b) => (b.weeklyData[0]?.inquiries ?? 0) - (a.weeklyData[0]?.inquiries ?? 0));
  const best = ranked[0];
  const worst = [...accounts].filter(a => a.weeklyData.length > 0 && a.includeInAnalysis)
    .sort((a, b) => calcScore(a) - calcScore(b))[0];

  const handleAdd = () => {
    const id = `sns${Date.now()}`;
    const platformInfo = getPlatformInfo(form.platform);
    const method = form.platform === 'instagram' ? (igMethod ?? 'manual') : undefined;
    const newAccount: SNSAccount = {
      ...form,
      id,
      connectionMethod: method,
      status: method === 'api' ? 'connected' : 'manual',
      manageUrl: form.manageUrl || platformInfo?.manageUrl || '',
      createdAt: new Date().toISOString().slice(0, 10),
      weeklyData: [],
    };
    onUpdate({ snsAccounts: [...accounts, newAccount] });
    setView('list');
    setForm(emptyForm());
    setIgMethod(null);
    setIgMethodStep('select');
  };

  const handleAddWeekly = () => {
    if (!selectedId) return;
    const updated = accounts.map(a => {
      if (a.id !== selectedId) return a;
      return { ...a, weeklyData: [weeklyForm, ...a.weeklyData] };
    });
    onUpdate({ snsAccounts: updated });
    setWeeklyForm(emptyWeekly());
    setView('detail');
  };

  const handleDelete = (id: string) => {
    onUpdate({ snsAccounts: accounts.filter(a => a.id !== id) });
  };

  const goToAdd = (platform?: SNSPlatform) => {
    setForm({ ...emptyForm(), platform: platform ?? 'instagram' });
    setIgMethod(null);
    setIgMethodStep('select');
    setView('add');
  };

  // ---- 追加ビュー ----
  if (view === 'add') {
    const platformInfo = getPlatformInfo(form.platform);

    // Instagramの場合：方法選択ステップ
    if (form.platform === 'instagram' && igMethodStep === 'select') {
      return (
        <div className="max-w-2xl space-y-5">
          <div className="flex items-center gap-3">
            <button onClick={() => setView('list')} className="text-sm" style={{ color: 'var(--accent)' }}>← 戻る</button>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>Instagramのデータ連携方法を選ぶ</h1>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Instagramのデータをどの方法で入力するか選んでください。後から変更できます。
          </p>
          <div className="space-y-3">
            {IG_METHODS.map(m => (
              <button
                key={m.id}
                onClick={() => { setIgMethod(m.id); setIgMethodStep('confirm'); }}
                className="w-full text-left rounded-xl border p-4 transition-all hover:opacity-90"
                style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--navy)', color: 'white' }}>
                    {m.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{m.label}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium text-white" style={{ background: m.badgeColor }}>{m.badge}</span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>{m.desc}</p>
                  </div>
                  <ArrowRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </div>
              </button>
            ))}
          </div>
          <div className="text-center">
            <button onClick={() => { setForm(f => ({ ...f, platform: 'youtube' })); }}
              className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Instagramではなく別のSNSを追加する →
            </button>
          </div>
        </div>
      );
    }

    // Instagram連携方法の確認・条件チェック
    if (form.platform === 'instagram' && igMethodStep === 'confirm' && igMethod) {
      const m = IG_METHODS.find(x => x.id === igMethod)!;
      return (
        <div className="max-w-2xl space-y-5">
          <div className="flex items-center gap-3">
            <button onClick={() => setIgMethodStep('select')} className="text-sm" style={{ color: 'var(--accent)' }}>← 戻る</button>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>{m.label}で連携する</h1>
          </div>

          {m.requirements.length > 0 && (
            <div className="rounded-xl border p-4 space-y-2" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>
                {igMethod === 'api' ? '✅ 以下の条件が揃っているか確認してください' : '📱 手順'}
              </div>
              {m.requirements.map((req, i) => (
                <div key={i} className="flex items-start gap-2 text-xs" style={{ color: 'var(--text)' }}>
                  <span className="flex-shrink-0 mt-0.5" style={{ color: 'var(--success)' }}>✓</span>
                  {req}
                </div>
              ))}
              <p className="text-xs mt-2 pt-2 border-t" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>{m.note}</p>
            </div>
          )}

          {igMethod === 'screenshot' && (
            <div className="rounded-xl border p-4" style={{ background: 'rgba(59,130,246,0.05)', borderColor: 'rgba(59,130,246,0.2)' }}>
              <div className="text-xs font-bold mb-2" style={{ color: '#3b82f6' }}>📸 スクショの見方</div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Instagramアプリ → プロフィール → 右上「インサイト」→「リーチしたアカウント数」「プロフィールへのアクセス」「リンクのクリック数」などを確認して、この画面の数字を入力してください。週ごとのデータを選ぶと、週次データに合わせられます。
              </p>
            </div>
          )}

          {igMethod === 'api' && (
            <div className="rounded-xl border p-4" style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}>
              <div className="text-xs font-bold mb-1" style={{ color: 'var(--danger)' }}>⚠️ 注意</div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                公式APIは現在このアプリでは自動取得に対応していません。「API連携済み」としてアカウントを登録しておき、データは手動で入力する形になります。将来的な自動取得に備えた設定として使用できます。
              </p>
            </div>
          )}

          <button
            onClick={() => setIgMethodStep('form')}
            className="w-full py-3 rounded-lg text-sm font-semibold text-white"
            style={{ background: 'var(--navy)' }}>
            アカウント情報の入力へ進む →
          </button>
        </div>
      );
    }

    // アカウント情報フォーム（共通）
    return (
      <div className="max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (form.platform === 'instagram' && igMethodStep === 'form') {
                setIgMethodStep('confirm');
              } else {
                setView('list');
              }
            }}
            className="text-sm" style={{ color: 'var(--accent)' }}>← 戻る</button>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>SNSアカウントを追加</h1>
        </div>

        {igMethod && (
          <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            {igMethod === 'api' && <Wifi size={12} />}
            {igMethod === 'screenshot' && <FileImage size={12} />}
            {igMethod === 'manual' && <PenLine size={12} />}
            連携方法: {IG_METHODS.find(m => m.id === igMethod)?.label}
            <button onClick={() => setIgMethodStep('select')} className="ml-auto" style={{ color: 'var(--accent)' }}>変更</button>
          </div>
        )}

        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>SNS種別</label>
              <select value={form.platform} onChange={e => {
                const p = e.target.value as SNSPlatform;
                setForm(f => ({ ...f, platform: p }));
                if (p === 'instagram') { setIgMethod(null); setIgMethodStep('select'); }
              }}
                className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }}>
                {PLATFORMS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>アカウントの役割</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as SNSAccountRole }))}
                className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }}>
                {ROLES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>アカウント名</label>
              <input value={form.accountName} onChange={e => setForm(f => ({ ...f, accountName: e.target.value }))}
                placeholder="例: 会社公式Instagram" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>アカウントURL</label>
              <input value={form.accountUrl} onChange={e => setForm(f => ({ ...f, accountUrl: e.target.value }))}
                placeholder="https://instagram.com/@yourhandle" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>運用担当者</label>
              <input value={form.operator} onChange={e => setForm(f => ({ ...f, operator: e.target.value }))}
                placeholder="担当者名" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>管理画面URL</label>
              <input value={form.manageUrl || platformInfo?.manageUrl || ''} onChange={e => setForm(f => ({ ...f, manageUrl: e.target.value }))}
                placeholder={platformInfo?.manageUrl || '管理画面のURL'} className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }} />
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--text)' }}>
                <input type="checkbox" checked={form.includeInAnalysis} onChange={e => setForm(f => ({ ...f, includeInAnalysis: e.target.checked }))} />
                分析対象に含める
              </label>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--text)' }}>
                <input type="checkbox" checked={form.hasAds} onChange={e => setForm(f => ({ ...f, hasAds: e.target.checked }))} />
                広告費を管理する
              </label>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>備考</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={2} placeholder="このアカウントの補足説明" className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }} />
            </div>
          </div>

          <div className="rounded-lg p-3" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>
              「{getRoleLabel(form.role)}」の重点指標
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {ROLE_FOCUS[form.role].metrics.join(' / ')}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              目標: {ROLE_FOCUS[form.role].goal}
            </div>
          </div>

          <button onClick={handleAdd} disabled={!form.accountName}
            className="w-full py-3 rounded-lg text-sm font-semibold text-white disabled:opacity-40"
            style={{ background: 'var(--navy)' }}>
            アカウントを追加する
          </button>
        </div>
      </div>
    );
  }

  // ---- 週次データ入力ビュー ----
  if (view === 'weekly' && selected) {
    const isInstagram = selected.platform === 'instagram';
    const method = selected.connectionMethod;

    return (
      <div className="max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('detail')} className="text-sm" style={{ color: 'var(--accent)' }}>← 戻る</button>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>週次データを入力</h1>
        </div>
        <div className="text-sm px-1" style={{ color: 'var(--text-muted)' }}>
          {getPlatformLabel(selected.platform)} / {selected.accountName} / {getRoleLabel(selected.role)}
          {method && <span className="ml-2 text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            {method === 'api' ? '公式API' : method === 'screenshot' ? 'スクショ入力' : '手入力'}
          </span>}
        </div>

        {/* スクショ入力の場合のヒント */}
        {isInstagram && method === 'screenshot' && (
          <div className="rounded-xl border p-4" style={{ background: 'rgba(59,130,246,0.06)', borderColor: 'rgba(59,130,246,0.2)' }}>
            <div className="text-xs font-bold mb-1" style={{ color: '#3b82f6' }}>📱 Instagramアプリでの確認方法</div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              プロフィール → 右上「インサイト」→ 「リーチしたアカウント数」「プロフィールへのアクセス」「リンクのクリック数」「フォロワー」を確認してください。
              期間は「直近7日間」に合わせると週次データに対応します。
            </p>
          </div>
        )}

        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text)' }}>週開始日</label>
            <input type="date" value={weeklyForm.week} onChange={e => setWeeklyForm(f => ({ ...f, week: e.target.value }))}
              className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }} />
          </div>

          {/* Instagramの場合はファネル順に表示 */}
          {isInstagram ? (
            <>
              <div>
                <div className="text-xs font-bold mb-2 pb-1 border-b" style={{ color: 'var(--text)', borderColor: 'var(--border)' }}>
                  📊 リーチ → 成約のファネル（インサイト画面から入力）
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['posts', '投稿数（週の合計）', '記事・リール数'],
                    ['reach', 'リーチ数', 'インサイト「リーチしたアカウント数」'],
                    ['impressions', '表示回数（インプレッション）', 'インサイト「インプレッション数」'],
                    ['profileVisits', 'プロフィールへのアクセス数', 'インサイト「プロフィールへのアクセス」'],
                    ['linkClicks', 'リンクのクリック数', 'プロフィールのリンクやストーリーのリンク'],
                    ['lineRegistrations', 'LINEリンク経由の登録数', 'LINEアカウントの友だち追加数'],
                    ['hpVisits', 'HPへの流入数', '設定したリンクからのHP訪問'],
                    ['inquiries', '問い合わせ数', 'HP問合せやDM等'],
                    ['appointments', '来店予約数', '予約フォーム等からの件数'],
                    ['visits', '来店数', '実際に来店した件数'],
                    ['contracts', '成約数', ''],
                  ] as const).map(([key, label, hint]) => (
                    <div key={key}>
                      <label className="block text-xs font-semibold mb-0.5" style={{ color: 'var(--text)' }}>{label}</label>
                      {hint && <div className="text-xs mb-1" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>{hint}</div>}
                      <NumInput
                        value={weeklyForm[key]}
                        onChange={v => setWeeklyForm(f => ({ ...f, [key]: v }))}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>エンゲージメント</div>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['saves', '保存数'],
                    ['shares', 'シェア数'],
                    ['comments', 'コメント数'],
                    ['followersGained', 'フォロワー増加数'],
                    ['clicks', 'その他クリック数'],
                  ] as const).map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>{label}</label>
                      <NumInput value={weeklyForm[key]} onChange={v => setWeeklyForm(f => ({ ...f, [key]: v }))} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                {([
                  ['posts', '投稿数'], ['impressions', '表示回数'], ['reach', 'リーチ数'], ['clicks', 'クリック数'],
                  ['profileVisits', 'プロフィールアクセス'], ['linkClicks', 'リンククリック数'], ['saves', '保存数'], ['shares', 'シェア数'],
                  ['comments', 'コメント数'], ['followersGained', 'フォロワー増加数'],
                ] as const).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>{label}</label>
                    <NumInput value={weeklyForm[key]} onChange={v => setWeeklyForm(f => ({ ...f, [key]: v }))} />
                  </div>
                ))}
              </div>
              <div className="pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>成果（コンバージョン）</div>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['lineRegistrations', 'LINE登録数'], ['hpVisits', 'HP流入数'],
                    ['inquiries', '問い合わせ数'], ['appointments', '来店予約数'],
                    ['visits', '来店数'], ['contracts', '成約数'],
                    ['adCost', '広告費（円）'],
                  ] as const).map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text)' }}>{label}</label>
                      <NumInput value={weeklyForm[key]} onChange={v => setWeeklyForm(f => ({ ...f, [key]: v }))} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {isInstagram && (
            <div className="pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>広告費（Instagram広告を運用している場合）</div>
              <NumInput value={weeklyForm.adCost} onChange={v => setWeeklyForm(f => ({ ...f, adCost: v }))} suffix="円" />
            </div>
          )}

          <button onClick={handleAddWeekly}
            className="w-full py-3 rounded-lg text-sm font-semibold text-white"
            style={{ background: 'var(--navy)' }}>
            データを保存する
          </button>
        </div>
      </div>
    );
  }

  // ---- 詳細ビュー ----
  if (view === 'detail' && selected) {
    const verdict = getVerdict(selected);
    const focus = ROLE_FOCUS[selected.role];
    const platformInfo = getPlatformInfo(selected.platform);
    const latest = selected.weeklyData[0];
    const prev = selected.weeklyData[1];
    const score = calcScore(selected);

    const trend = (curr: number, prev: number) => {
      if (!prev) return null;
      const diff = curr - prev;
      if (diff > 0) return <span className="text-xs flex items-center gap-0.5" style={{ color: 'var(--success)' }}><TrendingUp size={10} />+{diff}</span>;
      if (diff < 0) return <span className="text-xs flex items-center gap-0.5" style={{ color: 'var(--danger)' }}><TrendingDown size={10} />{diff}</span>;
      return <span className="text-xs" style={{ color: 'var(--text-muted)' }}><Minus size={10} /></span>;
    };

    return (
      <div className="max-w-3xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setView('list')} className="text-sm" style={{ color: 'var(--accent)' }}>← 一覧</button>
            <div>
              <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>{selected.accountName}</h1>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {getPlatformLabel(selected.platform)} / {getRoleLabel(selected.role)} / {selected.operator}
                {selected.connectionMethod && (
                  <span className="ml-2 px-1.5 py-0.5 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    {selected.connectionMethod === 'api' ? '公式API' : selected.connectionMethod === 'screenshot' ? 'スクショ入力' : '手入力'}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {platformInfo?.manageUrl && (
              <a href={platformInfo.manageUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border"
                style={{ borderColor: 'var(--border)', color: 'var(--accent)', background: 'var(--card)' }}>
                <ExternalLink size={11} /> 管理画面
              </a>
            )}
            {platformInfo?.adUrl && (
              <a href={platformInfo.adUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border"
                style={{ borderColor: 'var(--border)', color: 'var(--accent)', background: 'var(--card)' }}>
                <ExternalLink size={11} /> 広告管理
              </a>
            )}
            <button onClick={() => { setView('weekly'); setWeeklyForm(emptyWeekly()); }}
              className="text-xs px-3 py-1.5 rounded-lg text-white"
              style={{ background: 'var(--navy)' }}>
              週次データを入力
            </button>
          </div>
        </div>

        {/* スコアと判定 */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl p-4 text-center" style={{ background: verdict.bg, border: `1px solid var(--border)` }}>
            <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>課題スコア</div>
            <div className="text-3xl font-bold" style={{ color: score < 50 ? 'var(--danger)' : score < 70 ? 'var(--warn)' : 'var(--success)' }}>{score}</div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>/ 100</div>
          </div>
          <div className="col-span-2 rounded-xl p-4" style={{ background: verdict.bg, border: '1px solid var(--border)' }}>
            <div className="text-xs font-bold mb-1" style={{ color: verdict.color }}>{verdict.label}</div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>{getAIComment(selected)}</p>
          </div>
        </div>

        {/* Instagram ファネル */}
        {selected.platform === 'instagram' && latest && (
          <InstagramFunnel w={latest} />
        )}

        {/* 重点指標 */}
        <div className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>役割別 重点指標: {focus.goal}</div>
          <div className="flex flex-wrap gap-2">
            {focus.metrics.map(m => (
              <span key={m} className="text-xs px-2 py-1 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>{m}</span>
            ))}
          </div>
        </div>

        {/* 最新週の数字 */}
        {latest && (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <div className="px-4 py-2.5 text-xs font-bold" style={{ background: 'var(--navy)', color: 'white' }}>
              最新週（{latest.week}）
            </div>
            <div className="p-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
              {([
                ['reach', 'リーチ'], ['profileVisits', 'プロフィール'], ['linkClicks', 'リンクClick'],
                ['lineRegistrations', 'LINE登録'], ['hpVisits', 'HP流入'], ['inquiries', '問い合わせ'],
                ['appointments', '来店予約'], ['contracts', '成約'], ['adCost', '広告費(円)'],
              ] as const).map(([key, label]) => {
                const val = latest[key];
                const pval = prev ? prev[key] : undefined;
                return (
                  <div key={key} className="text-center rounded-lg p-2" style={{ background: 'var(--bg)' }}>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</div>
                    <div className="text-base font-bold" style={{ color: 'var(--text)' }}>{val.toLocaleString()}</div>
                    {pval !== undefined && trend(val, pval)}
                  </div>
                );
              })}
            </div>
            {latest.adCost > 0 && latest.inquiries > 0 && (
              <div className="px-4 pb-3 flex gap-4 text-sm">
                <div style={{ color: 'var(--text-muted)' }}>問い合わせ単価: <span className="font-bold" style={{ color: 'var(--text)' }}>{Math.round(latest.adCost / latest.inquiries).toLocaleString()}円</span></div>
                {latest.contracts > 0 && <div style={{ color: 'var(--text-muted)' }}>成約単価: <span className="font-bold" style={{ color: 'var(--text)' }}>{Math.round(latest.adCost / latest.contracts).toLocaleString()}円</span></div>}
              </div>
            )}
          </div>
        )}

        {/* 週次推移 */}
        {selected.weeklyData.length > 1 && (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <div className="px-4 py-2.5 text-xs font-bold" style={{ background: 'var(--navy)', color: 'white' }}>週次推移</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ background: 'var(--bg)' }}>
                    {['週', 'リーチ', 'LINE登録', '問合せ', '成約', '広告費'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-semibold" style={{ color: 'var(--text-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selected.weeklyData.map((w, i) => (
                    <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>{w.week}</td>
                      <td className="px-3 py-2 font-medium" style={{ color: 'var(--text)' }}>{w.reach.toLocaleString()}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text)' }}>{w.lineRegistrations}</td>
                      <td className="px-3 py-2 font-bold" style={{ color: w.inquiries > 0 ? 'var(--success)' : 'var(--text-muted)' }}>{w.inquiries}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text)' }}>{w.contracts}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>{w.adCost > 0 ? `${w.adCost.toLocaleString()}円` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selected.weeklyData.length === 0 && (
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

  // ---- リスト表示 ----
  const allPlatformsInUse = [...new Set(accounts.map(a => a.platform))];

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>SNSアカウント管理</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            複数アカウントをまとめて管理し、役割別・アカウント別に成果を分析します
          </p>
        </div>
        <button onClick={() => goToAdd()}
          className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg text-white font-medium"
          style={{ background: 'var(--navy)' }}>
          <Plus size={14} /> アカウントを追加
        </button>
      </div>

      {/* 全体サマリー */}
      {accounts.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '総リーチ', value: totals.reach.toLocaleString(), unit: '件' },
            { label: 'LINE登録', value: totals.lineRegistrations, unit: '件' },
            { label: '問い合わせ', value: totals.inquiries, unit: '件' },
            { label: '総広告費', value: `${(totals.adCost / 10000).toFixed(1)}万`, unit: '円' },
          ].map(m => (
            <div key={m.label} className="rounded-xl p-4 text-center" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{m.label}</div>
              <div className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{m.value}<span className="text-sm font-normal ml-0.5" style={{ color: 'var(--text-muted)' }}>{m.unit}</span></div>
            </div>
          ))}
        </div>
      )}

      {/* AI総合判定 */}
      {best && worst && (
        <div className="rounded-xl border p-4 space-y-2" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs font-bold" style={{ color: 'var(--text)' }}>AI総合判定</div>
          <div className="flex gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs" style={{ background: '#f0fdf4', color: 'var(--success)' }}>
              <CheckCircle size={12} /> 最成果: {getPlatformLabel(best.platform)} / {best.accountName}（問合せ{best.weeklyData[0]?.inquiries ?? 0}件）
            </div>
            <div className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs" style={{ background: '#fff5f5', color: 'var(--danger)' }}>
              <AlertTriangle size={12} /> 要改善: {getPlatformLabel(worst.platform)} / {worst.accountName}（スコア{calcScore(worst)}）
            </div>
          </div>
          {totals.adCost > 0 && totals.inquiries > 0 && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              今週の総広告費{totals.adCost.toLocaleString()}円に対し問い合わせ{totals.inquiries}件。全体問い合わせ単価 <strong style={{ color: 'var(--text)' }}>{Math.round(totals.adCost / totals.inquiries).toLocaleString()}円</strong>。
            </p>
          )}
        </div>
      )}

      {/* フィルタ・ソート */}
      {accounts.length > 0 && (
        <div className="flex gap-2 flex-wrap items-center">
          <div className="flex gap-1 rounded-lg p-1" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <button onClick={() => setFilterPlatform('all')}
              className="text-xs px-3 py-1.5 rounded-md font-medium transition-all"
              style={{ background: filterPlatform === 'all' ? 'var(--card)' : 'transparent', color: filterPlatform === 'all' ? 'var(--text)' : 'var(--text-muted)' }}>
              全SNS
            </button>
            {allPlatformsInUse.map(p => (
              <button key={p} onClick={() => setFilterPlatform(p)}
                className="text-xs px-3 py-1.5 rounded-md font-medium transition-all"
                style={{ background: filterPlatform === p ? 'var(--card)' : 'transparent', color: filterPlatform === p ? 'var(--text)' : 'var(--text-muted)' }}>
                {getPlatformLabel(p)}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>並び替え:</span>
            <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs border rounded-lg px-2 py-1.5" style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }}>
              <option value="inquiries">問い合わせ数順</option>
              <option value="reach">リーチ数順</option>
              <option value="score">課題スコア順</option>
              <option value="adcost">広告費順</option>
            </select>
          </div>
        </div>
      )}

      {/* アカウントカード一覧 */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border p-10 text-center" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            SNSアカウントがまだ登録されていません。<br />Instagram・YouTube・TikTok・Xなど複数アカウントを追加できます。
          </p>
          <button onClick={() => goToAdd()}
            className="text-sm px-5 py-2.5 rounded-lg text-white font-medium"
            style={{ background: 'var(--navy)' }}>
            最初のアカウントを追加する
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(acc => {
            const verdict = getVerdict(acc);
            const score = calcScore(acc);
            const latest = acc.weeklyData[0];
            const isExpanded = expandedId === acc.id;

            return (
              <div key={acc.id} className="rounded-xl border overflow-hidden"
                style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
                <div className="p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--navy)', color: 'white' }}>
                    {PLATFORMS.find(p => p.id === acc.platform)?.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{acc.accountName}</span>
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                        {getPlatformLabel(acc.platform)}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                        {getRoleLabel(acc.role)}
                      </span>
                      {acc.connectionMethod && (
                        <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                          {acc.connectionMethod === 'api' ? '公式API' : acc.connectionMethod === 'screenshot' ? 'スクショ' : '手入力'}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-3 mt-1.5 flex-wrap">
                      {latest ? (
                        <>
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>リーチ <strong style={{ color: 'var(--text)' }}>{latest.reach.toLocaleString()}</strong></span>
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>LINE登録 <strong style={{ color: 'var(--text)' }}>{latest.lineRegistrations}</strong></span>
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>問合せ <strong style={{ color: latest.inquiries > 0 ? 'var(--success)' : 'var(--text)' }}>{latest.inquiries}</strong></span>
                          {latest.adCost > 0 && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>広告費 <strong style={{ color: 'var(--text)' }}>{latest.adCost.toLocaleString()}円</strong></span>}
                        </>
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>データ未入力</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-bold" style={{ color: verdict.color }}>{verdict.label}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>スコア {score}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => { setSelectedId(acc.id); setView('detail'); }}
                        className="text-xs px-2.5 py-1.5 rounded-lg text-white"
                        style={{ background: 'var(--navy)' }}>
                        詳細
                      </button>
                      <button onClick={() => setExpandedId(isExpanded ? null : acc.id)}
                        className="text-xs px-2 py-1.5 rounded-lg border"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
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

      {/* 未使用SNS一覧 */}
      {accounts.length > 0 && (
        <div className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>未登録のSNS</div>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.filter(p => !usedPlatforms.includes(p.id)).map(p => (
              <button key={p.id} onClick={() => goToAdd(p.id)}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors hover:opacity-80"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--bg)' }}>
                <Plus size={11} /> {p.label}を追加
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
