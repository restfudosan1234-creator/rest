import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { ExternalLink, ChevronDown, ChevronUp, AlertTriangle, TrendingUp, Users, FileUp } from 'lucide-react';
import type { AppState, PropertyData, PortalCompetitor, PortalData } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import CsvImportModal, { type CsvColumn } from '../components/CsvImportModal';

const PORTAL_COLUMNS: CsvColumn[] = [
  { key: 'name', label: '物件名', type: 'string', aliases: ['name', '物件名', '物件', 'title'] },
  { key: 'type', label: '種別', type: 'string', aliases: ['type', '種別', '物件種別'] },
  { key: 'price', label: '価格(万円)', type: 'number', aliases: ['price', '価格', '金額', '売値'] },
  { key: 'location', label: '所在地', type: 'string', aliases: ['location', '所在地', '住所', 'address'] },
  { key: 'listedDate', label: '掲載開始日', type: 'date', aliases: ['listeddate', '掲載開始', '開始日', '掲載日'] },
  { key: 'views', label: 'PV数', type: 'number', aliases: ['views', 'pv', 'ページビュー', '閲覧数'] },
  { key: 'inquiries', label: '問い合わせ数', type: 'number', aliases: ['inquiries', '問い合わせ', 'inquiry'] },
  { key: 'favorites', label: 'お気に入り数', type: 'number', aliases: ['favorites', 'お気に入り', 'favorite', 'fav'] },
  { key: 'visits', label: '来店数', type: 'number', aliases: ['visits', '来店', 'visit'] },
  { key: 'contracts', label: '成約数', type: 'number', aliases: ['contracts', '成約', 'contract'] },
  { key: 'adCost', label: '広告費', type: 'number', aliases: ['adcost', '広告費', '掲載料', 'cost'] },
  { key: 'photoCount', label: '写真枚数', type: 'number', aliases: ['photocount', '写真枚数', '写真数', 'photo'] },
];

interface Props { state: AppState; onUpdate: (patch: Partial<AppState>) => void; }

const ALL_PORTALS = [
  { name: 'SUUMO', url: 'https://suumo.jp/edit/', color: '#00a040' },
  { name: 'HOME\'S', url: 'https://www.homes.co.jp/owner/', color: '#ff6600' },
  { name: 'athome', url: 'https://www.athome.co.jp/owner/', color: '#e60012' },
  { name: 'Yahoo!不動産', url: 'https://realestate.yahoo.co.jp/account/', color: '#ff0033' },
  { name: 'おうちの語り部', url: 'https://www.ouchi-kataribe.com/', color: '#4a90e2' },
  { name: 'いえらぶ', url: 'https://ielove.co.jp/', color: '#ff6600' },
  { name: '楽待', url: 'https://www.rakumachi.jp/', color: '#e60012' },
  { name: '健美家', url: 'https://www.kenbiya.com/', color: '#1a56a0' },
  { name: 'ニフティ不動産', url: 'https://estate.nifty.com/', color: '#ff6600' },
  { name: 'LifullHomes', url: 'https://www.homes.co.jp/', color: '#ff4500' },
];

