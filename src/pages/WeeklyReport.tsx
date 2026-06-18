import type { AppState } from '../types';
import AIComment from '../components/AIComment';
import { TrendingUp, TrendingDown, AlertTriangle, Clock, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

interface Props { state: AppState; }

export default function WeeklyReport({ state }: Props) {
  const report = state.weeklyReports[0];
  if (!report) return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>AIレポート</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>登録済みチャネルの全データを分析した週次レポートです</p>
      </div>
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>レポートがまだ生成されていません</h2>
        <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>各チャネルにデータが登録されると、AIが自動的に週次レポートを生成します。</p>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>まずSNS管理・公式LINE管理・ホームページ分析などでデータを入力してください。</p>
      </div>
    </div>
  );

  const channelInquiries = [
    state.flyerEntries.length > 0 && { channel: 'チラシ', count: state.flyerEntries.reduce((s, f) => s + (f.inquiries || 0), 0) },
    state.homepageData[0] && { channel: 'HP', count: state.homepageData[0].formComplete },
    state.lineData[0] && { channel: 'LINE', count: state.lineData[0].consultMessages },
    state.youtubeData.videos.length > 0 && { channel: 'YouTube', count: state.youtubeData.videos.reduce((s, v) => s + v.inquiries, 0) },
    state.portalData.length > 0 && { channel: 'ポータル', count: state.portalData.flatMap(p => p.properties).reduce((s, p) => s + p.inquiries, 0) },
  ].filter(Boolean) as { channel: string; count: number }[];

  const scoreColor = report.score >= 80 ? 'text-green-600' : report.score >= 60 ? 'text-yellow-600' : 'text-red-600';
  const scoreMsg = report.score >= 80 ? '非常に良い状態です' : report.score >= 60 ? 'まずまずですが改善点があります' : '早めに改善が必要です';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-gray-800">週次AIレポート</h1>
        <p className="text-sm text-gray-500">AIが今週の全チャネルを分析しました。来週やること・止まっている場所・競合との差をまとめました</p>
      </div>

      {/* Score */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
        <p className="text-sm text-gray-500 mb-1">今週の集客循環スコア</p>
        <div className={`text-7xl font-bold ${scoreColor} mb-1`}>{report.score}</div>
        <p className="text-gray-400 mb-3">/ 100点</p>
        <p className="text-sm font-semibold text-gray-600 mb-3">{scoreMsg}</p>
        <p className="text-sm text-gray-600 leading-relaxed max-w-lg mx-auto">{report.summary}</p>
      </div>

      {/* Good / Bad */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="text-green-500" />
            <h2 className="font-bold text-gray-800">今週 良かったところ</h2>
          </div>
          <ul className="space-y-2">
            {report.good.map((g, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-green-500 font-bold mt-0.5">✓</span>
                <span>{g}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown size={18} className="text-red-500" />
            <h2 className="font-bold text-gray-800">今週 改善が必要なところ</h2>
          </div>
          <ul className="space-y-2">
            {report.bad.map((b, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-red-500 font-bold mt-0.5">!</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottleneck */}
      <AIComment text={report.bottleneck} type="warning" title="今週の最大ボトルネック（お客様が止まっている場所）" />

      {/* Key numbers */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-3 text-sm">数字で見る今週の問題点</h2>
        <div className="space-y-2">
          {[
            { label: 'チラシQR読み取り数', value: state.flyers.reduce((s,f)=>s+f.qrScans,0), good: true },
            { label: 'HPアクセス数', value: state.homepageData[0]?.sessions || 0, good: true },
            { label: 'LINEクリック数', value: state.homepageData[0]?.lineClicks || 0, good: false },
            { label: 'LINE登録数', value: state.lineData[0]?.friendsAdded || 0, good: true },
            { label: '相談メッセージ数', value: state.lineData[0]?.consultMessages || 0, good: false },
            { label: '問い合わせ完了数', value: state.homepageData[0]?.formComplete || 0, good: false },
            { label: 'YouTube再生数', value: state.youtubeData.videos.reduce((s,v)=>s+v.views,0).toLocaleString(), good: true },
            { label: 'ポータルサイト問い合わせ', value: state.portalData.flatMap(p=>p.properties).reduce((s,p)=>s+p.inquiries,0), good: false },
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50">
              <span className="text-sm text-gray-600">{item.label}</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-800">{item.value}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${item.good ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {item.good ? '良い' : '改善必要'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Channel inquiry chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">媒体別 問い合わせ数</h2>
        <p className="text-xs text-gray-400 mb-3">どの媒体が実際に問い合わせにつながっているか確認できます</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={channelInquiries}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="channel" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="count" name="問い合わせ数" fill="#3b82f6" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Immediate vs Watch */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-red-600" />
            <h2 className="font-bold text-red-700 text-sm">すぐに改善してください</h2>
          </div>
          <p className="text-sm text-red-700 leading-relaxed">{report.bottleneck.slice(0, 100)}...</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-blue-600" />
            <h2 className="font-bold text-blue-700 text-sm">もう少し様子を見ましょう</h2>
          </div>
          <ul className="space-y-1">
            {report.watchItems.map((w, i) => (
              <li key={i} className="text-xs text-blue-700">{w}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Competitor gap */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-center gap-2 mb-3">
          <BarChart2 size={16} className="text-purple-600" />
          <h2 className="font-semibold text-gray-700 text-sm">競合と比べて弱いところ</h2>
        </div>
        <p className="text-sm text-gray-700 leading-relaxed">{report.competitorGap}</p>
      </div>

      {/* Come week tasks */}
      <div className="bg-blue-600 rounded-2xl p-6 text-white">
        <h2 className="font-bold text-lg mb-4">来週やること（この3つだけ実行してください）</h2>
        {state.tasks.slice(0, 3).map((task, i) => (
          <div key={task.id} className="flex items-start gap-3 mb-4">
            <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-sm font-bold flex-shrink-0">{i + 1}</div>
            <div>
              <p className="font-semibold">{task.title}</p>
              <p className="text-sm opacity-80 mt-0.5">{task.detail}</p>
              <p className="text-xs opacity-60 mt-1">確認: {task.expectedMetric}</p>
            </div>
          </div>
        ))}
      </div>

      {report.aiComment && (
        <AIComment text={report.aiComment} type="info" title="AIからの一言" />
      )}
    </div>
  );
}
