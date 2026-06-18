import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, BarChart, Bar } from 'recharts';
import type { AppState, GoogleBizData } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import CsvImportModal, { type CsvColumn } from '../components/CsvImportModal';
import { FileUp } from 'lucide-react';

const GBP_COLUMNS: CsvColumn[] = [
  { key: 'week', label: '週', type: 'date', aliases: ['week', '週', '期間', 'date'] },
  { key: 'searchViews', label: '検索表示回数', type: 'number', aliases: ['searchviews', '検索表示', '検索回数', 'search'] },
  { key: 'mapViews', label: 'マップ表示回数', type: 'number', aliases: ['mapviews', 'マップ表示', 'map'] },
  { key: 'routeSearches', label: 'ルート検索数', type: 'number', aliases: ['routesearches', 'ルート検索', 'route', '経路'] },
  { key: 'phoneClicks', label: '電話クリック数', type: 'number', aliases: ['phoneclicks', '電話クリック', 'phone', 'tel'] },
  { key: 'websiteClicks', label: 'WEBサイトクリック', type: 'number', aliases: ['websiteclicks', 'webクリック', 'website', 'hp'] },
  { key: 'photoViews', label: '写真閲覧数', type: 'number', aliases: ['photoviews', '写真閲覧', 'photo'] },
  { key: 'reviewCount', label: '口コミ件数', type: 'number', aliases: ['reviewcount', '口コミ件数', '口コミ', 'review'] },
  { key: 'reviewRating', label: '平均評価', type: 'number', aliases: ['reviewrating', '評価', 'rating', '星'] },
  { key: 'reviewReplyRate', label: '口コミ返信率(%)', type: 'number', aliases: ['reviewreplyrate', '返信率', 'reply'] },
];

interface Props { state: AppState; onUpdate: (patch: Partial<AppState>) => void; }

