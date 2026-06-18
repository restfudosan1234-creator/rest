import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import type { AppState, FlyerData } from '../types';
import AIComment from '../components/AIComment';
import MetricCard from '../components/MetricCard';
import { Plus, Download, QrCode, Trash2 } from 'lucide-react';

interface Props { state: AppState; onUpdate: (update: Partial<AppState>) => void; }

const destinationOptions = [
  { value: 'line', label: '公式LINE', urlTemplate: 'https://lin.ee/' },
  { value: 'homepage', label: 'ホームページ', urlTemplate: 'https://' },
  { value: 'instagram', label: 'Instagram', urlTemplate: 'https://instagram.com/' },
  { value: 'youtube', label: 'YouTube', urlTemplate: 'https://youtube.com/' },
  { value: 'form', label: '問い合わせフォーム', urlTemplate: 'https://' },
  { value: 'valuation', label: '査定依頼ページ', urlTemplate: 'https://' },
  { value: 'review', label: 'Google口コミページ', urlTemplate: 'https://maps.google.com/' },
  { value: 'custom', label: '任意のURL', urlTemplate: 'https://' },
];

function getAIComment(flyer: FlyerData): { text: string; type: 'danger' | 'warning' | 'success' | 'info' } {
  const qrRate = flyer.distributeCount > 0 ? (flyer.qrScans / flyer.distributeCount) * 100 : 0;
  const lineRate = flyer.qrScans > 0 ? (flyer.lineRegistrations / flyer.qrScans) * 100 : 0;
  const inquiryRate = flyer.qrScans > 0 ? (flyer.inquiries / flyer.qrScans) * 100 : 0;

  if (qrRate < 1.0 && flyer.distributeCount > 1000) {
    return {
      text: `チラシ「${flyer.name}」のQR読み取り率が${qrRate.toFixed(2)}%と低い状態です（目標：1.5%以上）。QRコードが小さすぎる、または目立っていない可能性があります。QRを紙面の1.5倍に拡大し、QR下の文言を「詳しくはこちら」から「${'相続で損しない無料診断はこちら'}」に変更してください。変更後2週間でQR読み取り率が1.5%以上に改善したか確認してください。`,
      type: 'danger',
    };
  }
  if (lineRate < 15 && flyer.qrScans > 20) {
    return {
      text: `QR読み取りは${flyer.qrScans}件ありますが、LINE登録率が${lineRate.toFixed(1)}%と低い状態です。QRを読んだ後のLINE登録ページで、何をプレゼントするか・なぜ登録すべきかが伝わっていない可能性があります。LINE登録後に「相続実家の無料チェックリスト」などの特典を伝える文言を追加してください。`,
      type: 'warning',
    };
  }
  if (inquiryRate > 3) {
    return {
      text: `チラシ「${flyer.name}」は問い合わせ率${inquiryRate.toFixed(1)}%と非常に良い状態です。このチラシのCTA文言・ターゲット設定・訴求内容をテンプレートとして、次回のチラシでも同じ構成を使ってください。`,
      type: 'success',
    };
  }
  return {
    text: `チラシ「${flyer.name}」の数字は${qrRate.toFixed(2)}%のQR読み取り率・${lineRate.toFixed(1)}%のLINE登録率です。まずLINE登録後のリッチメニューや初回メッセージの改善を行い、その後チラシCTAの改善に進んでください。`,
    type: 'info',
  };
}

function QRCanvas({ url }: { url: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvasRef.current && url) {
      QRCode.toCanvas(canvasRef.current, url, {
        width: 512,
        margin: 3,
        errorCorrectionLevel: 'Q',
        color: { dark: '#000000', light: '#ffffff' },
      });
    }
  }, [url]);
  return <canvas ref={canvasRef} className="rounded-lg" style={{ width: 200, height: 200 }} />;
}

function isValidQrUrl(url: string): boolean {
  return !!url && /^https?:\/\/.+\..+/.test(url) && !/localhost|127\.0\.0\.1/.test(url);
}

