import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import type { AppState, LineData } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import CsvImportModal, { type CsvColumn } from '../components/CsvImportModal';
import { FileUp } from 'lucide-react';

const LINE_COLUMNS: CsvColumn[] = [
  { key: 'week', label: '週', type: 'date', aliases: ['week', '週', '期間', 'date'] },
  { key: 'friendsAdded', label: '友だち追加数', type: 'number', aliases: ['friendsadded', '友だち追加', '新規友だち', '友達追加', 'friends'] },
  { key: 'blocked', label: 'ブロック数', type: 'number', aliases: ['blocked', 'ブロック', 'block'] },
  { key: 'blockRate', label: 'ブロック率', type: 'number', aliases: ['blockrate', 'ブロック率'] },
  { key: 'firstMessageRate', label: '初回メッセージ率', type: 'number', aliases: ['firstmessagerate', '初回メッセージ'] },
  { key: 'richMenuClicks', label: 'リッチメニュークリック', type: 'number', aliases: ['richmenuclicks', 'リッチメニュー', 'richmenu'] },
  { key: 'consultMessages', label: '相談メッセージ数', type: 'number', aliases: ['consultmessages', '相談', 'consult'] },
  { key: 'valuationRequests', label: '査定依頼数', type: 'number', aliases: ['valuationrequests', '査定依頼', '査定', 'valuation'] },
  { key: 'storeReservations', label: '来店予約数', type: 'number', aliases: ['storereservations', '来店予約', '予約', 'reservation'] },
];

interface Props { state: AppState; onUpdate: (patch: Partial<AppState>) => void; }

