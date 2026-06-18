import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import type { AppState, InstagramData, IGReelPost } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import CsvImportModal, { type CsvColumn } from '../components/CsvImportModal';
import { FileUp, ExternalLink, TrendingUp, TrendingDown, Info } from 'lucide-react';

// ──── 週次集計CSVの列定義 ────
const IG_COLUMNS: CsvColumn[] = [
  { key: 'week', label: '週', type: 'date', aliases: ['week', '週', '期間', 'date'] },
  { key: 'reach', label: 'リーチ数', type: 'number', aliases: ['reach', 'リーチ', '到達数'] },
  { key: 'profileVisits', label: 'プロフィール訪問', type: 'number', aliases: ['profilevisit', 'プロフィール', 'profile'] },
  { key: 'linkClicks', label: 'リンククリック', type: 'number', aliases: ['linkclick', 'リンク', 'link'] },
  { key: 'followers', label: 'フォロワー数', type: 'number', aliases: ['follower', 'フォロワー', 'followers'] },
];

// ──── 投稿別CSVの列定義（Instagramエクスポート形式） ────
const IG_POST_COLUMNS: CsvColumn[] = [
  { key: 'post_id',          label: '投稿ID',       type: 'string', aliases: ['投稿id', 'postid', 'id'] },
  { key: 'caption',          label: '説明',          type: 'string', aliases: ['説明', 'caption', 'キャプション', 'description', '本文'] },
  { key: 'duration_seconds', label: '時間(秒)',      type: 'number', aliases: ['時間', 'duration', '秒', 'duration_seconds', '時間秒'] },
  { key: 'published_at',     label: '公開時間',      type: 'string', aliases: ['公開時間', '公開日', 'publishedat', '日時', 'date', '投稿日'] },
  { key: 'post_url',         label: 'リンク',        type: 'string', aliases: ['リンク', 'url', 'link', 'post_url'] },
  { key: 'post_type',        label: '投稿タイプ',    type: 'string', aliases: ['投稿タイプ', '種類', 'type', 'posttype'] },
  { key: 'views',            label: 'ビュー',        type: 'number', aliases: ['ビュー', 'views', '再生数', 'view', '視聴数'] },
  { key: 'reach',            label: 'リーチ',        type: 'number', aliases: ['リーチ', 'reach'] },
  { key: 'likes',            label: 'いいね！の数',  type: 'number', aliases: ['いいね', 'いいねの数', 'likes', 'like', 'いいね数'] },
  { key: 'shares',           label: 'シェア数',      type: 'number', aliases: ['シェア', 'shares', 'share', 'シェア数'] },
  { key: 'follows',          label: 'フォロー数',    type: 'number', aliases: ['フォロー', 'follows', 'follow', 'フォロー数', 'follower'] },
  { key: 'comments',         label: 'コメント数',    type: 'number', aliases: ['コメント数', 'コメント', 'comments', 'comment'] },
  { key: 'saves',            label: '保存数',        type: 'number', aliases: ['保存', 'saves', 'save', '保存数'] },
];

interface Props { state: AppState; onUpdate: (patch: Partial<AppState>) => void; }

// ──── 投稿からキャプション要点を抽出 ────
function captionSummary(caption: string, maxLen = 40): string {
  const first = caption.replace(/\n+/g, ' ').trim();
  return first.length > maxLen ? first.slice(0, maxLen) + '…' : first;
}

// ──── エンゲージメント計算 ────
function engagementOf(p: IGReelPost) {
  return p.likes + p.shares + p.comments + p.saves;
}
function engRateOf(p: IGReelPost) {
  return p.reach > 0 ? (engagementOf(p) / p.reach) * 100 : 0;
}
function saveRateOf(p: IGReelPost) {
  return p.reach > 0 ? (p.saves / p.reach) * 100 : 0;
}
function followRateOf(p: IGReelPost) {
  return p.reach > 0 ? (p.follows / p.reach) * 100 : 0;
}