function getImprovementSuggestions(prop: PropertyData, competitor?: PortalCompetitor) {
  const rate = prop.views > 0 ? (prop.inquiries / prop.views) * 100 : 0;
  const suggestions: { category: string; current: string; suggested: string; reason: string }[] = [];

  if (prop.photoCount < 10) {
    suggestions.push({
      category: '写真枚数',
      current: `${prop.photoCount}枚`,
      suggested: '15枚以上',
      reason: '写真が10枚未満の物件は問い合わせ率が平均40%低下します。LDK・各居室・収納・外観・周辺環境をすべて掲載してください。',
    });
  }
  if (prop.firstPhotoDesc && !prop.firstPhotoDesc.includes('LDK') && !prop.firstPhotoDesc.includes('リビング')) {
    suggestions.push({
      category: '1枚目の写真',
      current: prop.firstPhotoDesc,
      suggested: '明るいLDK・リビング全景',
      reason: '1枚目はサムネイルとして一覧に表示されます。LDK写真に変えると平均クリック率が1.8倍向上します。',
    });
  }
  if (rate < 0.8 && prop.views > 200) {
    suggestions.push({
      category: 'タイトル',
      current: `${prop.name}（現行タイトル）`,
      suggested: `【${prop.price}万円・月々${Math.round(prop.price * 0.35 / 100)}万円台】${prop.location}・駐車2台・${prop.type === '売戸建' ? '庭付き・収納豊富' : 'リフォーム済み'}`,
      reason: '月々支払い額を入れると検討層が行動しやすくなります。数字・スペック・地名を冒頭に配置することで検索表示時の視認性が上がります。',
    });
    suggestions.push({
      category: '物件コメント冒頭',
      current: '（現状のコメント）',
      suggested: `「${prop.location}の${prop.type}。${prop.price}万円（諸費用込み約${Math.round(prop.price * 1.06)}万円）。月々約${Math.round(prop.price * 0.35 / 100)}万円〜のお支払い。駐車2台・収納充実・即入居可。周辺スーパー・学校・病院徒歩10分圏内。」`,
      reason: 'コメント上位3行で離脱するユーザーが60%います。支払い額・入居可否・生活利便性を最初の3文に凝縮してください。',
    });
  }
  if (prop.favorites > prop.inquiries * 6) {
    suggestions.push({
      category: '問い合わせ誘導',
      current: '通常の「問い合わせ」ボタンのみ',
      suggested: '「この物件について相談する（返答は当日中）」「無料で資金計算してみる」のような文言をコメント末尾に追記',
      reason: 'お気に入りが多いが問い合わせが少ない場合、「次の一歩」を明示することで転換率が改善します。',
    });
  }

  if (competitor) {
    if ((competitor.photoCount || 0) > prop.photoCount) {
      suggestions.push({
        category: '競合比較：写真',
        current: `自社: ${prop.photoCount}枚`,
        suggested: `競合「${competitor.company}」は${competitor.photoCount}枚掲載。最低でも同数以上に増やす`,
        reason: '写真枚数で劣ると一覧での比較選択で脱落する可能性があります。',
      });
    }
    suggestions.push({
      category: '競合比較：キャッチコピー',
      current: '（自社の現行キャッチコピー）',
      suggested: `競合: 「${competitor.catchCopy}」→ 自社は価格・立地・特徴を組み合わせた独自訴求点を前面に出す`,
      reason: '同条件物件で競合に埋もれないため、自社のみの強みを1フレーズで伝えてください。',
    });
  }

  return suggestions;
}

function getPortalAI(prop: PropertyData, portalName: string): { text: string; actions: string[]; checkMetrics: string[]; type: 'danger' | 'warning' | 'success' | 'info' } {
  const rate = prop.views > 0 ? (prop.inquiries / prop.views) * 100 : 0;
  if (rate < 0.5 && prop.views > 300) {
    return {
      type: 'danger',
      text: `${prop.name}はPV${prop.views.toLocaleString()}件に対し問い合わせ率${rate.toFixed(2)}%と業界平均（0.8〜1.2%）の半分以下です。`,
      actions: [
        `写真1枚目を「${prop.firstPhotoDesc}」からLDKに変更する`,
        'コメント冒頭に月々支払い額・駐車台数・入居可否を追記する',
        '変更後2週間で問い合わせ率0.8%達成を目標にする',
      ],
      checkMetrics: [`問い合わせ率 ${rate.toFixed(2)}%`, `PV ${prop.views.toLocaleString()}件`, `お気に入り ${prop.favorites}件`],
    };
  }
  if (prop.favorites > prop.inquiries * 5) {
    return {
      type: 'warning',
      text: `${prop.name}はお気に入り${prop.favorites}件に対し問い合わせ${prop.inquiries}件と転換率が低い状態です。「欲しいが踏み出せない」層が多い可能性があります。`,
      actions: [
        'コメント末尾に「当日相談受付中」「資金計算無料」を追記する',
        'オープンハウス情報を掲載してハードルを下げる',
      ],
      checkMetrics: [`お気に入り ${prop.favorites}件`, `問い合わせ ${prop.inquiries}件`, `問い合わせ率 ${rate.toFixed(2)}%`],
    };
  }
  if (rate >= 1.2) {
    return {
      type: 'success',
      text: `${portalName}の${prop.name}は問い合わせ率${rate.toFixed(2)}%と業界平均以上の良好な状態です。`,
      actions: ['この物件の写真構成・タイトル・コメントパターンを他の物件にも横展開する'],
      checkMetrics: [`問い合わせ率 ${rate.toFixed(2)}%`, `PV ${prop.views.toLocaleString()}件`],
    };
  }
  return {
    type: 'info',
    text: `${prop.name}の問い合わせ率は${rate.toFixed(2)}%です。平均（0.8〜1.2%）を下回っている場合は写真・タイトル・コメントの見直しをお勧めします。`,
    actions: ['写真・タイトル・コメントを見直す'],
    checkMetrics: [`問い合わせ率 ${rate.toFixed(2)}%`, `PV ${prop.views.toLocaleString()}件`],
  };
}

