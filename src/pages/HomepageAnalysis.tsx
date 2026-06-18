import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LineChart, Line } from 'recharts';
import type { AppState, HomepageData } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import CsvImportModal, { type CsvColumn } from '../components/CsvImportModal';
import { FileUp } from 'lucide-react';

const HP_COLUMNS: CsvColumn[] = [
  { key: 'week', label: '週', type: 'date', aliases: ['week', '週', '期間', 'date', '日付'] },
  { key: 'sessions', label: 'セッション数', type: 'number', aliases: ['sessions', 'セッション', '訪問数', 'visits'] },
  { key: 'users', label: 'ユーザー数', type: 'number', aliases: ['users', 'ユーザー', '利用者'] },
  { key: 'lineClicks', label: 'LINEクリック数', type: 'number', aliases: ['lineclick', 'lineclicks', 'lineクリック', 'line_click'] },
  { key: 'phoneClicks', label: '電話クリック数', type: 'number', aliases: ['phoneclick', 'phoneclicks', '電話クリック', 'phone_click', 'tel'] },
  { key: 'formReach', label: 'フォーム到達数', type: 'number', aliases: ['formreach', 'フォーム到達', 'form_reach'] },
  { key: 'formComplete', label: 'フォーム完了数', type: 'number', aliases: ['formcomplete', 'フォーム完了', 'form_complete', '問い合わせ'] },
];

interface Props { state: AppState; onUpdate: (patch: Partial<AppState>) => void; }

