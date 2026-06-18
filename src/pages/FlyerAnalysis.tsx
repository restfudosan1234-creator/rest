import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import type { AppState, FlyerData } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import { Plus, QrCode } from 'lucide-react';

interface Props { state: AppState; onUpdate: (update: Partial<AppState>) => void; }

function getAIComment(flyer: FlyerData): string {
  const qrRate = ((flyer.qrScans / flyer.distributeCount) * 100).toFixed(1);
  const lineRate = flyer.qrScans > 0 ? ((flyer.lineRegistrations / flyer.qrScans) * 100).toFixed(1) : '0';
  const rate = parseFloat(lineRate);

  if (rate < 10) {
    return `チラシ「${flyer.name}」はQR読み取り数が${flyer.qrScans}件（読み取り率${qrRate}%）ありますが、LINE登録率が${lineRate}%と低い状態です。QR周りの文言が「詳しくはこちら」など、読む理由が弱い可能性があります。「相続で損しない無料チェックはこちら」のように、行動する理由が分かる文言に変更してください。変更後2週間でLINE登録率が何%改善したか確認してください。`;
  } else if (rate < 20) {
    return `チラシ「${flyer.name}」のLINE登録率は${lineRate}%です。もう少し改善できます。QR下の文言にお客様が得られる価値（無料診断・資料・相談）を入れると登録率が上がります。現在の問い合わせ数${flyer.inquiries}件を2週間後に比較してください。`;
  } else {
    return `チラシ「${flyer.name}」はLINE登録率${lineRate}%と良好です。この反応を維持しながら、LINE登録後の相談メッセージ率の改善に進んでください。`;
  }
}

export default function FlyerAnalysis({ state, onUpdate }: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [newFlyer, setNewFlyer] = useState<Partial<FlyerData>>({});
  const [selected, setSelected] = useState<string>(state.flyers[0]?.id || '');

  const flyer = state.flyers.find(f => f.id === selected);

  const chartData = state.flyers.map(f => ({
    name: f.name.slice(0, 10) + '...',
    QR読み取り: f.qrScans,
    LINE登録: f.lineRegistrations,
    問い合わせ: f.inquiries,
  }));

  const handleAdd = () => {
    if (!newFlyer.name) return;
    const added: FlyerData = {
      id: `f${Date.now()}`,
      name: newFlyer.name || '',
      distributeArea: newFlyer.distributeArea || '',
      distributeCount: newFlyer.distributeCount || 0,
      distributeDate: newFlyer.distributeDate || '',
      qrScans: newFlyer.qrScans || 0,
      lineRegistrations: newFlyer.lineRegistrations || 0,
      hpVisits: newFlyer.hpVisits || 0,
      instagramVisits: 0,
      youtubeVisits: 0,
      inquiries: newFlyer.inquiries || 0,
      contracts: 0,
      notes: newFlyer.notes || '',
    };
    onUpdate({ flyers: [...state.flyers, added] });
    setShowAdd(false);
    setNewFlyer({});
    setSelected(added.id);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">チラシ分析</h1>
          <p className="text-sm text-gray-500">チラシ別にQR読み取り・LINE登録・問い合わせ数を比較します</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm flex items-center gap-2 hover:bg-blue-700">
          <Plus size={16} /> チラシを追加
        </button>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-1 text-sm">チラシ別 比較グラフ</h2>
        <p className="text-xs text-gray-400 mb-3">どのチラシが一番反応を取っているか確認できます</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="QR読み取り" fill="#3b82f6" radius={[4,4,0,0]} />
            <Bar dataKey="LINE登録" fill="#22c55e" radius={[4,4,0,0]} />
            <Bar dataKey="問い合わせ" fill="#f59e0b" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Flyer selector */}
      <div className="flex gap-2 flex-wrap">
        {state.flyers.map(f => (
          <button
            key={f.id}
            onClick={() => setSelected(f.id)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-all ${selected === f.id ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'}`}
          >
            {f.name.slice(0, 15)}...
          </button>
        ))}
      </div>

      {flyer && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricCard label="配布枚数" value={flyer.distributeCount.toLocaleString()} unit="枚" status="neutral" />
            <MetricCard label="QR読み取り" value={flyer.qrScans} unit="件" status={flyer.qrScans > 100 ? 'good' : 'warn'}
              sub={`読み取り率 ${((flyer.qrScans / flyer.distributeCount) * 100).toFixed(1)}%`} />
            <MetricCard label="LINE登録数" value={flyer.lineRegistrations} unit="件"
              status={flyer.qrScans > 0 && (flyer.lineRegistrations / flyer.qrScans) > 0.15 ? 'good' : 'bad'}
              sub={`登録率 ${flyer.qrScans > 0 ? ((flyer.lineRegistrations / flyer.qrScans) * 100).toFixed(1) : 0}%`} />
            <MetricCard label="問い合わせ数" value={flyer.inquiries} unit="件"
              status={flyer.inquiries > 0 ? 'good' : 'warn'} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <MetricCard label="HP流入" value={flyer.hpVisits} unit="件" status="neutral" />
            <MetricCard label="Instagram流入" value={flyer.instagramVisits} unit="件" status="neutral" />
            <MetricCard label="YouTube流入" value={flyer.youtubeVisits} unit="件" status="neutral" />
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-2">
              <QrCode size={16} className="text-blue-600" />
              <span className="font-semibold text-sm text-gray-700">チラシ詳細情報</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-gray-400">配布エリア：</span>{flyer.distributeArea}</div>
              <div><span className="text-gray-400">配布日：</span>{flyer.distributeDate}</div>
              <div className="col-span-2"><span className="text-gray-400">備考：</span>{flyer.notes}</div>
            </div>
          </div>

          <AIComment text={getAIComment(flyer)} type={
            flyer.qrScans > 0 && (flyer.lineRegistrations / flyer.qrScans) < 0.1 ? 'danger' :
            flyer.qrScans > 0 && (flyer.lineRegistrations / flyer.qrScans) < 0.2 ? 'warning' : 'success'
          } title="AIによる改善提案" />
        </>
      )}

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md space-y-3">
            <h3 className="font-bold text-gray-800">新しいチラシを追加</h3>
            {[
              { key: 'name', label: 'チラシ名', type: 'text' },
              { key: 'distributeArea', label: '配布エリア', type: 'text' },
              { key: 'distributeDate', label: '配布日', type: 'date' },
              { key: 'distributeCount', label: '配布枚数', type: 'number' },
              { key: 'qrScans', label: 'QR読み取り数', type: 'number' },
              { key: 'lineRegistrations', label: 'LINE登録数', type: 'number' },
              { key: 'hpVisits', label: 'HP流入数', type: 'number' },
              { key: 'inquiries', label: '問い合わせ数', type: 'number' },
              { key: 'notes', label: '備考（QR文言など）', type: 'text' },
            ].map(f => (
              <div key={f.key}>
                <label className="text-xs text-gray-500">{f.label}</label>
                <input type={f.type} value={(newFlyer as any)[f.key] || ''}
                  onChange={e => setNewFlyer(prev => ({ ...prev, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowAdd(false)} className="flex-1 border border-gray-200 rounded-xl py-2 text-sm text-gray-600">キャンセル</button>
              <button onClick={handleAdd} className="flex-1 bg-blue-600 text-white rounded-xl py-2 text-sm font-semibold">追加する</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
