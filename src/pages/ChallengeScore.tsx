import type { AppState } from '../types';
import AIComment from '../components/AIComment';
import { AlertTriangle, Clock, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface Props { state: AppState; onNavigate: (page: string) => void; }

interface ChannelScore {
  channel: string;
  page: string;
  challengeScore: number;
  performanceScore: number;
  priority: 'immediate' | 'improve' | 'watch' | 'skip' | 'continue';
  reason: string;
  metrics: { label: string; value: string; status: 'good' | 'warn' | 'bad' }[];
  action: string;
}

function computeScores(state: AppState): ChannelScore[] {
  const scores: ChannelScore[] = [];

  // Homepage
  const hp = state.homepageData[0];
  if (hp) {
    const lineRate = (hp.lineClicks / hp.sessions) * 100;
    const formRate = (hp.formComplete / Math.max(hp.formReach, 1)) * 100;
    const challenge = Math.round(100 - (lineRate / 10 * 50 + formRate / 30 * 30 + 20));
    scores.push({
      channel: 'ホームページ', page: 'homepage',
      challengeScore: Math.max(0, Math.min(100, challenge)),
      performanceScore: 100 - Math.max(0, Math.min(100, challenge)),
      priority: lineRate < 4 ? 'immediate' : lineRate < 8 ? 'improve' : 'watch',
      reason: lineRate < 4 ? `LINEクリック率が${lineRate.toFixed(1)}%と低く、アクセスが問い合わせに変わっていません` : `LINEクリック率${lineRate.toFixed(1)}%。もう少し改善できます`,
      metrics: [
        { label: 'LINEクリック率', value: `${lineRate.toFixed(1)}%`, status: lineRate >= 8 ? 'good' : lineRate >= 4 ? 'warn' : 'bad' },
        { label: 'フォーム完了率', value: `${formRate.toFixed(0)}%`, status: formRate >= 30 ? 'good' : formRate >= 15 ? 'warn' : 'bad' },
        { label: 'セッション数', value: `${hp.sessions}件`, status: hp.sessions >= 300 ? 'good' : 'warn' },
      ],
      action: 'HPのLINEボタン改善・代表紹介ページ下部にCTA追加',
    });
  }

  // LINE
  const line = state.lineData[0];
  if (line) {
    const consultRate = (line.consultMessages / Math.max(line.friendsAdded, 1)) * 100;
    const challenge = Math.round(100 - (consultRate / 35 * 70 + 30));
    scores.push({
      channel: '公式LINE', page: 'line',
      challengeScore: Math.max(0, Math.min(100, challenge)),
      performanceScore: 100 - Math.max(0, Math.min(100, challenge)),
      priority: consultRate < 20 ? 'immediate' : consultRate < 30 ? 'improve' : 'watch',
      reason: `LINE登録${line.friendsAdded}件に対し相談メッセージが${line.consultMessages}件（相談率${consultRate.toFixed(0)}%）`,
      metrics: [
        { label: '相談率', value: `${consultRate.toFixed(0)}%`, status: consultRate >= 30 ? 'good' : consultRate >= 20 ? 'warn' : 'bad' },
        { label: 'ブロック率', value: `${line.blockRate.toFixed(1)}%`, status: line.blockRate < 10 ? 'good' : line.blockRate < 20 ? 'warn' : 'bad' },
        { label: '友だち追加', value: `${line.friendsAdded}件`, status: 'good' },
      ],
      action: 'LINE登録直後の3択ボタン設置・リッチメニュー改善',
    });
  }

  // Instagram
  const ig = state.instagramData[0];
  if (ig) {
    const profileRate = ig.reach > 0 ? (ig.profileVisits / ig.reach) * 100 : 0;
    const linkRate = ig.profileVisits > 0 ? (ig.linkClicks / ig.profileVisits) * 100 : 0;
    const challenge = Math.round(100 - (profileRate * 4 + linkRate * 1.5));
    scores.push({
      channel: 'Instagram', page: 'instagram',
      challengeScore: Math.max(0, Math.min(100, challenge)),
      performanceScore: 100 - Math.max(0, Math.min(100, challenge)),
      priority: linkRate < 8 ? 'improve' : profileRate < 5 ? 'improve' : 'watch',
      reason: `リーチ${ig.reach.toLocaleString()}人に対しリンククリック率${linkRate.toFixed(1)}%`,
      metrics: [
        { label: 'プロフィール訪問率', value: `${profileRate.toFixed(1)}%`, status: profileRate >= 8 ? 'good' : profileRate >= 5 ? 'warn' : 'bad' },
        { label: 'リンククリック率', value: `${linkRate.toFixed(1)}%`, status: linkRate >= 15 ? 'good' : linkRate >= 8 ? 'warn' : 'bad' },
        { label: 'リーチ', value: `${ig.reach.toLocaleString()}人`, status: ig.reach >= 2000 ? 'good' : 'warn' },
      ],
      action: '投稿末尾にLINE誘導文を追加・プロフィール文の見直し',
    });
  }

  // YouTube
  const yt = state.youtubeData;
  if (yt.videos.length > 0) {
    const avgRetention = yt.videos.reduce((s, v) => s + v.retentionRate, 0) / yt.videos.length;
    const avgDescRate = yt.videos.reduce((s, v) => s + (v.descriptionClicks / Math.max(v.views, 1)) * 100, 0) / yt.videos.length;
    const challenge = Math.round(100 - (avgRetention * 1.5 + avgDescRate * 5));
    scores.push({
      channel: 'YouTube', page: 'youtube',
      challengeScore: Math.max(0, Math.min(100, challenge)),
      performanceScore: 100 - Math.max(0, Math.min(100, challenge)),
      priority: avgRetention < 25 ? 'improve' : avgDescRate < 1 ? 'improve' : 'watch',
      reason: `平均視聴維持率${avgRetention.toFixed(0)}%・概要欄クリック率${avgDescRate.toFixed(1)}%`,
      metrics: [
        { label: '平均視聴維持率', value: `${avgRetention.toFixed(0)}%`, status: avgRetention >= 35 ? 'good' : avgRetention >= 25 ? 'warn' : 'bad' },
        { label: '概要欄クリック率', value: `${avgDescRate.toFixed(1)}%`, status: avgDescRate >= 1.5 ? 'good' : avgDescRate >= 0.8 ? 'warn' : 'bad' },
        { label: '動画本数', value: `${yt.videos.length}本`, status: yt.videos.length >= 10 ? 'good' : 'warn' },
      ],
      action: '動画冒頭5秒の改善・概要欄最上部にLINEリンク追加',
    });
  }

  // Google Business
  const gbp = state.googleBizData[0];
  if (gbp) {
    const topComp = gbp.competitors[0];
    const reviewGap = topComp ? topComp.reviewCount - gbp.reviewCount : 0;
    const challenge = Math.round(100 - (Math.min(gbp.reviewCount, 50) / 50 * 50 + (gbp.phoneClicks / 50 * 30) + 20));
    scores.push({
      channel: 'Google口コミ', page: 'googlebiz',
      challengeScore: Math.max(0, Math.min(100, challenge)),
      performanceScore: 100 - Math.max(0, Math.min(100, challenge)),
      priority: reviewGap > 30 ? 'immediate' : reviewGap > 10 ? 'improve' : gbp.reviewCount < 10 ? 'improve' : 'watch',
      reason: `口コミ${gbp.reviewCount}件（競合${topComp?.reviewCount || '?'}件）・電話クリック${gbp.phoneClicks}件`,
      metrics: [
        { label: '口コミ件数', value: `${gbp.reviewCount}件`, status: gbp.reviewCount >= 30 ? 'good' : gbp.reviewCount >= 15 ? 'warn' : 'bad' },
        { label: '口コミ評価', value: `${gbp.reviewRating}点`, status: gbp.reviewRating >= 4.5 ? 'good' : gbp.reviewRating >= 4.0 ? 'warn' : 'bad' },
        { label: '電話クリック', value: `${gbp.phoneClicks}件`, status: gbp.phoneClicks >= 20 ? 'good' : 'warn' },
      ],
      action: '成約後のお客様に口コミ依頼を実施・月3件を目標に',
    });
  }

  // Portal
  const portals = state.portalData;
  if (portals.length > 0) {
    const allProps = portals.flatMap(p => p.properties);
    const avgRate = allProps.length > 0
      ? allProps.reduce((s, p) => s + (p.views > 0 ? p.inquiries / p.views * 100 : 0), 0) / allProps.length
      : 0;
    const challenge = Math.round(100 - (avgRate / 1.2 * 70 + 30));
    scores.push({
      channel: 'ポータルサイト', page: 'portal',
      challengeScore: Math.max(0, Math.min(100, challenge)),
      performanceScore: 100 - Math.max(0, Math.min(100, challenge)),
      priority: avgRate < 0.5 ? 'immediate' : avgRate < 0.8 ? 'improve' : 'continue',
      reason: `物件平均問い合わせ率${avgRate.toFixed(2)}%（目標0.8〜1.2%）`,
      metrics: [
        { label: '平均問い合わせ率', value: `${avgRate.toFixed(2)}%`, status: avgRate >= 1 ? 'good' : avgRate >= 0.5 ? 'warn' : 'bad' },
        { label: '掲載物件数', value: `${allProps.length}件`, status: 'neutral' as any },
        { label: '総PV', value: `${allProps.reduce((s,p)=>s+p.views,0).toLocaleString()}`, status: 'good' },
      ],
      action: '問い合わせ率が低い物件の写真1枚目とコメント冒頭を改善',
    });
  }

  // Flyer
  const flyers = state.flyers;
  if (flyers.length > 0) {
    const avgQrRate = flyers.reduce((s,f) => s + (f.distributeCount > 0 ? f.qrScans / f.distributeCount * 100 : 0), 0) / flyers.length;
    const challenge = Math.round(100 - (avgQrRate / 1.5 * 70 + 30));
    scores.push({
      channel: 'チラシ', page: 'flyer',
      challengeScore: Math.max(0, Math.min(100, challenge)),
      performanceScore: 100 - Math.max(0, Math.min(100, challenge)),
      priority: avgQrRate >= 1.5 ? 'continue' : avgQrRate >= 1.0 ? 'watch' : 'improve',
      reason: `平均QR読み取り率${avgQrRate.toFixed(2)}%（目標1.5%以上）`,
      metrics: [
        { label: '平均QR読み取り率', value: `${avgQrRate.toFixed(2)}%`, status: avgQrRate >= 1.5 ? 'good' : avgQrRate >= 1.0 ? 'warn' : 'bad' },
        { label: 'チラシ種類数', value: `${flyers.length}種`, status: 'neutral' as any },
      ],
      action: 'CTA文言をより具体的な内容に変更・QRサイズを拡大',
    });
  }

  return scores.sort((a, b) => b.challengeScore - a.challengeScore);
}

const priorityConfig = {
  immediate: { label: '最優先で改善', color: 'bg-red-100 text-red-700 border-red-200', bar: 'bg-red-500', icon: <AlertTriangle size={14} /> },
  improve: { label: '改善した方が良い', color: 'bg-orange-100 text-orange-700 border-orange-200', bar: 'bg-orange-500', icon: <TrendingDown size={14} /> },
  watch: { label: '様子を見る', color: 'bg-yellow-100 text-yellow-700 border-yellow-200', bar: 'bg-yellow-500', icon: <Clock size={14} /> },
  skip: { label: '今は優先しない', color: 'bg-gray-100 text-gray-600 border-gray-200', bar: 'bg-gray-400', icon: <Minus size={14} /> },
  continue: { label: '効果が出ているので継続', color: 'bg-green-100 text-green-700 border-green-200', bar: 'bg-green-500', icon: <TrendingUp size={14} /> },
};

export default function ChallengeScore({ state, onNavigate }: Props) {
  const scores = computeScores(state);
  const topIssues = scores.filter(s => s.priority === 'immediate' || s.priority === 'improve').slice(0, 3);

  if (scores.length === 0) {
    return (
      <div className="max-w-3xl space-y-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>課題スコア</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>各チャネルの数字をもとに「どこが今一番の課題か」をスコア化します</p>
        </div>
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>分析できるデータがありません</h2>
          <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>各チャネルにデータが登録されると、自動的に課題スコアを計算します。</p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>SNS管理・公式LINE管理・ホームページ分析などでデータを入力してください。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-gray-800">チャネル課題スコア分析</h1>
        <p className="text-sm text-gray-500">各チャネルの数字をもとに「どこが今一番の課題か」を0〜100点で数値化しました。スコアが高いほど改善優先度が高い状態です</p>
      </div>

      {/* Top 3 priority */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl p-5 text-white">
        <h2 className="font-bold mb-3">今週改善すべきチャネル TOP3</h2>
        {topIssues.map((s, i) => (
          <div key={s.channel} className="flex items-center gap-3 mb-2">
            <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-sm font-bold flex-shrink-0">{i + 1}</div>
            <div className="flex-1 min-w-0">
              <span className="font-semibold">{s.channel}</span>
              <span className="text-sm opacity-80 ml-2">課題スコア {s.challengeScore}点</span>
            </div>
            <button onClick={() => onNavigate(s.page)}
              className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg">
              分析を見る →
            </button>
          </div>
        ))}
        {topIssues.length === 0 && <p className="text-sm opacity-80">全チャネルが良好な状態です！</p>}
      </div>

      <AIComment
        text={topIssues.length > 0
          ? `今週一番課題が強いチャネルは「${topIssues[0]?.channel}」です（課題スコア${topIssues[0]?.challengeScore}点）。${topIssues[0]?.reason}。今週は広告費を増やすより、${topIssues[0]?.action}を優先してください。`
          : '全チャネルのパフォーマンスが安定しています。引き続き各指標の維持と、口コミ増加・紹介獲得に集中してください。'
        }
        type={topIssues[0]?.priority === 'immediate' ? 'danger' : 'warning'}
        title="AIの判断：今週最優先でやること"
      />

      {/* All channel scores */}
      <div className="space-y-3">
        {scores.map(s => {
          const p = priorityConfig[s.priority];
          return (
            <div key={s.channel} className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="font-bold text-gray-800">{s.channel}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full border flex items-center gap-1 ${p.color}`}>
                      {p.icon} {p.label}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">{s.reason}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className={`text-2xl font-bold ${s.challengeScore >= 70 ? 'text-red-600' : s.challengeScore >= 50 ? 'text-yellow-600' : 'text-green-600'}`}>
                    {s.challengeScore}
                  </div>
                  <div className="text-xs text-gray-400">課題スコア</div>
                </div>
              </div>

              {/* Score bar */}
              <div className="h-3 bg-gray-100 rounded-full mb-3">
                <div className={`h-full rounded-full ${p.bar}`} style={{ width: `${s.challengeScore}%` }} />
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                {s.metrics.slice(0, 3).map(m => (
                  <div key={m.label} className={`rounded-lg p-2 text-center ${m.status === 'good' ? 'bg-green-50' : m.status === 'bad' ? 'bg-red-50' : 'bg-yellow-50'}`}>
                    <div className="text-xs text-gray-400">{m.label}</div>
                    <div className={`text-sm font-bold ${m.status === 'good' ? 'text-green-700' : m.status === 'bad' ? 'text-red-700' : 'text-yellow-700'}`}>
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500"><span className="font-semibold">改善アクション:</span> {s.action}</p>
                <button onClick={() => onNavigate(s.page)}
                  className="text-xs bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-200 flex-shrink-0 ml-2">
                  分析を見る
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