export default function LineAnalysis({ state, onUpdate }: Props) {
  const [showCsv, setShowCsv] = useState(false);
  const weeks = state.lineData.map(d => d.week);
  const [selectedWeek, setSelectedWeek] = useState(weeks[0] || '');

  const handleCsvImport = (rows: Record<string, string | number>[]) => {
    const newEntries: LineData[] = rows.map(r => ({
      week: String(r.week || ''),
      friendsAdded: Number(r.friendsAdded) || 0,
      blocked: Number(r.blocked) || 0,
      blockRate: Number(r.blockRate) || 0,
      firstMessageRate: Number(r.firstMessageRate) || 0,
      richMenuClicks: Number(r.richMenuClicks) || 0,
      consultMessages: Number(r.consultMessages) || 0,
      valuationRequests: Number(r.valuationRequests) || 0,
      storeReservations: Number(r.storeReservations) || 0,
      broadcasts: [],
    }));
    const existing = state.lineData.filter(d => !newEntries.find(n => n.week === d.week));
    onUpdate({ lineData: [...newEntries, ...existing].sort((a, b) => b.week.localeCompare(a.week)) });
  };

  const latest = state.lineData.find(d => d.week === selectedWeek) || state.lineData[0];
  if (!latest) return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>LINE詳細分析</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>友だち追加数・相談率・ブロック率・配信効果を分析します</p>
        </div>
        <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>
      {showCsv && <CsvImportModal title="LINEデータをインポート" columns={LINE_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />}
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>LINEのデータがありません</h2>
        <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>公式LINE管理画面から週次データを入力してください。</p>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>「公式LINE管理」→ アカウントを選択 →「週次データを入力」から登録できます。</p>
        <button onClick={() => setShowCsv(true)} className="mt-4 px-4 py-2 rounded-xl text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 mx-auto">
          <FileUp size={14} /> CSVでデータを追加する
        </button>
      </div>
    </div>
  );

  const consultRate = ((latest.consultMessages / latest.friendsAdded) * 100);
  const blockRate = latest.blockRate;

  const broadcastData = latest.broadcasts.map(b => ({
    title: b.title.slice(0, 10) + '...',
    送信: b.sent,
    開封: b.opened,
    クリック: b.clicks,
  }));

  const funnelData = [
    { stage: 'LINE登録', count: latest.friendsAdded, color: '#3b82f6' },
    { stage: '初回反応', count: Math.round(latest.friendsAdded * latest.firstMessageRate / 100), color: '#22c55e' },
    { stage: '相談メッセージ', count: latest.consultMessages, color: '#f59e0b' },
    { stage: '査定依頼', count: latest.valuationRequests, color: '#f97316' },
    { stage: '来店予約', count: latest.storeReservations, color: '#ef4444' },
  ];

  const aiData = consultRate < 30
    ? {
        text: `LINE登録は${latest.friendsAdded}件ありますが、相談メッセージまで進む人が${consultRate.toFixed(0)}%しかいません（目標：35%以上）。登録直後の導線が弱い可能性があります。`,
        actions: [
          '登録直後に「売却相談」「相続相談」「資料だけ見たい」の3択ボタンを設定する',
          'ウェルカムメッセージに「まずは気軽にご相談ください」と添える',
          '2週間後に相談率が35%以上に改善したか確認する',
        ],
        checkMetrics: [`相談率 ${consultRate.toFixed(0)}%`, `査定依頼 ${latest.valuationRequests}件`, `来店予約 ${latest.storeReservations}件`],
      }
    : {
        text: `LINE相談率は${consultRate.toFixed(0)}%と良好です。次は査定依頼（${latest.valuationRequests}件）と来店予約（${latest.storeReservations}件）の転換率改善に進みましょう。`,
        actions: [
          '相談から査定依頼への案内メッセージを作成する',
          '来店予約の心理的ハードルを下げるため「30分の無料相談」を訴求する',
        ],
        checkMetrics: [`査定依頼数 ${latest.valuationRequests}件`, `来店予約数 ${latest.storeReservations}件`, `ブロック率 ${blockRate.toFixed(1)}%`],
      };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>LINE詳細分析</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>LINE登録後にちゃんと相談につながっているか確認します</p>
        </div>
        <button onClick={() => setShowCsv(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0"
          style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
          <FileUp size={13} /> CSVインポート
        </button>
      </div>
      {showCsv && <CsvImportModal title="LINEデータをインポート" columns={LINE_COLUMNS} onImport={handleCsvImport} onClose={() => setShowCsv(false)} />}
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
        <MetricCard label="友だち追加数" value={latest.friendsAdded} unit="件" status="good" />
        <MetricCard label="ブロック率" value={blockRate.toFixed(1)} unit="%"
          status={blockRate < 10 ? 'good' : blockRate < 20 ? 'warn' : 'bad'}
          sub={`ブロック${latest.blocked}件`} />
        <MetricCard label="相談メッセージ率" value={consultRate.toFixed(0)} unit="%"
          status={consultRate >= 30 ? 'good' : consultRate >= 20 ? 'warn' : 'bad'}
          sub={`${latest.consultMessages}件が相談`} />
        <MetricCard label="来店予約数" value={latest.storeReservations} unit="件" status="neutral" />
      </div>

      {/* Funnel */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">LINE内の流れ（ファネル）</h2>
        <p className="text-xs text-gray-400 mb-4">登録後にどこで止まっているか一目で分かります。棒が急に短くなる場所が問題です</p>
        <div className="space-y-2">
          {funnelData.map((item, i) => {
            const pct = (item.count / funnelData[0].count) * 100;
            return (
              <div key={i}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-gray-600">{item.stage}</span>
                  <span className="font-bold text-gray-800">{item.count}件</span>
                </div>
                <div className="h-8 bg-gray-100 rounded-lg overflow-hidden">
                  <div className="h-full rounded-lg flex items-center pl-3 text-white text-xs font-bold transition-all"
                    style={{ width: `${Math.max(pct, 5)}%`, backgroundColor: item.color }}>
                    {pct.toFixed(0)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Broadcasts */}
      {broadcastData.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 mb-1 text-sm">配信別パフォーマンス</h2>
          <p className="text-xs text-gray-400 mb-3">どの配信がクリックを取れているか確認します</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={broadcastData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="title" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="送信" fill="#93c5fd" radius={[4,4,0,0]} />
              <Bar dataKey="開封" fill="#3b82f6" radius={[4,4,0,0]} />
              <Bar dataKey="クリック" fill="#1d4ed8" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-2">
            {latest.broadcasts.map(b => {
              const openRate = ((b.opened / b.sent) * 100).toFixed(0);
              const clickRate = ((b.clicks / b.sent) * 100).toFixed(1);
              return (
                <div key={b.id} className="border border-gray-100 rounded-xl p-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">{b.title}</p>
                      <p className="text-xs text-gray-400">{b.date}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-500">開封率: <span className="font-bold text-gray-700">{openRate}%</span></div>
                      <div className="text-xs text-gray-500">クリック率: <span className="font-bold text-gray-700">{clickRate}%</span></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AIComment text={aiData.text} type={consultRate < 20 ? 'danger' : 'warning'} title="AIによる改善提案" actions={aiData.actions} checkMetrics={aiData.checkMetrics} />

      {consultRate < 25 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <h3 className="font-bold text-orange-700 mb-2 text-sm">改善アクション</h3>
          <p className="text-sm text-orange-700 mb-2">LINE登録直後に以下の3択ボタンを表示してください：</p>
          <div className="space-y-1">
            {['🏠 不動産売却の相談', '🏚 空き家・実家相続の相談', '📄 まずは資料だけ見たい'].map((btn, i) => (
              <div key={i} className="bg-white border border-orange-200 rounded-lg px-3 py-2 text-sm font-medium text-gray-700">{btn}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