function CompetitorCard({ comp }: { comp: PortalCompetitor }) {
  return (
    <div className="rounded-lg border p-3" style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>{comp.company}</span>
        {comp.inquiries !== undefined && (
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#fef3c7', color: '#92400e' }}>
            問い合わせ {comp.inquiries}件
          </span>
        )}
      </div>
      <div className="space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
        <div><span className="font-medium" style={{ color: 'var(--text)' }}>タイトル:</span> {comp.title}</div>
        <div><span className="font-medium" style={{ color: 'var(--text)' }}>キャッチ:</span> {comp.catchCopy}</div>
        <div><span className="font-medium" style={{ color: 'var(--text)' }}>1枚目:</span> {comp.firstPhoto} / 写真{comp.photoCount}枚</div>
      </div>
    </div>
  );
}

function ImprovementTable({ suggestions }: { suggestions: ReturnType<typeof getImprovementSuggestions> }) {
  if (suggestions.length === 0) return null;
  return (
    <div className="space-y-3">
      {suggestions.map((s, i) => (
        <div key={i} className="rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          <div className="px-4 py-2 text-xs font-bold" style={{ background: 'var(--navy)', color: 'white' }}>
            {s.category}
          </div>
          <div className="grid grid-cols-2 divide-x" style={{ borderColor: 'var(--border)' }}>
            <div className="p-3">
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>現状</div>
              <div className="text-xs" style={{ color: 'var(--text)' }}>{s.current}</div>
            </div>
            <div className="p-3" style={{ background: '#f0fdf4' }}>
              <div className="text-xs mb-1" style={{ color: '#166534' }}>改善案</div>
              <div className="text-xs font-medium" style={{ color: '#166534' }}>{s.suggested}</div>
            </div>
          </div>
          <div className="px-4 py-2 text-xs" style={{ background: '#fffbeb', color: '#92400e', borderTop: '1px solid var(--border)' }}>
            理由: {s.reason}
          </div>
        </div>
      ))}
    </div>
  );
}