export default function GoogleBizAnalysis({ state, onUpdate }: Props) {
  const [showCsv, setShowCsv] = useState(false);
  const weeks = state.googleBizData.map(d => d.week);
  const [selectedWeek, setSelectedWeek] = useState(weeks[0] || '');

  const handleCsvImport = (rows: Record<string, string | number>[]) => {
    const newEntries: GoogleBizData[] = rows.map(r => ({
      week: String(r.week || ''),
      searchViews: Number(r.searchViews) || 0,
      mapViews: Number(r.mapViews) || 0,
      routeSearches: Number(r.routeSearches) || 0,
      phoneClicks: Number(r.phoneClicks) || 0,
      websiteClicks: Number(r.websiteClicks) || 0,
      photoViews: Number(r.photoViews) || 0,
      reviewCount: Number(r.reviewCount) || 0,
      reviewRating: Number(r.reviewRating) || 0,
      reviewReplyRate: Number(r.reviewReplyRate) || 0,
      competitors: [],
    }));
    const existing = state.googleBizData.filter(d => !newEntries.find(n => n.week === d.week));
    onUpdate({ googleBizData: [...newEntries, ...existing].sort((a, b) => b.week.localeCompare(a.week)) });
  };

  const latest = state.googleBizData.find(d => d.week === selectedWeek) || state.googleBizData[0];
  if (!latest) return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>Googleビジネスプロフィール分析</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Google検索・マップ表示回数・電話クリック・口コミ状況を分析します</p>
        </div>
        <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>
      {showCsv && <CsvImportModal title="Googleビジネスプロフィールデータをインポート" columns={GBP_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />}
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>Googleビジネスプロフィールのデータがありません</h2>
        <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>Googleビジネスプロフィール管理画面から週次のインサイトデータを手入力してください。</p>
        <button onClick={() => setShowCsv(true)} className="mt-4 px-4 py-2 rounded-xl text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 mx-auto">
          <FileUp size={14} /> CSVでデータを追加する
        </button>
      </div>
    </div>
  );

  const topComp = latest.competitors[0];
  const reviewGap = topComp ? topComp.reviewCount - latest.reviewCount : 0;

  const trendData = state.googleBizData.slice().reverse().map(d => ({
    week: d.week.slice(5),
    電話クリック: d.phoneClicks,
    HPクリック: d.websiteClicks,
    口コミ件数: d.reviewCount,
  }));

  const compData = [
    { name: '自社', 口コミ数: latest.reviewCount, 評価: latest.reviewRating * 20 },
    ...latest.competitors.map(c => ({ name: c.name.slice(0, 6), 口コミ数: c.reviewCount, 評価: c.reviewRating * 20 })),
  ];

  const aiData = reviewGap > 20
    ? {
        text: `Google口コミが${latest.reviewCount}件に対し${topComp?.name}は${topComp?.reviewCount}件と${reviewGap}件の差があります。口コミ数の差が問い合わせ前の「信用比較」で負ける原因になっています。`,
        actions: [
          '成約後のお客様に「口コミをいただけますか？」と一言お願いする',
          'GoogleクチコミリンクをLINEや名刺に入れて送りやすくする',
          '3か月で30件を目標に毎月3〜5件獲得する',
        ],
        checkMetrics: [`口コミ件数 ${latest.reviewCount}件`, `競合との差 ${reviewGap}件`, `口コミ評価 ${latest.reviewRating.toFixed(1)}点`],
      }
    : {
        text: `Google口コミは${latest.reviewCount}件あります。口コミ返信率（${latest.reviewReplyRate}%）を100%に近づけ、引き続き月3件以上の新規口コミ獲得を続けましょう。`,
        actions: [
          '未返信の口コミに48時間以内に返信する',
          '月3件以上の新規口コミ獲得を維持する',
        ],
        checkMetrics: [`口コミ返信率 ${latest.reviewReplyRate}%`, `電話クリック ${latest.phoneClicks}件`, `HPクリック ${latest.websiteClicks}件`],
      };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>Googleビジネスプロフィール分析</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>お客様がGoogleで会社を調べた時の数字を確認します。口コミは問い合わせ前の「信頼確認」に使われています</p>
        </div>
        <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>
      {showCsv && <CsvImportModal title="Googleビジネスプロフィールデータをインポート" columns={GBP_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />}
      {weeks.length > 1 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>週を選択:</span>
          {weeks.map(w => (
            <button key={w} onClick={() => setSelectedWeek(w)}
              className={`text-xs px-3 py-1.5 rounded-lg ${selectedWeek === w ? 'bg-blue-600 text-white' : ''}`}
              style={selectedWeek !== w ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' } : {}}>
              {w}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard label="Google検索表示数" value={latest.searchViews.toLocaleString()} unit="回"
          status={latest.searchViews > 1000 ? 'good' : 'warn'} />
        <MetricCard label="電話クリック数" value={latest.phoneClicks} unit="件"
          status={latest.phoneClicks > 20 ? 'good' : 'warn'} />
        <MetricCard label="HPクリック数" value={latest.websiteClicks} unit="件"
          status={latest.websiteClicks > 30 ? 'good' : 'warn'} />
        <MetricCard label="口コミ件数" value={latest.reviewCount} unit="件"
          status={latest.reviewCount >= 30 ? 'good' : latest.reviewCount >= 15 ? 'warn' : 'bad'}
          sub={topComp ? `競合: ${topComp.reviewCount}件` : undefined} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <MetricCard label="口コミ評価" value={latest.reviewRating.toFixed(1)} unit="点"
          status={latest.reviewRating >= 4.5 ? 'good' : latest.reviewRating >= 4.0 ? 'warn' : 'bad'}
          sub={topComp ? `競合: ${topComp.reviewRating}点` : undefined} />
        <MetricCard label="口コミ返信率" value={latest.reviewReplyRate} unit="%"
          status={latest.reviewReplyRate >= 90 ? 'good' : 'warn'}
          sub="100%が目標" />
        <MetricCard label="ルート検索数" value={latest.routeSearches} unit="件" status="neutral" />
      </div>

      {/* Trend */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">週別トレンド</h2>
        <p className="text-xs text-gray-400 mb-3">口コミが増えると電話クリック数やHPクリック数も増える傾向があります</p>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="week" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line type="monotone" dataKey="電話クリック" stroke="#ef4444" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="HPクリック" stroke="#3b82f6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="口コミ件数" stroke="#22c55e" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Competitor comparison */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">競合との口コミ比較</h2>
        <p className="text-xs text-gray-400 mb-3">口コミ数が少ないと、お客様が問い合わせ前の「信頼確認」で競合に流れてしまいます</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={compData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="口コミ数" fill="#3b82f6" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {reviewGap > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <h3 className="font-bold text-red-700 mb-2 text-sm">口コミ差: {reviewGap}件</h3>
          <p className="text-sm text-red-700">自社{latest.reviewCount}件 vs 競合{topComp?.reviewCount}件。この差が信用の差になっています。</p>
          <div className="mt-3 space-y-1 text-sm text-red-700">
            <p className="font-semibold">口コミを増やすための具体的な方法：</p>
            <p>1. 成約後に「口コミをいただけると嬉しいです」と一言お願いする</p>
            <p>2. LINEで「口コミをお願いするメッセージ」を送る</p>
            <p>3. Googleのクチコミリンクを短縮して名刺やLINEに入れる</p>
            <p className="font-semibold mt-2">目標：3か月で30件</p>
          </div>
        </div>
      )}

      <AIComment text={aiData.text} type={reviewGap > 30 ? 'danger' : reviewGap > 10 ? 'warning' : 'success'} title="AIによる改善提案" actions={aiData.actions} checkMetrics={aiData.checkMetrics} />
    </div>
  );
}
