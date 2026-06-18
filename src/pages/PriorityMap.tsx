import type { AppState } from '../types';
import { TrendingUp, AlertTriangle, Clock, Minus, CheckCircle } from 'lucide-react';

interface Props { state: AppState; onNavigate: (page: string) => void; }

interface ChannelItem {
  channel: string;
  page: string;
  icon: string;
  zone: 'immediate' | 'improve' | 'watch' | 'skip' | 'continue';
  impact: number;
  effort: number;
  note: string;
}

const zoneConfig = {
  immediate: {
    label: '最優先で改善',
    color: 'bg-red-500',
    border: 'border-red-400',
    bg: 'bg-red-50',
    textColor: 'text-red-700',
    icon: <AlertTriangle size={16} />,
    desc: '今すぐ手を入れないと機会損失が続きます',
  },
  improve: {
    label: '改善した方が良い',
    color: 'bg-orange-500',
    border: 'border-orange-400',
    bg: 'bg-orange-50',
    textColor: 'text-orange-700',
    icon: <TrendingUp size={16} />,
    desc: '少しの改善で問い合わせが増える可能性があります',
  },
  watch: {
    label: '様子を見る',
    color: 'bg-yellow-400',
    border: 'border-yellow-300',
    bg: 'bg-yellow-50',
    textColor: 'text-yellow-700',
    icon: <Clock size={16} />,
    desc: '現状維持しつつ数字を観察してください',
  },
  skip: {
    label: '今は優先しない',
    color: 'bg-gray-400',
    border: 'border-gray-300',
    bg: 'bg-gray-50',
    textColor: 'text-gray-600',
    icon: <Minus size={16} />,
    desc: 'リソースを他に集中させてください',
  },
  continue: {
    label: '効果が出ているので継続',
    color: 'bg-green-500',
    border: 'border-green-400',
    bg: 'bg-green-50',
    textColor: 'text-green-700',
    icon: <CheckCircle size={16} />,
    desc: '今の取り組みを継続してください',
  },
};

function buildChannels(state: AppState): ChannelItem[] {
  const items: ChannelItem[] = [];

  // Homepage
  const hp = state.homepageData[0];
  if (hp) {
    const lineRate = hp.sessions > 0 ? (hp.lineClicks / hp.sessions) * 100 : 0;
    items.push({
      channel: 'ホームページ', page: 'homepage', icon: '🌐',
      zone: lineRate < 4 ? 'immediate' : lineRate < 8 ? 'improve' : 'continue',
      impact: 90, effort: 50,
      note: `LINEクリック率${lineRate.toFixed(1)}%`,
    });
  }

  // LINE
  const line = state.lineData[0];
  if (line) {
    const consultRate = line.friendsAdded > 0 ? (line.consultMessages / line.friendsAdded) * 100 : 0;
    items.push({
      channel: '公式LINE', page: 'line', icon: '💬',
      zone: consultRate < 20 ? 'immediate' : consultRate < 30 ? 'improve' : 'continue',
      impact: 95, effort: 35,
      note: `相談率${consultRate.toFixed(0)}%`,
    });
  }

  // Instagram
  const ig = state.instagramData[0];
  if (ig) {
    const linkRate = ig.profileVisits > 0 ? (ig.linkClicks / ig.profileVisits) * 100 : 0;
    items.push({
      channel: 'Instagram', page: 'instagram', icon: '📸',
      zone: linkRate < 8 ? 'improve' : linkRate < 15 ? 'watch' : 'continue',
      impact: 65, effort: 40,
      note: `リンククリック率${linkRate.toFixed(1)}%`,
    });
  }

  // YouTube
  const yt = state.youtubeData;
  if (yt.videos.length > 0) {
    const avgRet = yt.videos.reduce((s, v) => s + v.retentionRate, 0) / yt.videos.length;
    items.push({
      channel: 'YouTube', page: 'youtube', icon: '🎬',
      zone: avgRet < 20 ? 'improve' : avgRet < 35 ? 'watch' : 'continue',
      impact: 60, effort: 70,
      note: `平均視聴維持率${avgRet.toFixed(0)}%`,
    });
  }

  // Google Business
  const gbp = state.googleBizData[0];
  if (gbp) {
    const topComp = gbp.competitors[0];
    const gap = topComp ? topComp.reviewCount - gbp.reviewCount : 0;
    items.push({
      channel: 'Google口コミ', page: 'googlebiz', icon: '⭐',
      zone: gap > 30 ? 'immediate' : gap > 10 ? 'improve' : 'continue',
      impact: 80, effort: 30,
      note: `口コミ${gbp.reviewCount}件（競合比-${gap}）`,
    });
  }

  // Portal
  const portals = state.portalData;
  if (portals.length > 0) {
    const allProps = portals.flatMap(p => p.properties);
    const avgRate = allProps.length > 0
      ? allProps.reduce((s, p) => s + (p.views > 0 ? p.inquiries / p.views * 100 : 0), 0) / allProps.length : 0;
    items.push({
      channel: 'ポータルサイト', page: 'portal', icon: '🏠',
      zone: avgRate < 0.5 ? 'immediate' : avgRate < 0.8 ? 'improve' : 'continue',
      impact: 85, effort: 45,
      note: `平均問い合わせ率${avgRate.toFixed(2)}%`,
    });
  }

  // Flyer
  if (state.flyers.length > 0) {
    const avgQr = state.flyers.reduce((s, f) => s + (f.distributeCount > 0 ? f.qrScans / f.distributeCount * 100 : 0), 0) / state.flyers.length;
    items.push({
      channel: 'チラシ・QR', page: 'flyer', icon: '📄',
      zone: avgQr >= 1.5 ? 'continue' : avgQr >= 1.0 ? 'watch' : 'improve',
      impact: 70, effort: 55,
      note: `QR読み取り率${avgQr.toFixed(2)}%`,
    });
  }

  // Phone
  items.push({
    channel: '電話・来店', page: 'report', icon: '📞',
    zone: 'continue',
    impact: 100, effort: 20,
    note: '直接問い合わせ・最も成約率が高い',
  });

  return items;
}

