import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import type { AppState, YouTubeVideo } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import CsvImportModal, { type CsvColumn } from '../components/CsvImportModal';
import { FileUp } from 'lucide-react';

const YT_COLUMNS: CsvColumn[] = [
  { key: 'title', label: '動画タイトル', type: 'string', aliases: ['title', 'タイトル', '動画名'] },
  { key: 'publishDate', label: '投稿日', type: 'date', aliases: ['publishdate', '投稿日', 'date', '公開日'] },
  { key: 'genre', label: 'ジャンル', type: 'string', aliases: ['genre', 'ジャンル', 'カテゴリ'] },
  { key: 'views', label: '再生数', type: 'number', aliases: ['views', '再生数', '再生回数', 'view'] },
  { key: 'impressions', label: 'インプレッション', type: 'number', aliases: ['impressions', 'インプレッション', 'impression'] },
  { key: 'thumbnailCTR', label: 'サムネCTR(%)', type: 'number', aliases: ['thumbnailctr', 'ctr', 'サムネctr', 'クリック率'] },
  { key: 'avgViewDuration', label: '平均視聴時間(秒)', type: 'number', aliases: ['avgviewduration', '平均視聴', '視聴時間'] },
  { key: 'retentionRate', label: '視聴維持率(%)', type: 'number', aliases: ['retentionrate', '維持率', '視聴維持率'] },
  { key: 'likes', label: 'いいね数', type: 'number', aliases: ['likes', 'いいね', 'like'] },
  { key: 'comments', label: 'コメント数', type: 'number', aliases: ['comments', 'コメント', 'comment'] },
  { key: 'descriptionClicks', label: '概要欄クリック', type: 'number', aliases: ['descriptionclicks', '概要欄', '概要クリック'] },
  { key: 'lineRegistrations', label: 'LINE登録', type: 'number', aliases: ['lineregistrations', 'line登録', 'line'] },
  { key: 'hpVisits', label: 'HP訪問', type: 'number', aliases: ['hpvisits', 'hp', 'ホームページ訪問'] },
  { key: 'inquiries', label: '問い合わせ', type: 'number', aliases: ['inquiries', '問い合わせ', 'inquiry'] },
];

interface Props { state: AppState; onUpdate: (patch: Partial<AppState>) => void; }

const genreColors: Record<string, string> = {
  '相続不動産ノウハウ': 'bg-purple-100 text-purple-700',
  '空き家対策': 'bg-green-100 text-green-700',
  '売却ノウハウ': 'bg-blue-100 text-blue-700',
  'エリア紹介': 'bg-cyan-100 text-cyan-700',
  '代表紹介': 'bg-orange-100 text-orange-700',
};

function getVideoAI(v: ReturnType<typeof getVideos>[number]): { text: string; actions: string[]; checkMetrics: string[]; type: 'danger' | 'warning' | 'success' } {
  if (v.retentionRate < 25) {
    return {
      type: 'danger',
      text: `この動画は再生数${v.views.toLocaleString()}回ありますが、視聴維持率${v.retentionRate}%と低く、冒頭で離脱が多い状態です。`,
      actions: [
        '動画冒頭5秒で「最後まで見る理由」を伝える（例：3つの方法を紹介します）',
        '30秒地点にLINE相談への口頭案内を入れる',
        '概要欄の一番上に「▶ 無料相談はこちら（LINE）」を追加する',
      ],
      checkMetrics: [`視聴維持率 ${v.retentionRate}%`, `概要欄クリック ${v.descriptionClicks}件`, `再生数 ${v.views.toLocaleString()}回`],
    };
  }
  if ((v.descriptionClicks / Math.max(v.views, 1)) < 0.01) {
    return {
      type: 'warning',
      text: `この動画は視聴維持率${v.retentionRate}%と良好ですが、概要欄クリックが${v.descriptionClicks}件（${((v.descriptionClicks / v.views) * 100).toFixed(1)}%）と少ない状態です。`,
      actions: [
        '概要欄の一番上に「▶ 無料相談はこちら（LINE）」を入れる',
        '動画内で「概要欄のリンクから相談できます」と口頭で案内する',
      ],
      checkMetrics: [`概要欄クリック率 ${((v.descriptionClicks / Math.max(v.views, 1)) * 100).toFixed(1)}%`, `視聴維持率 ${v.retentionRate}%`],
    };
  }
  return {
    type: 'success',
    text: `この動画は視聴維持率${v.retentionRate}%・概要欄クリック${v.descriptionClicks}件と良好です。`,
    actions: [`ジャンル「${v.genre}」の動画を定期的に投稿して視聴者を増やす`],
    checkMetrics: [`視聴維持率 ${v.retentionRate}%`, `概要欄クリック ${v.descriptionClicks}件`],
  };
}

function getVideos(state: AppState) { return state.youtubeData.videos; }

const nextThemes = [
  '相続した実家を売る前に絶対やるべき3つのこと【保存版】',
  '空き家を放置すると税金が増える！今すぐやるべき対策',
  '不動産売却で失敗する人の共通点5選',
  '豊橋で家を売るなら最初に知っておくべきポイント',
  '査定額が高い会社にすぐ任せてはいけない理由',
  '買い替えでやってはいけないこと【体験談付き】',
];