// ──── 投稿群からAI分析テキストを生成 ────
function buildPostAI(posts: IGReelPost[]) {
  const sorted = [...posts].sort((a, b) => b.reach - a.reach);
  const top = sorted.slice(0, 3);
  const bottom = sorted.slice(-2);
  const totalReach = posts.reduce((s, p) => s + p.reach, 0);
  const avgEng = posts.reduce((s, p) => s + engRateOf(p), 0) / posts.length;

  const topCaption = top[0] ? captionSummary(top[0].caption) : '';
  const isGood = avgEng >= 5;

  return {
    type: (isGood ? 'success' : avgEng >= 2 ? 'warning' : 'danger') as 'success' | 'warning' | 'danger',
    text: isGood
      ? `平均エンゲージメント率${avgEng.toFixed(1)}%と良好です。特に「${topCaption}」が強い投稿です。このパターンを継続してください。`
      : `平均エンゲージメント率${avgEng.toFixed(1)}%（目標：5%以上）。「${topCaption}」がトップですが、全体的に反応を引き出す工夫が必要です。`,
    actions: isGood ? [
      `「${topCaption}」と同じテーマ・構成の投稿を週2本以上継続する`,
      '保存数が多い投稿のキャプション構成を他の投稿にも応用する',
      'フォロー数が増えた投稿の冒頭フック（最初の1行）を分析して真似る',
    ] : [
      '投稿の冒頭1行を「○○を知らないと損する」「実家相続で多い失敗」のような問いかけに変える',
      'キャプション末尾に「保存しておくと後で役立ちます」と一言追加する',
      '毎投稿の末尾に「相談はプロフのLINEから」を入れる',
    ],
    checkMetrics: [
      `総リーチ ${totalReach.toLocaleString()}人`,
      `平均EG率 ${avgEng.toFixed(1)}%`,
      `保存率トップ: ${(Math.max(...posts.map(saveRateOf))).toFixed(1)}%`,
    ],
    nextPosts: [
      '実家を放置すると固定資産税が上がる人の共通点',
      '兄弟で実家を相続すると揉めやすい理由3つ',
      '親が認知症になる前に確認すべき不動産のこと',
      '相続した土地に他人名義の家が建っていたら危険です',
      '売れない実家になる前にやるべき3つの確認',
    ],
    top,
    bottom,
  };
}