const zoneOrder: Array<'immediate' | 'improve' | 'watch' | 'skip' | 'continue'> = ['immediate', 'improve', 'watch', 'skip', 'continue'];

export default function PriorityMap({ state, onNavigate }: Props) {
  const channels = buildChannels(state);
  const byZone = Object.fromEntries(
    zoneOrder.map(z => [z, channels.filter(c => c.zone === z)])
  ) as Record<string, ChannelItem[]>;

  if (channels.length === 0) {
    return (
      <div className="max-w-3xl space-y-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>優先度マップ</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>各チャネルを「今すぐやるべきか・様子を見るべきか」に仕分けします</p>
        </div>
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>分析できるデータがありません</h2>
          <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>各チャネルにデータが登録されると、自動的に優先度マップを生成します。</p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>SNS管理・公式LINE管理・ホームページ分析などでデータを入力してください。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-gray-800">チャネル改善優先度マップ</h1>
        <p className="text-sm text-gray-500">各チャネルを「今すぐやるべきか・様子を見るべきか」に仕分けしました。上から順に対応してください</p>
      </div>

      {/* Visual grid */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-600 mb-4">インパクト × 着手しやすさ マップ</h2>
        <div className="relative w-full" style={{ paddingBottom: '56%' }}>
          <div className="absolute inset-0 border border-gray-200 rounded-xl overflow-hidden bg-gradient-to-br from-red-50 via-yellow-50 to-green-50">
            {/* Axis labels */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 text-xs text-gray-400 font-medium">インパクト高</div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-gray-400">インパクト低</div>
            <div className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-400" style={{ writingMode: 'vertical-rl' }}>着手しやすい</div>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-400" style={{ writingMode: 'vertical-rl' }}>着手しにくい</div>
            {/* Quadrant labels */}
            <div className="absolute top-8 left-10 text-xs font-bold text-red-600 opacity-60">★ 最優先</div>
            <div className="absolute top-8 right-10 text-xs font-bold text-orange-500 opacity-60">改善推奨</div>
            <div className="absolute bottom-8 left-10 text-xs font-bold text-green-600 opacity-60">継続</div>
            <div className="absolute bottom-8 right-10 text-xs font-bold text-gray-400 opacity-60">優先度低</div>

            {channels.map(ch => {
              const x = (100 - ch.effort) / 100;
              const y = (100 - ch.impact) / 100;
              const cfg = zoneConfig[ch.zone];
              return (
                <button
                  key={ch.channel}
                  onClick={() => onNavigate(ch.page)}
                  title={`${ch.channel}: ${ch.note}`}
                  className={`absolute w-8 h-8 rounded-full ${cfg.color} text-white text-xs flex items-center justify-center font-bold shadow hover:scale-110 transition-transform cursor-pointer`}
                  style={{ left: `${x * 85 + 7}%`, top: `${y * 75 + 10}%`, transform: 'translate(-50%, -50%)' }}
                >
                  {ch.icon}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex gap-3 mt-3 flex-wrap">
          {zoneOrder.map(z => {
            const cfg = zoneConfig[z];
            return (
              <div key={z} className="flex items-center gap-1 text-xs">
                <div className={`w-3 h-3 rounded-full ${cfg.color}`} />
                <span className={cfg.textColor}>{cfg.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Zone lists */}
      {zoneOrder.map(zone => {
        const items = byZone[zone];
        if (items.length === 0) return null;
        const cfg = zoneConfig[zone];
        return (
          <div key={zone} className={`rounded-2xl border ${cfg.border} ${cfg.bg} p-5`}>
            <div className={`flex items-center gap-2 font-bold mb-3 ${cfg.textColor}`}>
              {cfg.icon}
              <span>{cfg.label}</span>
              <span className="text-xs font-normal opacity-70">— {cfg.desc}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map(item => (
                <button
                  key={item.channel}
                  onClick={() => onNavigate(item.page)}
                  className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl">{item.icon}</span>
                    <span className="font-semibold text-sm text-gray-800">{item.channel}</span>
                  </div>
                  <p className="text-xs text-gray-500">{item.note}</p>
                  <div className="mt-2 flex gap-2">
                    <div className="flex-1">
                      <div className="text-xs text-gray-400 mb-0.5">インパクト</div>
                      <div className="h-1.5 bg-gray-100 rounded-full"><div className="h-full bg-blue-400 rounded-full" style={{ width: `${item.impact}%` }} /></div>
                    </div>
                    <div className="flex-1">
                      <div className="text-xs text-gray-400 mb-0.5">着手しやすさ</div>
                      <div className="h-1.5 bg-gray-100 rounded-full"><div className="h-full bg-green-400 rounded-full" style={{ width: `${100 - item.effort}%` }} /></div>
                    </div>
                  </div>
                  <p className="text-xs text-blue-600 mt-2">→ 分析を見る</p>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