export default function YouTubeAnalysis({ state, onUpdate }: Props) {
  const [showCsv, setShowCsv] = useState(false);
  const videos = getVideos(state);
  const [selected, setSelected] = useState(videos[0]?.id);
  const video = videos.find(v => v.id === selected);

  const handleCsvImport = (rows: Record<string, string | number>[]) => {
    const newVideos: YouTubeVideo[] = rows.map((r, i) => ({
      id: `csv-${Date.now()}-${i}`,
      title: String(r.title || `動画${i + 1}`),
      genre: String(r.genre || 'その他'),
      publishDate: String(r.publishDate || ''),
      views: Number(r.views) || 0,
      impressions: Number(r.impressions) || 0,
      thumbnailCTR: Number(r.thumbnailCTR) || 0,
      avgViewDuration: Number(r.avgViewDuration) || 0,
      retentionRate: Number(r.retentionRate) || 0,
      likes: Number(r.likes) || 0,
      comments: Number(r.comments) || 0,
      descriptionClicks: Number(r.descriptionClicks) || 0,
      lineRegistrations: Number(r.lineRegistrations) || 0,
      hpVisits: Number(r.hpVisits) || 0,
      inquiries: Number(r.inquiries) || 0,
    }));
    const existing = (state.youtubeData?.videos || []).filter(v => !newVideos.find(n => n.title === v.title));
    onUpdate({ youtubeData: { videos: [...newVideos, ...existing] } });
  };

  if (videos.length === 0) {
    return (
      <div className="max-w-3xl space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>YouTube分析</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>動画のパフォーマンスと問い合わせへの貢献度を分析します</p>
          </div>
          <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
            style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
            <FileUp size={13} /> CSVインポート
          </button>
        </div>
        {showCsv && <CsvImportModal title="YouTube動画データをインポート" columns={YT_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />}
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>YouTube動画データがありません</h2>
          <p className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>SNS管理画面からYouTubeチャンネルを追加し、週次データを入力してください。</p>
          <button onClick={() => setShowCsv(true)} className="mt-4 px-4 py-2 rounded-xl text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 mx-auto">
            <FileUp size={14} /> CSVでデータを追加する
          </button>
        </div>
      </div>
    );
  }

  const totalViews = videos.reduce((s, v) => s + v.views, 0);
  const avgRetention = videos.length > 0 ? videos.reduce((s, v) => s + v.retentionRate, 0) / videos.length : 0;
  const totalDescClicks = videos.reduce((s, v) => s + v.descriptionClicks, 0);
  const totalInquiries = videos.reduce((s, v) => s + v.inquiries, 0);

  const chartData = videos.map(v => ({
    name: v.title.slice(0, 12) + '...',
    再生数: v.views,
    視聴維持率: v.retentionRate,
    概要欄クリック: v.descriptionClicks,
  }));

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">YouTube分析</h1>
          <p className="text-sm text-gray-500">どの動画が見られているか、最後まで見てもらえているか、問い合わせにつながっているか分かります</p>
        </div>
        <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>
      {showCsv && <CsvImportModal title="YouTube動画データをインポート" columns={YT_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard label="総再生数" value={totalViews.toLocaleString()} unit="回" status="good" />
        <MetricCard label="平均視聴維持率" value={avgRetention.toFixed(0)} unit="%"
          status={avgRetention >= 35 ? 'good' : avgRetention >= 25 ? 'warn' : 'bad'}
          sub="35%以上が目標" />
        <MetricCard label="概要欄クリック計" value={totalDescClicks} unit="件"
          status={totalDescClicks > 50 ? 'good' : 'warn'} />
        <MetricCard label="YouTube起因問い合わせ" value={totalInquiries} unit="件" status="good" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">動画別パフォーマンス</h2>
        <p className="text-xs text-gray-400 mb-3">再生数が多くても概要欄クリックが少ない動画は、最後の一押しが弱い状態です</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="再生数" fill="#3b82f6" radius={[4,4,0,0]} />
            <Bar dataKey="概要欄クリック" fill="#f59e0b" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Video list */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-3 text-sm">動画一覧</h2>
        <div className="space-y-2">
          {videos.map(v => (
            <div key={v.id}
              onClick={() => setSelected(v.id)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${selected === v.id ? 'border-blue-400 bg-blue-50' : 'border-gray-100 hover:border-blue-200'}`}>
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${genreColors[v.genre] || 'bg-gray-100 text-gray-700'}`}>{v.genre}</span>
                    <span className="text-xs text-gray-400">{v.publishDate}</span>
                  </div>
                  <p className="text-sm font-medium text-gray-800">{v.title}</p>
                  <div className="grid grid-cols-4 gap-1 mt-2">
                    {[
                      { label: '再生数', v: v.views.toLocaleString() },
                      { label: '視聴維持率', v: `${v.retentionRate}%`, bad: v.retentionRate < 25 },
                      { label: '概要クリック', v: `${v.descriptionClicks}件`, bad: (v.descriptionClicks / v.views) < 0.01 },
                      { label: '問い合わせ', v: `${v.inquiries}件` },
                    ].map(m => (
                      <div key={m.label} className={`text-center rounded-lg p-1.5 ${m.bad ? 'bg-red-50' : 'bg-gray-50'}`}>
                        <div className="text-xs text-gray-400">{m.label}</div>
                        <div className={`text-xs font-bold ${m.bad ? 'text-red-600' : 'text-gray-700'}`}>{m.v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {video && (() => { const ai = getVideoAI(video); return <AIComment text={ai.text} type={ai.type} title={`「${video.title.slice(0, 20)}...」へのAI改善提案`} actions={ai.actions} checkMetrics={ai.checkMetrics} />; })()}

      {/* Next themes */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-3 text-sm">📹 次に作るべき動画テーマ（AI推薦）</h2>
        <p className="text-xs text-gray-400 mb-3">これらのテーマは相続・売却を検討中のお客様が検索するキーワードを元にしています</p>
        <div className="space-y-2">
          {nextThemes.map((theme, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <span className="text-blue-600 font-bold text-sm w-5 flex-shrink-0">{i + 1}</span>
              <span className="text-sm text-gray-700">{theme}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