function PropertyCard({ prop, portalName }: { prop: PropertyData; portalName: string }) {
  const [open, setOpen] = useState(false);
  const rate = prop.views > 0 ? (prop.inquiries / prop.views) * 100 : 0;
  const isBad = rate < 0.8 && prop.views > 200;
  const isWarn = rate < 1.2 && prop.views > 100;
  const statusColor = isBad ? 'var(--danger)' : isWarn ? 'var(--warn)' : 'var(--success)';
  const suggestions = getImprovementSuggestions(prop, prop.competitors?.[0]);

  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: isBad ? '#fca5a5' : 'var(--border)', background: isBad ? '#fff5f5' : 'var(--card)' }}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <div className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{prop.name}</div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {prop.location} ・ {prop.price.toLocaleString()}万円 ・ {prop.type}
            </div>
          </div>
          <div className="flex-shrink-0 text-right">
            <div className="text-xs font-bold" style={{ color: statusColor }}>問い合わせ率</div>
            <div className="text-lg font-bold" style={{ color: statusColor }}>{rate.toFixed(2)}%</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>目標 0.8%</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-3">
          {[
            { label: 'PV', v: prop.views.toLocaleString() },
            { label: '問合せ', v: prop.inquiries },
            { label: 'お気に入り', v: prop.favorites },
            { label: '写真', v: `${prop.photoCount}枚` },
          ].map(m => (
            <div key={m.label} className="text-center rounded-lg p-2" style={{ background: 'var(--bg)' }}>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.label}</div>
              <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>{m.v}</div>
            </div>
          ))}
        </div>

        {(() => { const ai = getPortalAI(prop, portalName); return <AIComment text={ai.text} type={ai.type} actions={ai.actions} checkMetrics={ai.checkMetrics} />; })()}

        {prop.propertyUrl && (
          <a href={prop.propertyUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs mt-2"
            style={{ color: 'var(--accent)' }}>
            <ExternalLink size={11} /> 掲載ページを開く
          </a>
        )}
      </div>

      {(suggestions.length > 0 || (prop.competitors && prop.competitors.length > 0)) && (
        <div style={{ borderTop: '1px solid var(--border)' }}>
          <button
            onClick={() => setOpen(!open)}
            className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-gray-50"
            style={{ color: 'var(--text)' }}
          >
            <span className="flex items-center gap-1.5">
              <TrendingUp size={13} />
              具体的な改善案を見る ({suggestions.length}件)
              {prop.competitors && prop.competitors.length > 0 && (
                <span className="ml-1 flex items-center gap-1">
                  <Users size={12} /> 競合比較あり
                </span>
              )}
            </span>
            {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {open && (
            <div className="px-4 pb-4 space-y-4">
              {prop.competitors && prop.competitors.length > 0 && (
                <div>
                  <div className="text-xs font-semibold mb-2 flex items-center gap-1" style={{ color: 'var(--text)' }}>
                    <AlertTriangle size={12} style={{ color: 'var(--warn)' }} /> 同条件の競合物件
                  </div>
                  <div className="space-y-2">
                    {prop.competitors.map((c, i) => <CompetitorCard key={i} comp={c} />)}
                  </div>
                </div>
              )}

              {suggestions.length > 0 && (
                <div>
                  <div className="text-xs font-semibold mb-2" style={{ color: 'var(--text)' }}>
                    改善アクション一覧
                  </div>
                  <ImprovementTable suggestions={suggestions} />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PortalAnalysis({ state, onUpdate }: Props) {
  const [selectedPortal, setSelectedPortal] = useState(state.portalData[0]?.portalName || '');
  const [tab, setTab] = useState<'properties' | 'overview'>('properties');
  const [showCsv, setShowCsv] = useState(false);
  const [csvPortalName, setCsvPortalName] = useState('SUUMO');

  const handleCsvImport = (rows: Record<string, string | number>[]) => {
    const newProps: PropertyData[] = rows.map((r, i) => ({
      id: `csv-${Date.now()}-${i}`,
      name: String(r.name || `物件${i + 1}`),
      type: String(r.type || ''),
      price: Number(r.price) || 0,
      location: String(r.location || ''),
      listedDate: String(r.listedDate || ''),
      updatedDate: new Date().toISOString().slice(0, 10),
      views: Number(r.views) || 0,
      inquiries: Number(r.inquiries) || 0,
      favorites: Number(r.favorites) || 0,
      visits: Number(r.visits) || 0,
      contracts: Number(r.contracts) || 0,
      adCost: Number(r.adCost) || 0,
      photoCount: Number(r.photoCount) || 0,
      firstPhotoDesc: '',
      notes: '',
    }));
    const existing = state.portalData.find(p => p.portalName === csvPortalName);
    const updatedPortal: PortalData = existing
      ? { ...existing, properties: [...newProps, ...existing.properties.filter(p => !newProps.find(n => n.name === p.name))] }
      : { id: `portal-${Date.now()}`, portalName: csvPortalName, properties: newProps };
    const others = state.portalData.filter(p => p.portalName !== csvPortalName);
    onUpdate({ portalData: [updatedPortal, ...others] });
    setSelectedPortal(csvPortalName);
  };

  const portal = state.portalData.find(p => p.portalName === selectedPortal);
  const registeredPortalNames = state.portalData.map(p => p.portalName);
  const portalInfo = ALL_PORTALS.find(p => p.name === selectedPortal);

  if (!portal) {
    return (
      <div className="max-w-2xl space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>ポータルサイト分析</h1>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>ポータルサイトのデータがありません。チャネル連携からデータを登録してください。</p>
          </div>
          <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
            style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
            <FileUp size={13} /> CSVインポート
          </button>
        </div>
        {showCsv && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>インポート先のポータルサイト名</label>
              <select value={csvPortalName} onChange={e => setCsvPortalName(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none" style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)' }}>
                {ALL_PORTALS.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
              </select>
            </div>
            <CsvImportModal title="ポータル物件データをインポート" columns={PORTAL_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />
          </div>
        )}
        <div className="text-center py-8">
          <button onClick={() => setShowCsv(true)} className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 mx-auto">
            <FileUp size={14} /> CSVでデータを追加する
          </button>
        </div>
      </div>
    );
  }

  const totalViews = portal.properties.reduce((s, p) => s + p.views, 0);
  const totalInquiries = portal.properties.reduce((s, p) => s + p.inquiries, 0);
  const avgRate = totalViews > 0 ? (totalInquiries / totalViews) * 100 : 0;

  const chartData = portal.properties.map(p => ({
    name: p.name.length > 8 ? p.name.slice(0, 8) + '…' : p.name,
    PV: p.views,
    問い合わせ: p.inquiries,
    お気に入り: p.favorites,
  }));

  const sorted = [...portal.properties].sort((a, b) => {
    const ra = a.views > 0 ? a.inquiries / a.views : 0;
    const rb = b.views > 0 ? b.inquiries / b.views : 0;
    return ra - rb;
  });

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>ポータルサイト分析</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            PVと問い合わせを物件別に分析し、改善施策を提案します
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium"
            style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
            <FileUp size={13} /> CSVインポート
          </button>
          {portalInfo && (
            <a href={portalInfo.url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors hover:opacity-80"
              style={{ borderColor: 'var(--border)', color: 'var(--accent)', background: 'var(--card)' }}>
              <ExternalLink size={12} /> 管理画面を開く
            </a>
          )}
        </div>
      </div>
      {showCsv && (
        <div className="space-y-3 p-4 rounded-xl" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>インポート先のポータルサイト</label>
            <select value={csvPortalName} onChange={e => setCsvPortalName(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none" style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)' }}>
              {ALL_PORTALS.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <button onClick={() => setShowCsv(true)} className="text-sm text-blue-600 hover:underline" style={{ display: 'none' }} />
        </div>
      )}
      {showCsv && <CsvImportModal title="ポータル物件データをインポート" columns={PORTAL_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />}

      {/* Portal selector */}
      <div className="flex flex-wrap gap-2">
        {registeredPortalNames.map(name => (
          <button key={name} onClick={() => setSelectedPortal(name)}
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all border"
            style={{
              background: selectedPortal === name ? 'var(--navy)' : 'var(--card)',
              color: selectedPortal === name ? 'white' : 'var(--text)',
              borderColor: selectedPortal === name ? 'var(--navy)' : 'var(--border)',
            }}>
            {name}
          </button>
        ))}
        <div className="flex items-center text-xs px-2" style={{ color: 'var(--text-muted)' }}>
          | 未登録:
        </div>
        {ALL_PORTALS.filter(p => !registeredPortalNames.includes(p.name)).map(p => (
          <span key={p.name} className="px-2 py-1 text-xs rounded border"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--bg)' }}>
            {p.name}
          </span>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard label="掲載物件数" value={portal.properties.length} unit="件" status="neutral" />
        <MetricCard label="総PV" value={totalViews.toLocaleString()} unit="件" status={totalViews > 1000 ? 'good' : 'warn'} />
        <MetricCard label="問い合わせ数" value={totalInquiries} unit="件" status={totalInquiries > 10 ? 'good' : 'warn'} />
        <MetricCard label="平均問い合わせ率" value={avgRate.toFixed(2)} unit="%" status={avgRate >= 1 ? 'good' : avgRate >= 0.5 ? 'warn' : 'bad'} sub="目標: 0.8〜1.2%" />
      </div>
      {portal.monthlyCost !== undefined && portal.monthlyCost > 0 && (
        <div className="rounded-lg p-3 flex items-center justify-between" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>月額掲載費</div>
          <div className="font-bold" style={{ color: 'var(--text)' }}>{portal.monthlyCost.toLocaleString()}円</div>
          {totalInquiries > 0 && (
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
              問い合わせ1件あたり {Math.round(portal.monthlyCost / totalInquiries).toLocaleString()}円
            </div>
          )}
        </div>
      )}

      {/* Tab */}
      <div className="flex gap-1 rounded-lg p-1" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
        {([['properties', '物件別分析'], ['overview', 'PV推移グラフ']] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className="flex-1 py-1.5 text-sm font-medium rounded-md transition-all"
            style={{
              background: tab === id ? 'var(--card)' : 'transparent',
              color: tab === id ? 'var(--text)' : 'var(--text-muted)',
              boxShadow: tab === id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            }}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="rounded-xl border p-5" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <h2 className="font-semibold text-sm mb-3" style={{ color: 'var(--text)' }}>物件別 PV・問い合わせ・お気に入り比較</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Bar dataKey="PV" fill="#93c5fd" radius={[3,3,0,0]} />
              <Bar dataKey="問い合わせ" fill="#2563eb" radius={[3,3,0,0]} />
              <Bar dataKey="お気に入り" fill="#a5b4fc" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {tab === 'properties' && (
        <div className="space-y-4">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            問い合わせ率が低い順に並べています。各物件の「改善案を見る」で具体的な施策と競合比較を確認できます。
          </p>
          {sorted.map(prop => (
            <PropertyCard key={prop.id} prop={prop} portalName={selectedPortal} />
          ))}
        </div>
      )}
    </div>
  );
}