export default function HomepageAnalysis({ state, onUpdate }: Props) {
  const [showCsv, setShowCsv] = useState(false);
  const weeks = state.homepageData.map(d => d.week);
  const [selectedWeek, setSelectedWeek] = useState<string>(weeks[0] || '');

  const handleCsvImport = (rows: Record<string, string | number>[]) => {
    const newEntries: HomepageData[] = rows.map(r => ({
      week: String(r.week || ''),
      sessions: Number(r.sessions) || 0,
      users: Number(r.users) || 0,
      lineClicks: Number(r.lineClicks) || 0,
      phoneClicks: Number(r.phoneClicks) || 0,
      formReach: Number(r.formReach) || 0,
      formComplete: Number(r.formComplete) || 0,
      pages: [],
    }));
    const existing = state.homepageData.filter(d => !newEntries.find(n => n.week === d.week));
    onUpdate({ homepageData: [...newEntries, ...existing].sort((a, b) => b.week.localeCompare(a.week)) });
  };
  const latest = state.homepageData.find(d => d.week === selectedWeek) || state.homepageData[0];
  const latestIdx = state.homepageData.indexOf(latest);
  const prev = state.homepageData[latestIdx + 1];
  if (!latest) return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>ホームページ分析</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>アクセス数・LINEクリック率・問い合わせ完了率などを分析します</p>
        </div>
        <button onClick={() => setShowCsv(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>
      {showCsv && (
        <CsvImportModal title="ホームページデータをCSVインポート"
          description="GoogleアナリティクスなどからエクスポートしたCSVを貼り付けてください"
          columns={HP_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)}
          exampleCsv="週,セッション数,ユーザー数,LINEクリック数,電話クリック数,フォーム到達数,フォーム完了数&#10;2026-06-01,350,280,28,12,45,15" />
      )}
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>ホームページのデータがありません</h2>
        <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>GoogleアナリティクスやSearch Consoleのデータを連携、または手入力で週次データを登録してください。</p>
        <button onClick={() => setShowCsv(true)} className="mt-4 px-4 py-2 rounded-xl text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 mx-auto">
          <FileUp size={14} /> CSVでデータを追加する
        </button>
      </div>
    </div>
  );

  const lineRate = ((latest.lineClicks / latest.sessions) * 100);
  const formRate = ((latest.formComplete / latest.formReach) * 100);
  const phoneRate = ((latest.phoneClicks / latest.sessions) * 100);

  const pageData = [...latest.pages].sort((a, b) => b.exitRate - a.exitRate);

  const trendData = state.homepageData.slice().reverse().map(d => ({
    week: d.week.slice(5),
    セッション数: d.sessions,
    LINEクリック: d.lineClicks,
    問い合わせ完了: d.formComplete,
  }));

  const aiData = lineRate < 5
    ? {
        text: `ホームページのアクセスは${latest.sessions}件ありますが、LINEクリック率が${lineRate.toFixed(1)}%と低い状態です（目標：8%以上）。信頼が高まるページで行動を促すボタンが足りていません。`,
        actions: [
          '代表紹介ページ下部に「LINEで無料相談する」ボタンを追加する',
          'トップページ上部にLINE相談バナーを設置する',
          '2週間後にLINEクリック率が改善したか確認する',
        ],
        checkMetrics: ['LINEクリック率', `フォーム完了率 ${formRate.toFixed(0)}%`, '離脱率トップページ'],
      }
    : {
        text: `ホームページのLINEクリック率は${lineRate.toFixed(1)}%と良好です。次はフォーム完了率（${formRate.toFixed(0)}%）と離脱率の改善に進みましょう。`,
        actions: [
          'フォームを3項目以内に短縮して完了率30%以上を目指す',
          '離脱率が高いページにCTAボタンを追加する',
        ],
        checkMetrics: ['フォーム完了率', '離脱率', 'CTAクリック数'],
      };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>ホームページ分析</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>どのページで離脱しているか、どのボタンが押されているか分かります</p>
        </div>
        <button onClick={() => setShowCsv(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>
      {showCsv && (
        <CsvImportModal
          title="ホームページデータをCSVインポート"
          description="GoogleアナリティクスなどからエクスポートしたCSVを貼り付けてください"
          columns={HP_COLUMNS}
          onImport={handleCsvImport}
          onClose={() => setShowCsv(false)}
          exampleCsv="週,セッション数,ユーザー数,LINEクリック数,電話クリック数,フォーム到達数,フォーム完了数&#10;2026-06-01,350,280,28,12,45,15"
        />
      )}
      {/* Week selector */}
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
        <MetricCard label="訪問者数（セッション）" value={latest.sessions} unit="件"
          status={latest.sessions > 300 ? 'good' : 'warn'}
          trend={prev ? Math.round(((latest.sessions - prev.sessions) / prev.sessions) * 100) : undefined} />
        <MetricCard label="LINEクリック率" value={lineRate.toFixed(1)} unit="%"
          status={lineRate >= 8 ? 'good' : lineRate >= 5 ? 'warn' : 'bad'}
          sub={`LINEクリック: ${latest.lineClicks}件`} />
        <MetricCard label="電話クリック率" value={phoneRate.toFixed(1)} unit="%"
          status={phoneRate >= 3 ? 'good' : 'warn'}
          sub={`電話タップ: ${latest.phoneClicks}件`} />
        <MetricCard label="フォーム完了率" value={formRate.toFixed(0)} unit="%"
          status={formRate >= 30 ? 'good' : formRate >= 20 ? 'warn' : 'bad'}
          sub={`到達${latest.formReach}→完了${latest.formComplete}件`} />
      </div>

      {/* Trend */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">週別トレンド</h2>
        <p className="text-xs text-gray-400 mb-3">アクセスは増えているのに問い合わせが増えていない場合、導線の改善が必要です</p>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="week" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line type="monotone" dataKey="セッション数" stroke="#3b82f6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="LINEクリック" stroke="#22c55e" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="問い合わせ完了" stroke="#f59e0b" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Exit rate ranking */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">離脱率ランキング（高い順）</h2>
        <p className="text-xs text-gray-400 mb-3">離脱率が高いページは「見たけど次に何をすればいいか分からない」ページです。CTAボタンを追加してください</p>
        <div className="space-y-2">
          {pageData.map((page, i) => (
            <div key={page.name} className="flex items-center gap-3">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${
                i === 0 ? 'bg-red-500' : i === 1 ? 'bg-orange-500' : i === 2 ? 'bg-yellow-500' : 'bg-gray-300'
              }`}>{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-700">{page.name}</span>
                  <span className={`font-bold ${page.exitRate >= 70 ? 'text-red-600' : page.exitRate >= 50 ? 'text-yellow-600' : 'text-green-600'}`}>
                    {page.exitRate}%
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full mt-1">
                  <div className={`h-full rounded-full ${page.exitRate >= 70 ? 'bg-red-400' : page.exitRate >= 50 ? 'bg-yellow-400' : 'bg-green-400'}`}
                    style={{ width: `${page.exitRate}%` }} />
                </div>
                <div className="text-xs text-gray-400 mt-0.5">閲覧{page.views}件 ・ 滞在{page.avgTime}秒 ・ CTAクリック{page.ctaClicks}件</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA clicks */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">ページ別 CTAクリック数（ボタンが押された回数）</h2>
        <p className="text-xs text-gray-400 mb-3">アクセスが多いのにクリックが少ないページは、ボタンが目立っていない可能性があります</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={latest.pages} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} />
            <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="ctaClicks" name="CTAクリック" fill="#3b82f6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <AIComment text={aiData.text} type={lineRate < 5 ? 'danger' : 'warning'} title="AIによる改善提案" actions={aiData.actions} checkMetrics={aiData.checkMetrics} />

      {lineRate < 5 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <h3 className="font-bold text-red-700 mb-2 text-sm">🔴 すぐに改善してください</h3>
          <ol className="text-sm text-red-700 space-y-1 list-decimal list-inside">
            <li>トップページ上部にLINE相談ボタンを追加（「無料で相談する」と書く）</li>
            <li>代表紹介ページ下部に「LINEで無料相談する」ボタンを追加</li>
            <li>お客様の声ページ下部にも相談ボタンを追加</li>
          </ol>
          <p className="text-xs text-red-600 mt-2">改善後2週間で、LINEクリック率が{lineRate.toFixed(1)}%→8%以上に改善したか確認してください</p>
        </div>
      )}
    </div>
  );
}