export default function FlyerQR({ state, onUpdate }: Props) {
  const [view, setView] = useState<'list' | 'create' | 'detail' | 'abtest'>('list');
  const [selected, setSelected] = useState<string | null>(state.flyers[0]?.id || null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [abCompare, setAbCompare] = useState<string[]>([]);

  const [newFlyer, setNewFlyer] = useState({
    name: '', distributeArea: '', distributeCount: 0, distributeDate: '',
    target: '', appealContent: '', ctaText: '', destination: 'line',
    destinationUrl: '', notes: '',
    qrScans: 0, lineRegistrations: 0, hpVisits: 0, instagramVisits: 0, youtubeVisits: 0,
    inquiries: 0, contracts: 0,
  });

  const flyer = state.flyers.find(f => f.id === selected);

  useEffect(() => {
    if (flyer) {
      setQrUrl((flyer as any).destinationUrl || '');
    }
  }, [flyer]);

  const handleCreate = () => {
    const id = `f${Date.now()}`;
    const added: FlyerData & { target?: string; appealContent?: string; ctaText?: string; destination?: string; destinationUrl?: string } = {
      id,
      name: newFlyer.name || 'チラシ',
      distributeArea: newFlyer.distributeArea,
      distributeCount: newFlyer.distributeCount,
      distributeDate: newFlyer.distributeDate,
      qrScans: newFlyer.qrScans,
      lineRegistrations: newFlyer.lineRegistrations,
      hpVisits: newFlyer.hpVisits,
      instagramVisits: newFlyer.instagramVisits,
      youtubeVisits: newFlyer.youtubeVisits,
      inquiries: newFlyer.inquiries,
      contracts: newFlyer.contracts,
      notes: newFlyer.notes,
      target: newFlyer.target,
      appealContent: newFlyer.appealContent,
      ctaText: newFlyer.ctaText,
      destination: newFlyer.destination,
      destinationUrl: newFlyer.destinationUrl,
    };
    onUpdate({ flyers: [...state.flyers, added] });
    setSelected(id);
    setView('detail');
    setNewFlyer({ name: '', distributeArea: '', distributeCount: 0, distributeDate: '', target: '', appealContent: '', ctaText: '', destination: 'line', destinationUrl: '', notes: '', qrScans: 0, lineRegistrations: 0, hpVisits: 0, instagramVisits: 0, youtubeVisits: 0, inquiries: 0, contracts: 0 });
  };

  const downloadQR = async () => {
    if (!flyer || !qrUrl || !isValidQrUrl(qrUrl)) return;
    const dataUrl = await QRCode.toDataURL(qrUrl, {
      width: 1024,
      margin: 4,
      errorCorrectionLevel: 'Q',
      color: { dark: '#000000', light: '#ffffff' },
    });
    const link = document.createElement('a');
    link.download = `QR_${flyer.name}.png`;
    link.href = dataUrl;
    link.click();
  };

  const deleteFlyer = (id: string) => {
    onUpdate({ flyers: state.flyers.filter(f => f.id !== id) });
    setSelected(state.flyers.find(f => f.id !== id)?.id || null);
    setView('list');
  };

  const chartData = state.flyers.map(f => ({
    name: f.name.slice(0, 8) + '...',
    QR読み取り率: f.distributeCount > 0 ? +((f.qrScans / f.distributeCount) * 100).toFixed(2) : 0,
    LINE登録率: f.qrScans > 0 ? +((f.lineRegistrations / f.qrScans) * 100).toFixed(1) : 0,
    問い合わせ率: f.qrScans > 0 ? +((f.inquiries / f.qrScans) * 100).toFixed(2) : 0,
  }));

  if (view === 'create') {
    return (
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600">← 戻る</button>
          <h1 className="text-xl font-bold text-gray-800">新しいチラシ・QRを作成</h1>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { key: 'name', label: 'チラシ名 *', type: 'text', placeholder: '相続・売却チラシ2024年7月版' },
              { key: 'distributeArea', label: '配布エリア', type: 'text', placeholder: '豊橋市北部エリア' },
              { key: 'distributeDate', label: '配布日', type: 'date' },
              { key: 'distributeCount', label: '配布枚数', type: 'number', placeholder: '3000' },
              { key: 'target', label: 'ターゲット', type: 'text', placeholder: '相続した実家を持つ50〜70代' },
              { key: 'appealContent', label: '訴求内容', type: 'text', placeholder: '相続不動産の無料診断' },
              { key: 'ctaText', label: 'CTA文言（QR下に書く文言）', type: 'text', placeholder: '相続で損しない無料診断はこちら' },
            ].map(f => (
              <div key={f.key} className={f.key === 'ctaText' || f.key === 'target' || f.key === 'appealContent' ? 'col-span-2' : ''}>
                <label className="text-xs text-gray-500 font-medium">{f.label}</label>
                <input type={f.type} placeholder={f.placeholder || ''} value={(newFlyer as any)[f.key] || ''}
                  onChange={e => setNewFlyer(prev => ({ ...prev, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value }))}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
          </div>

          <div>
            <label className="text-xs text-gray-500 font-medium">QRの遷移先チャネル *</label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {destinationOptions.map(opt => (
                <button key={opt.value} onClick={() => setNewFlyer(prev => ({ ...prev, destination: opt.value }))}
                  className={`py-2 px-3 rounded-xl border text-sm text-left transition-all ${newFlyer.destination === opt.value ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold' : 'border-gray-200 text-gray-600 hover:border-blue-300'}`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 font-medium">遷移先URL</label>
            <input type="url" placeholder="https://lin.ee/xxxxx" value={newFlyer.destinationUrl}
              onChange={e => setNewFlyer(prev => ({ ...prev, destinationUrl: e.target.value }))}
              className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="border-t border-gray-100 pt-4">
            <p className="text-xs text-gray-400 mb-3">配布後に数字を入力してください（後から変更できます）</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'qrScans', label: 'QR読み取り数' },
                { key: 'lineRegistrations', label: 'LINE登録数' },
                { key: 'hpVisits', label: 'HP流入数' },
                { key: 'inquiries', label: '問い合わせ数' },
                { key: 'contracts', label: '成約数' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-gray-500">{f.label}</label>
                  <input type="number" value={(newFlyer as any)[f.key] || 0}
                    onChange={e => setNewFlyer(prev => ({ ...prev, [f.key]: Number(e.target.value) }))}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => setView('list')} className="flex-1 border border-gray-200 rounded-xl py-3 text-sm text-gray-600">キャンセル</button>
            <button onClick={handleCreate} className="flex-1 bg-blue-600 text-white rounded-xl py-3 text-sm font-bold hover:bg-blue-700">
              チラシを作成してQRを発行する
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'abtest') {
    const selected2 = state.flyers.filter(f => abCompare.includes(f.id));
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600">← 戻る</button>
          <h1 className="text-xl font-bold text-gray-800">A/Bテスト比較</h1>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <p className="text-sm text-gray-500 mb-3">比較するチラシを2〜3つ選んでください</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {state.flyers.map(f => (
              <button key={f.id}
                onClick={() => setAbCompare(prev => prev.includes(f.id) ? prev.filter(x => x !== f.id) : [...prev, f.id])}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${abCompare.includes(f.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-gray-200 text-gray-600'}`}>
                {f.name.slice(0, 15)}
              </button>
            ))}
          </div>

          {selected2.length >= 2 && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 text-gray-500 font-medium">指標</th>
                      {selected2.map(f => <th key={f.id} className="py-2 px-3 text-center text-gray-700">{f.name.slice(0, 12)}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: '配布枚数', fn: (f: FlyerData) => `${f.distributeCount.toLocaleString()}枚` },
                      { label: 'QR読み取り数', fn: (f: FlyerData) => `${f.qrScans}件` },
                      { label: 'QR読み取り率', fn: (f: FlyerData) => `${f.distributeCount > 0 ? ((f.qrScans / f.distributeCount) * 100).toFixed(2) : 0}%` },
                      { label: 'LINE登録数', fn: (f: FlyerData) => `${f.lineRegistrations}件` },
                      { label: 'LINE登録率', fn: (f: FlyerData) => `${f.qrScans > 0 ? ((f.lineRegistrations / f.qrScans) * 100).toFixed(1) : 0}%` },
                      { label: 'HP流入数', fn: (f: FlyerData) => `${f.hpVisits}件` },
                      { label: '問い合わせ数', fn: (f: FlyerData) => `${f.inquiries}件` },
                      { label: '問い合わせ率', fn: (f: FlyerData) => `${f.qrScans > 0 ? ((f.inquiries / f.qrScans) * 100).toFixed(2) : 0}%` },
                      { label: '成約数', fn: (f: FlyerData) => `${f.contracts}件` },
                    ].map(row => (
                      <tr key={row.label} className="border-b border-gray-50">
                        <td className="py-2 text-gray-600 font-medium">{row.label}</td>
                        {selected2.map(f => {
                          const vals = selected2.map(sf => parseFloat(row.fn(sf)));
                          const thisVal = parseFloat(row.fn(f));
                          const maxVal = Math.max(...vals);
                          const isMax = maxVal > 0 && thisVal === maxVal;
                          return (
                            <td key={f.id} className={`py-2 px-3 text-center font-bold ${isMax ? 'text-green-600' : 'text-gray-700'}`}>
                              {row.fn(f)} {isMax && selected2.length > 1 && <span className="text-xs">✓</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4">
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={selected2.map(f => ({
                    name: f.name.slice(0, 10),
                    QR読み取り率: f.distributeCount > 0 ? +((f.qrScans / f.distributeCount) * 100).toFixed(2) : 0,
                    LINE登録率: f.qrScans > 0 ? +((f.lineRegistrations / f.qrScans) * 100).toFixed(1) : 0,
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="QR読み取り率" fill="#3b82f6" radius={[4,4,0,0]} />
                    <Bar dataKey="LINE登録率" fill="#22c55e" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <AIComment
                text={(() => {
                  const best = selected2.reduce((a, b) =>
                    (b.qrScans / Math.max(b.distributeCount, 1)) > (a.qrScans / Math.max(a.distributeCount, 1)) ? b : a
                  );
                  const worst = selected2.reduce((a, b) =>
                    (b.qrScans / Math.max(b.distributeCount, 1)) < (a.qrScans / Math.max(a.distributeCount, 1)) ? b : a
                  );
                  const bestRate = ((best.qrScans / Math.max(best.distributeCount, 1)) * 100).toFixed(2);
                  const worstRate = ((worst.qrScans / Math.max(worst.distributeCount, 1)) * 100).toFixed(2);
                  return `最もQR読み取り率が高いのは「${best.name}」（${bestRate}%）です。「${worst.name}」（${worstRate}%）と比べて${best.distributeCount > 0 && worst.distributeCount > 0 ? (parseFloat(bestRate) / Math.max(parseFloat(worstRate), 0.01)).toFixed(1) : '?'}倍の差があります。次回チラシでは「${best.name}」のCTA文言・訴求内容・QRサイズをベースにしてください。`;
                })()}
                type="info"
                title="AIによるA/Bテスト判定"
              />
            </>
          )}
        </div>
      </div>
    );
  }

  if (view === 'detail' && flyer) {
    const qrRate = flyer.distributeCount > 0 ? ((flyer.qrScans / flyer.distributeCount) * 100) : 0;
    const lineRate = flyer.qrScans > 0 ? ((flyer.lineRegistrations / flyer.qrScans) * 100) : 0;
    const ai = getAIComment(flyer);
    const destUrl = (flyer as any).destinationUrl || '';
    const qrValid = isValidQrUrl(destUrl);

    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600">← 戻る</button>
            <h1 className="text-xl font-bold text-gray-800">{flyer.name}</h1>
          </div>
          <button onClick={() => deleteFlyer(flyer.id)} className="text-red-400 hover:text-red-600 flex items-center gap-1 text-sm">
            <Trash2 size={14} /> 削除
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* QR */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <QrCode size={18} className="text-blue-600" />
              <h2 className="font-semibold text-gray-700 text-sm">専用QRコード</h2>
            </div>
            <div className="flex flex-col items-center gap-3">
              {qrValid ? (
                <>
                  <QRCanvas url={destUrl} />
                  <p className="text-xs text-gray-400 text-center break-all max-w-xs">{destUrl}</p>
                  <button onClick={downloadQR}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-blue-700">
                    <Download size={14} /> QRをダウンロード（高解像度）
                  </button>
                  <a href={destUrl} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-green-600 hover:underline">遷移先を確認する →</a>
                </>
              ) : (
                <div className="w-full text-center py-6 space-y-2">
                  <QrCode size={40} className="text-gray-200 mx-auto" />
                  <p className="text-sm text-red-500 font-semibold">遷移先URLが設定されていません</p>
                  <p className="text-xs text-gray-400">
                    {destUrl && /localhost/.test(destUrl)
                      ? 'localhostのURLはスマホで使用できません。公開URLを入力してください。'
                      : 'チラシ編集画面で遷移先URLを入力するとQRコードが表示されます。'}
                  </p>
                </div>
              )}
              <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2 w-full text-center">
                遷移先: <span className="font-semibold">{destinationOptions.find(d => d.value === (flyer as any).destination)?.label || '公式LINE'}</span>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-gray-200 p-4">
              <h2 className="font-semibold text-gray-700 text-sm mb-3">チラシ詳細</h2>
              <div className="space-y-2 text-sm">
                {[
                  { label: '配布エリア', v: flyer.distributeArea },
                  { label: '配布日', v: flyer.distributeDate },
                  { label: '配布枚数', v: `${flyer.distributeCount.toLocaleString()}枚` },
                  { label: 'ターゲット', v: (flyer as any).target || '未設定' },
                  { label: '訴求内容', v: (flyer as any).appealContent || '未設定' },
                  { label: 'CTA文言', v: (flyer as any).ctaText || '未設定' },
                ].map(item => (
                  <div key={item.label} className="flex gap-2">
                    <span className="text-gray-400 w-24 flex-shrink-0">{item.label}:</span>
                    <span className="text-gray-700">{item.v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <MetricCard label="QR読み取り数" value={flyer.qrScans} unit="件"
            status={qrRate >= 1.5 ? 'good' : qrRate >= 1.0 ? 'warn' : 'bad'}
            sub={`読み取り率 ${qrRate.toFixed(2)}%`} />
          <MetricCard label="LINE登録数" value={flyer.lineRegistrations} unit="件"
            status={lineRate >= 20 ? 'good' : lineRate >= 10 ? 'warn' : 'bad'}
            sub={`登録率 ${lineRate.toFixed(1)}%`} />
          <MetricCard label="HP流入数" value={flyer.hpVisits} unit="件" status="neutral" />
          <MetricCard label="問い合わせ数" value={flyer.inquiries} unit="件"
            status={flyer.inquiries > 0 ? 'good' : 'warn'} />
        </div>

        <AIComment text={ai.text} type={ai.type} title="AIによる改善提案" />
      </div>
    );
  }

  // List view
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">チラシ分析・QR発行</h1>
          <p className="text-sm text-gray-500">チラシごとに専用QRを発行し、どのチラシが反応を取れているか比較します</p>
        </div>
        <div className="flex gap-2">
          {state.flyers.length >= 2 && (
            <button onClick={() => setView('abtest')}
              className="border border-blue-300 text-blue-700 px-4 py-2 rounded-xl text-sm flex items-center gap-2 hover:bg-blue-50">
              A/Bテスト比較
            </button>
          )}
          <button onClick={() => setView('create')}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm flex items-center gap-2 hover:bg-blue-700">
            <Plus size={16} /> チラシ・QRを作成
          </button>
        </div>
      </div>

      {/* Chart */}
      {state.flyers.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 mb-1 text-sm">チラシ別 パフォーマンス比較</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="QR読み取り率" fill="#3b82f6" radius={[4,4,0,0]} />
              <Bar dataKey="LINE登録率" fill="#22c55e" radius={[4,4,0,0]} />
              <Bar dataKey="問い合わせ率" fill="#f59e0b" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Flyer grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {state.flyers.map(f => {
          const qrR = f.distributeCount > 0 ? ((f.qrScans / f.distributeCount) * 100) : 0;
          const lineR = f.qrScans > 0 ? ((f.lineRegistrations / f.qrScans) * 100) : 0;
          return (
            <div key={f.id}
              onClick={() => { setSelected(f.id); setView('detail'); }}
              className="bg-white border border-gray-200 rounded-2xl p-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800 text-sm">{f.name}</h3>
                  <p className="text-xs text-gray-400">{f.distributeArea} ・ {f.distributeDate}</p>
                </div>
                <QrCode size={20} className="text-blue-500 flex-shrink-0" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className={`rounded-lg p-2 ${qrR >= 1.5 ? 'bg-green-50' : qrR >= 1.0 ? 'bg-yellow-50' : 'bg-red-50'}`}>
                  <div className="text-xs text-gray-400">QR読取率</div>
                  <div className={`text-sm font-bold ${qrR >= 1.5 ? 'text-green-700' : qrR >= 1.0 ? 'text-yellow-700' : 'text-red-700'}`}>{qrR.toFixed(2)}%</div>
                </div>
                <div className={`rounded-lg p-2 ${lineR >= 20 ? 'bg-green-50' : lineR >= 10 ? 'bg-yellow-50' : 'bg-red-50'}`}>
                  <div className="text-xs text-gray-400">LINE登録率</div>
                  <div className={`text-sm font-bold ${lineR >= 20 ? 'text-green-700' : lineR >= 10 ? 'text-yellow-700' : 'text-red-700'}`}>{lineR.toFixed(1)}%</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <div className="text-xs text-gray-400">問い合わせ</div>
                  <div className="text-sm font-bold text-gray-700">{f.inquiries}件</div>
                </div>
              </div>
            </div>
          );
        })}

        <div onClick={() => setView('create')}
          className="border-2 border-dashed border-gray-200 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-blue-300 hover:bg-blue-50/30 transition-all min-h-32">
          <Plus size={24} className="text-gray-300" />
          <span className="text-sm text-gray-400">新しいチラシ・QRを作成</span>
        </div>
      </div>
    </div>
  );
}