export default function InstagramAnalysis({ state, onUpdate }: Props) {
  const [tab, setTab] = useState<'posts' | 'weekly'>('posts');
  const [showCsv, setShowCsv] = useState(false);
  const [csvMode, setCsvMode] = useState<'posts' | 'weekly'>('posts');

  // 週次データ
  const weeks = state.instagramData.map(d => d.week);
  const [selectedWeek, setSelectedWeek] = useState(weeks[0] || '');
  const latest: InstagramData | undefined = state.instagramData.find(d => d.week === selectedWeek) || state.instagramData[0];

  // 投稿別データ
  const posts: IGReelPost[] = state.instagramPosts || [];
  const hasPosts = posts.length > 0;
  const hasWeekly = !!latest;

  // 投稿別CSVのインポート
  const handlePostCsvImport = (rows: Record<string, string | number>[]) => {
    const newPosts: IGReelPost[] = rows.map((r, i) => ({
      id: String(r.post_id || `post-${i}`),
      caption: String(r.caption || ''),
      duration_seconds: Number(r.duration_seconds) || 0,
      published_at: String(r.published_at || ''),
      post_url: String(r.post_url || ''),
      post_type: String(r.post_type || 'IGリール動画'),
      views: Number(r.views) || 0,
      reach: Number(r.reach) || 0,
      likes: Number(r.likes) || 0,
      shares: Number(r.shares) || 0,
      follows: Number(r.follows) || 0,
      comments: Number(r.comments) || 0,
      saves: Number(r.saves) || 0,
    })).filter(p => p.reach > 0 || p.views > 0);
    const existing = (state.instagramPosts || []).filter(p => !newPosts.find(n => n.id === p.id));
    onUpdate({ instagramPosts: [...newPosts, ...existing].sort((a, b) => b.published_at.localeCompare(a.published_at)) });
    setTab('posts');
  };

  // 週次CSVのインポート
  const handleWeeklyCsvImport = (rows: Record<string, string | number>[]) => {
    const newEntries: InstagramData[] = rows.map(r => ({
      week: String(r.week || ''),
      reach: Number(r.reach) || 0,
      profileVisits: Number(r.profileVisits) || 0,
      linkClicks: Number(r.linkClicks) || 0,
      followers: Number(r.followers) || 0,
      posts: [],
    }));
    const existing = state.instagramData.filter(d => !newEntries.find(n => n.week === d.week));
    onUpdate({ instagramData: [...newEntries, ...existing].sort((a, b) => b.week.localeCompare(a.week)) });
    setTab('weekly');
  };

  const openImport = (mode: 'posts' | 'weekly') => {
    setCsvMode(mode);
    setShowCsv(true);
  };

  // ──── データなし画面 ────
  if (!hasPosts && !hasWeekly) {
    return (
      <div className="max-w-3xl space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>Instagram詳細分析</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>投稿別パフォーマンスとLINEへの誘導状況を分析します</p>
          </div>
        </div>
        {showCsv && (
          <CsvImportModal
            title={csvMode === 'posts' ? 'Instagram投稿データをインポート' : 'Instagram週次データをインポート'}
            description={csvMode === 'posts'
              ? 'InstagramのコンテンツマネージャーからエクスポートしたCSVを選択してください'
              : 'Instagramインサイトの週次サマリーCSVを選択してください'}
            columns={csvMode === 'posts' ? IG_POST_COLUMNS : IG_COLUMNS}
            onImport={csvMode === 'posts' ? handlePostCsvImport : handleWeeklyCsvImport}
            onClose={() => setShowCsv(false)}
          />
        )}
        <div className="rounded-xl p-5 space-y-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <h2 className="font-bold text-sm" style={{ color: 'var(--text)' }}>CSVをインポートして分析を始める</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button onClick={() => openImport('posts')}
              className="flex flex-col gap-2 p-4 rounded-xl text-left transition-all hover:bg-blue-50"
              style={{ border: '2px solid var(--accent)', background: 'var(--info-bg)' }}>
              <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>投稿別CSV（推奨）</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Instagramの「コンテンツマネージャー」からエクスポートしたCSV。投稿ごとのビュー・リーチ・保存数を分析できます。
              </span>
            </button>
            <button onClick={() => openImport('weekly')}
              className="flex flex-col gap-2 p-4 rounded-xl text-left transition-all hover:bg-gray-50"
              style={{ border: '1px solid var(--border)', background: 'var(--card)' }}>
              <span className="text-sm font-bold" style={{ color: 'var(--text)' }}>週次集計CSV</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                週ごとのリーチ数・プロフィール訪問数・リンククリック数のまとめCSV。
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ──── タブ切り替えヘッダー ────
  return (
    <div className="space-y-6 max-w-4xl">
      {/* ヘッダー */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>Instagram詳細分析</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>投稿別パフォーマンスとLINEへの誘導状況を分析します</p>
        </div>
        <button onClick={() => openImport(tab)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>

      {showCsv && (
        <CsvImportModal
          title={csvMode === 'posts' ? 'Instagram投稿データをインポート' : 'Instagram週次データをインポート'}
          description={csvMode === 'posts'
            ? 'InstagramコンテンツマネージャーからエクスポートしたCSVを選択してください'
            : 'Instagramインサイトの週次サマリーCSVを選択してください'}
          columns={csvMode === 'posts' ? IG_POST_COLUMNS : IG_COLUMNS}
          onImport={csvMode === 'posts' ? handlePostCsvImport : handleWeeklyCsvImport}
          onClose={() => setShowCsv(false)}
        />
      )}

      {/* タブ */}
      {hasPosts && hasWeekly && (
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
          {[
            { id: 'posts', label: '投稿別分析' },
            { id: 'weekly', label: '週次分析' },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as 'posts' | 'weekly')}
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
              style={tab === t.id
                ? { background: 'var(--card)', color: 'var(--accent)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                : { color: 'var(--text-muted)' }}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* ──── 投稿別分析タブ ──── */}
      {(tab === 'posts' || !hasWeekly) && hasPosts && <PostAnalysis posts={posts} onImport={() => openImport('posts')} />}

      {/* ──── 週次分析タブ ──── */}
      {(tab === 'weekly' || !hasPosts) && hasWeekly && (
        <WeeklyAnalysis
          latest={latest}
          weeks={weeks}
          selectedWeek={selectedWeek}
          onSelectWeek={setSelectedWeek}
          onImportWeekly={() => openImport('weekly')}
          onImportPosts={() => openImport('posts')}
          hasPosts={hasPosts}
        />
      )}
    </div>
  );
}

// ──── 投稿別分析コンポーネント ────
function PostAnalysis({ posts, onImport }: { posts: IGReelPost[]; onImport: () => void }) {
  const [showAll, setShowAll] = useState(false);
  const sorted = [...posts].sort((a, b) => b.reach - a.reach);
  const ai = buildPostAI(posts);

  const totalViews  = posts.reduce((s, p) => s + p.views, 0);
  const totalReach  = posts.reduce((s, p) => s + p.reach, 0);
  const totalLikes  = posts.reduce((s, p) => s + p.likes, 0);
  const totalSaves  = posts.reduce((s, p) => s + p.saves, 0);
  const totalFollows= posts.reduce((s, p) => s + p.follows, 0);
  const avgEng      = posts.reduce((s, p) => s + engRateOf(p), 0) / posts.length;

  const chartData = sorted.slice(0, 8).map(p => ({
    name: captionSummary(p.caption, 10),
    リーチ: p.reach,
    保存: p.saves,
    フォロー: p.follows,
  }));

  const displayed = showAll ? sorted : sorted.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* このCSVで分かること / 分からないこと */}
      <div className="rounded-xl p-4 space-y-3" style={{ background: 'var(--info-bg)', border: '1px solid var(--info-border)' }}>
        <div className="flex items-center gap-2">
          <Info size={14} style={{ color: 'var(--info)' }} />
          <span className="text-xs font-bold" style={{ color: 'var(--info)' }}>このCSVで分かること・分からないこと</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--good)' }}>✓ このCSVで分かること</p>
            <ul className="text-xs space-y-0.5" style={{ color: 'var(--text-sub)' }}>
              {['投稿ごとのビュー・リーチ・保存数', '保存率・フォロー率・EG率', '伸びた投稿 / 伸びなかった投稿', '動画の尺とパフォーマンスの関係', '次に作るべきテーマの方向性'].map(s => (
                <li key={s}>・{s}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--warn)' }}>△ 追加データが必要なもの</p>
            <ul className="text-xs space-y-0.5" style={{ color: 'var(--text-muted)' }}>
              {['プロフィールアクセス数', 'リンククリック数', 'LINE登録数・問い合わせ数'].map(s => (
                <li key={s}>・{s}</li>
              ))}
            </ul>
            <button onClick={onImport}
              className="mt-2 text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--info)' }}>
              + 別のCSVを追加する
            </button>
          </div>
        </div>
      </div>

      {/* サマリー指標 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <MetricCard label="総リーチ数" value={totalReach.toLocaleString()} unit="人" status={totalReach > 5000 ? 'good' : 'warn'} />
        <MetricCard label="総ビュー数" value={totalViews.toLocaleString()} unit="回" status="neutral" />
        <MetricCard label="平均EG率" value={avgEng.toFixed(1)} unit="%"
          status={avgEng >= 5 ? 'good' : avgEng >= 2 ? 'warn' : 'bad'}
          sub="いいね+保存+シェア+コメント÷リーチ" />
        <MetricCard label="総いいね数" value={totalLikes.toLocaleString()} unit="件" status="neutral" />
        <MetricCard label="総保存数" value={totalSaves.toLocaleString()} unit="件"
          status={totalSaves > 50 ? 'good' : 'warn'} />
        <MetricCard label="総フォロー数" value={totalFollows.toLocaleString()} unit="人"
          status={totalFollows > 30 ? 'good' : 'warn'} />
      </div>

      {/* 上位投稿チャート */}
      <div className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="font-semibold text-sm mb-1" style={{ color: 'var(--text)' }}>投稿別パフォーマンス（リーチ上位8件）</h2>
        <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>保存数が多い投稿は「後で使いたい情報」として評価されています。このジャンルを増やしてください</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} />
            <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10 }} />
            <Tooltip />
            <Bar dataKey="リーチ" fill="#3b82f6" radius={[0,4,4,0]} />
            <Bar dataKey="保存" fill="#22c55e" radius={[0,4,4,0]} />
            <Bar dataKey="フォロー" fill="#f59e0b" radius={[0,4,4,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 上位・下位投稿 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl p-4" style={{ background: 'var(--good-bg)', border: '1px solid var(--good-border)' }}>
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingUp size={14} style={{ color: 'var(--good)' }} />
            <span className="text-xs font-bold" style={{ color: 'var(--good)' }}>伸びた投稿 TOP3</span>
          </div>
          <div className="space-y-2">
            {ai.top.map((p, i) => (
              <div key={p.id} className="text-xs space-y-1">
                <div className="flex items-start gap-1.5">
                  <span className="w-4 h-4 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0 mt-0.5"
                    style={{ background: 'var(--good)', fontSize: 9 }}>{i+1}</span>
                  <p className="font-medium leading-snug" style={{ color: 'var(--text)' }}>{captionSummary(p.caption, 50)}</p>
                </div>
                <div className="flex gap-2 ml-5.5" style={{ color: 'var(--text-muted)' }}>
                  <span>リーチ {p.reach.toLocaleString()}</span>
                  <span>保存 {p.saves}</span>
                  <span>フォロー {p.follows}</span>
                  <span>EG {engRateOf(p).toFixed(1)}%</span>
                </div>
                {p.post_url && (
                  <a href={p.post_url} target="_blank" rel="noreferrer"
                    className="ml-5.5 flex items-center gap-1 text-blue-600 hover:underline" style={{ fontSize: 10 }}>
                    <ExternalLink size={10} /> 投稿を見る
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl p-4" style={{ background: 'var(--warn-bg)', border: '1px solid var(--warn-border)' }}>
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingDown size={14} style={{ color: 'var(--warn)' }} />
            <span className="text-xs font-bold" style={{ color: 'var(--warn)' }}>伸びなかった投稿</span>
          </div>
          <div className="space-y-2">
            {ai.bottom.map((p, i) => (
              <div key={p.id} className="text-xs space-y-1">
                <p className="font-medium leading-snug" style={{ color: 'var(--text)' }}>{captionSummary(p.caption, 50)}</p>
                <div className="flex gap-2" style={{ color: 'var(--text-muted)' }}>
                  <span>リーチ {p.reach.toLocaleString()}</span>
                  <span>EG {engRateOf(p).toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs mt-3" style={{ color: 'var(--warn)' }}>
            伸びなかった投稿の冒頭フックを「〇〇を知らないと損する」系に変更してみてください
          </p>
        </div>
      </div>

      {/* 投稿一覧 */}
      <div className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="font-semibold text-sm mb-3" style={{ color: 'var(--text)' }}>全投稿一覧（リーチ順）</h2>
        <div className="space-y-2">
          {displayed.map(p => {
            const eng = engRateOf(p);
            const isStrong = eng >= 5;
            return (
              <div key={p.id} className="rounded-xl p-3" style={{
                border: `1px solid ${isStrong ? 'var(--good-border)' : 'var(--border)'}`,
                background: isStrong ? 'var(--good-bg)' : 'var(--bg)',
              }}>
                <div className="flex items-start gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(139,92,246,0.1)', color: '#7c3aed' }}>
                        {p.post_type || 'リール'}
                      </span>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{p.published_at.slice(0, 10)}</span>
                      {p.duration_seconds > 0 && (
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{p.duration_seconds}秒</span>
                      )}
                      {isStrong && <span className="text-xs font-bold" style={{ color: 'var(--good)' }}>⭐ 強い投稿</span>}
                    </div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{captionSummary(p.caption, 60)}</p>
                  </div>
                  {p.post_url && (
                    <a href={p.post_url} target="_blank" rel="noreferrer"
                      className="flex-shrink-0 p-1.5 rounded-lg hover:bg-gray-100"
                      style={{ color: 'var(--text-muted)' }}>
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 text-center">
                  {[
                    { label: 'リーチ', v: p.reach.toLocaleString() },
                    { label: 'ビュー', v: p.views.toLocaleString() },
                    { label: 'いいね', v: p.likes },
                    { label: '保存', v: p.saves, highlight: saveRateOf(p) >= 3 },
                    { label: 'フォロー', v: p.follows, highlight: p.follows >= 5 },
                    { label: 'EG率', v: `${eng.toFixed(1)}%`, highlight: isStrong },
                    { label: '保存率', v: `${saveRateOf(p).toFixed(1)}%` },
                  ].map(m => (
                    <div key={m.label} className="rounded-lg p-1.5"
                      style={{ background: m.highlight ? 'rgba(21,128,61,0.1)' : 'rgba(0,0,0,0.04)' }}>
                      <div className="text-xs" style={{ color: 'var(--text-muted)', fontSize: 9 }}>{m.label}</div>
                      <div className="text-xs font-bold" style={{ color: m.highlight ? 'var(--good)' : 'var(--text)', fontSize: 11 }}>{m.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {sorted.length > 5 && (
          <button onClick={() => setShowAll(s => !s)}
            className="w-full mt-3 py-2 text-sm rounded-xl"
            style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            {showAll ? '折りたたむ' : `残り${sorted.length - 5}件を見る`}
          </button>
        )}
      </div>

      {/* AIコメント */}
      <AIComment text={ai.text} type={ai.type} title="AIによる投稿分析" actions={ai.actions} checkMetrics={ai.checkMetrics} />

      {/* 次に作るべき投稿テーマ */}
      <div className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="font-semibold text-sm mb-1" style={{ color: 'var(--text)' }}>次に作るべき投稿テーマ（AI推薦）</h2>
        <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>強い投稿の傾向を分析した結果、以下のテーマが反応を取りやすいと判断しました</p>
        <div className="space-y-2">
          {ai.nextPosts.map((theme, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'var(--bg)' }}>
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                style={{ background: 'var(--accent)' }}>{i+1}</span>
              <span className="text-sm" style={{ color: 'var(--text)' }}>{theme}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ──── 週次分析コンポーネント ────
function WeeklyAnalysis({
  latest, weeks, selectedWeek, onSelectWeek, onImportWeekly, onImportPosts, hasPosts
}: {
  latest: InstagramData;
  weeks: string[];
  selectedWeek: string;
  onSelectWeek: (w: string) => void;
  onImportWeekly: () => void;
  onImportPosts: () => void;
  hasPosts: boolean;
}) {
  const profileRate = latest.reach > 0 ? (latest.profileVisits / latest.reach) * 100 : 0;
  const linkRate = latest.profileVisits > 0 ? (latest.linkClicks / latest.profileVisits) * 100 : 0;

  const aiData = linkRate < 15
    ? {
        text: `Instagramの投稿は${latest.reach.toLocaleString()}人に届いていますが、リンククリック率が${linkRate.toFixed(1)}%と低い状態です（目標：15%以上）。投稿末尾の行動誘導が弱い可能性があります。`,
        actions: [
          '投稿末尾に毎回「無料相談はプロフィールのLINEから」と入れる',
          'プロフィール文に「▼相談はこちら」とLINEリンクを目立たせる',
          '2週間後にリンククリック率が改善したか確認する',
        ],
        checkMetrics: [`リンククリック率 ${linkRate.toFixed(1)}%`, `プロフアクセス率 ${profileRate.toFixed(1)}%`, 'フォロワー数'],
      }
    : {
        text: `Instagramのリンククリック率は${linkRate.toFixed(1)}%と良好です。保存率が高い投稿のジャンルを分析して、同じパターンの投稿を増やしましょう。`,
        actions: [
          '保存数が多い投稿のジャンル・テーマを分析する',
          '成功パターンの投稿を週2本以上継続投稿する',
        ],
        checkMetrics: ['保存率', 'リーチ数', 'フォロワー増加数'],
      };

  return (
    <div className="space-y-6">
      {!hasPosts && (
        <div className="rounded-xl p-3 flex items-center justify-between gap-3"
          style={{ background: 'var(--info-bg)', border: '1px solid var(--info-border)' }}>
          <p className="text-xs" style={{ color: 'var(--info)' }}>
            投稿別CSV（ビュー・保存・フォロー数）をインポートすると、どの投稿が伸びているか詳しく分析できます
          </p>
          <button onClick={onImportPosts}
            className="flex-shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium"
            style={{ background: 'var(--card)', border: '1px solid var(--info-border)', color: 'var(--info)' }}>
            投稿CSVを追加
          </button>
        </div>
      )}

      {weeks.length > 1 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>週を選択:</span>
          {weeks.map(w => (
            <button key={w} onClick={() => onSelectWeek(w)}
              className="text-xs px-3 py-1.5 rounded-lg transition-all"
              style={selectedWeek === w
                ? { background: 'var(--accent)', color: 'white' }
                : { background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              {w}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard label="リーチ数（見た人）" value={latest.reach.toLocaleString()} unit="人"
          status={latest.reach > 2000 ? 'good' : 'warn'} />
        <MetricCard label="プロフィール訪問率" value={profileRate.toFixed(1)} unit="%"
          status={profileRate >= 8 ? 'good' : profileRate >= 5 ? 'warn' : 'bad'}
          sub={`${latest.profileVisits}件がプロフを見た`} />
        <MetricCard label="リンククリック率" value={linkRate.toFixed(1)} unit="%"
          status={linkRate >= 15 ? 'good' : linkRate >= 10 ? 'warn' : 'bad'}
          sub={`${latest.linkClicks}件がリンクを押した`} />
        <MetricCard label="フォロワー数" value={latest.followers.toLocaleString()} unit="人" status="neutral" />
      </div>

      <AIComment text={aiData.text} type={linkRate < 10 ? 'danger' : 'warning'} title="AIによる改善提案"
        actions={aiData.actions} checkMetrics={aiData.checkMetrics} />
    </div>
  );
}
