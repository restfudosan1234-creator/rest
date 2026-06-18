import { useState } from 'react';
import type { AppState } from '../types';
import AIComment from '../components/AIComment';
import { Upload, Plus, BarChart2, ChevronRight } from 'lucide-react';

interface Props { state: AppState; onUpdate?: (s: AppState) => void; } // onUpdate reserved for future use

interface FlyerScore {
  id: string;
  name: string;
  company: string;
  isOwn: boolean;
  imageDataUrl?: string;
  scores: {
    headline: number;
    photo: number;
    offer: number;
    cta: number;
    trust: number;
    layout: number;
  };
  total: number;
  note: string;
  createdAt: string;
}

const scoreLabels: { key: keyof FlyerScore['scores']; label: string; desc: string }[] = [
  { key: 'headline', label: 'キャッチコピー', desc: '一目で何を提供しているかわかるか' },
  { key: 'photo', label: '写真・画像', desc: '物件や人柄が魅力的に伝わっているか' },
  { key: 'offer', label: 'オファー', desc: '無料相談・特典など行動理由があるか' },
  { key: 'cta', label: 'CTA（行動喚起）', desc: 'QRやLINE誘導がわかりやすいか' },
  { key: 'trust', label: '信頼性', desc: '会社名・実績・口コミなど安心感があるか' },
  { key: 'layout', label: 'レイアウト', desc: '読みやすく整理されているか' },
];

function generateAIComment(flyer: FlyerScore): string {
  const weakest = Object.entries(flyer.scores).sort((a, b) => a[1] - b[1])[0];
  const label = scoreLabels.find(s => s.key === weakest[0])?.label || weakest[0];
  if (flyer.total >= 80) return `総合点${flyer.total}点と高水準です。特に強みは${Object.entries(flyer.scores).sort((a,b)=>b[1]-a[1])[0][0]}の項目です。この水準を維持しながら${label}（${weakest[1]}点）をあと1〜2点改善すると反響率が更に上がる可能性があります。`;
  if (flyer.total >= 60) return `総合点${flyer.total}点と平均的な水準です。「${label}」が${weakest[1]}点と最も低い項目です。ここを改善するだけで反響率が1.5〜2倍になるケースがあります。具体的には${scoreLabels.find(s=>s.key===weakest[0])?.desc}を見直してください。`;
  return `総合点${flyer.total}点と改善の余地が大きい状態です。特に「${label}」（${weakest[1]}点）が低く、チラシを手に取った人が行動に移りにくい状態です。まずCTAとキャッチコピーの2点を集中的に改善することをお勧めします。`;
}

const emptyScores = (): FlyerScore['scores'] => ({ headline: 5, photo: 5, offer: 5, cta: 5, trust: 5, layout: 5 });

export default function CompetitorFlyer({ state: _state }: Props) {
  const [view, setView] = useState<'list' | 'add' | 'compare'>('list');
  const [flyers, setFlyers] = useState<FlyerScore[]>([]);

  const [form, setForm] = useState<{
    name: string; company: string; isOwn: boolean; imageDataUrl: string; scores: FlyerScore['scores']; note: string;
  }>({ name: '', company: '', isOwn: false, imageDataUrl: '', scores: emptyScores(), note: '' });

  const [compareIds, setCompareIds] = useState<string[]>([]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setForm(f => ({ ...f, imageDataUrl: ev.target?.result as string }));
    reader.readAsDataURL(file);
  };

  const handleAdd = () => {
    if (!form.name) return;
    const total = Math.round(Object.values(form.scores).reduce((s, v) => s + v, 0) / 6 * 10);
    const newFlyer: FlyerScore = {
      id: `fl_${Date.now()}`,
      name: form.name,
      company: form.company || '不明',
      isOwn: form.isOwn,
      imageDataUrl: form.imageDataUrl || undefined,
      scores: { ...form.scores },
      total,
      note: form.note,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const updated = [...flyers, newFlyer];
    setFlyers(updated);
    setForm({ name: '', company: '', isOwn: false, imageDataUrl: '', scores: emptyScores(), note: '' });
    setView('list');
  };

  const toggleCompare = (id: string) => {
    setCompareIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : prev.length < 3 ? [...prev, id] : prev);
  };

  const compareFlyers = flyers.filter(f => compareIds.includes(f.id));

  if (view === 'add') {
    return (
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="text-sm text-blue-600 hover:underline">← 一覧に戻る</button>
          <h1 className="text-xl font-bold text-gray-800">チラシを追加</h1>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 font-medium">チラシ名 *</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="競合A 売却チラシ2024春" className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-xs text-gray-500 font-medium">会社名</label>
              <input value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                placeholder="競合A不動産" className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="isOwn" checked={form.isOwn} onChange={e => setForm(f => ({ ...f, isOwn: e.target.checked }))} />
            <label htmlFor="isOwn" className="text-sm text-gray-600">自社チラシ</label>
          </div>

          {/* Image upload */}
          <div>
            <label className="text-xs text-gray-500 font-medium">チラシ画像（任意）</label>
            <label className="mt-1 flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 bg-gray-50">
              {form.imageDataUrl
                ? <img src={form.imageDataUrl} alt="preview" className="h-full w-full object-contain rounded-xl" />
                : <><Upload size={24} className="text-gray-400" /><span className="text-xs text-gray-400 mt-1">クリックして画像をアップロード</span></>}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </label>
          </div>

          {/* Score inputs */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-3">各項目をスコアリング（1〜10点）</p>
            <div className="space-y-3">
              {scoreLabels.map(({ key, label, desc }) => (
                <div key={key}>
                  <div className="flex justify-between items-center mb-1">
                    <div>
                      <span className="text-sm font-medium text-gray-700">{label}</span>
                      <span className="text-xs text-gray-400 ml-2">{desc}</span>
                    </div>
                    <span className="text-lg font-bold text-blue-600 w-8 text-right">{form.scores[key]}</span>
                  </div>
                  <input type="range" min={1} max={10} value={form.scores[key]}
                    onChange={e => setForm(f => ({ ...f, scores: { ...f.scores, [key]: Number(e.target.value) } }))}
                    className="w-full h-2 accent-blue-600" />
                </div>
              ))}
            </div>
            <div className="mt-3 text-center">
              <span className="text-2xl font-bold text-blue-600">
                {Math.round(Object.values(form.scores).reduce((s, v) => s + v, 0) / 6 * 10)}
              </span>
              <span className="text-sm text-gray-400"> / 100点（総合スコア）</span>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 font-medium">メモ・所感</label>
            <textarea value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
              rows={2} placeholder="気づいた点など..."
              className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          <button onClick={handleAdd} disabled={!form.name}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold py-3 rounded-xl">
            追加する
          </button>
        </div>
      </div>
    );
  }

  if (view === 'compare' && compareFlyers.length >= 2) {
    const maxScore = Math.max(...compareFlyers.map(f => f.total));
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('list')} className="text-sm text-blue-600 hover:underline">← 一覧に戻る</button>
          <h1 className="text-xl font-bold text-gray-800">チラシ比較分析</h1>
        </div>

        {/* Score comparison table */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="grid" style={{ gridTemplateColumns: `140px repeat(${compareFlyers.length}, 1fr)` }}>
            <div className="p-3 bg-gray-50 border-b border-r border-gray-200 text-xs font-semibold text-gray-500">項目</div>
            {compareFlyers.map(f => (
              <div key={f.id} className={`p-3 border-b border-r border-gray-200 text-center ${f.isOwn ? 'bg-blue-50' : 'bg-white'}`}>
                <div className="text-xs font-bold text-gray-700 truncate">{f.name}</div>
                <div className="text-xs text-gray-400">{f.company}</div>
                {f.isOwn && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">自社</span>}
              </div>
            ))}

            {/* Total */}
            <div className="p-3 bg-gray-50 border-b border-r border-gray-200 text-xs font-semibold text-gray-700">総合スコア</div>
            {compareFlyers.map(f => (
              <div key={f.id} className="p-3 border-b border-r border-gray-200 text-center">
                <span className={`text-2xl font-bold ${f.total === maxScore ? 'text-green-600' : 'text-gray-700'}`}>{f.total}</span>
                {f.total === maxScore && <span className="ml-1 text-xs bg-green-100 text-green-700 px-1 py-0.5 rounded">最高</span>}
              </div>
            ))}

            {/* Per-category */}
            {scoreLabels.map(({ key, label }) => {
              const vals = compareFlyers.map(f => f.scores[key]);
              const maxVal = Math.max(...vals);
              return [
                <div key={`${key}_label`} className="p-3 border-b border-r border-gray-200 text-xs text-gray-600">{label}</div>,
                ...compareFlyers.map(f => (
                  <div key={`${key}_${f.id}`} className="p-3 border-b border-r border-gray-200 text-center">
                    <span className={`text-sm font-bold ${f.scores[key] === maxVal ? 'text-green-600' : f.scores[key] <= 4 ? 'text-red-500' : 'text-gray-700'}`}>
                      {f.scores[key]}
                    </span>
                    <span className="text-xs text-gray-300">/10</span>
                  </div>
                ))
              ];
            })}
          </div>
        </div>

        {/* AI comment per flyer */}
        <div className="space-y-3">
          {compareFlyers.map(f => (
            <AIComment key={f.id}
              title={`${f.name} のAI分析`}
              text={generateAIComment(f)}
              type={f.total >= 70 ? 'success' : f.total >= 55 ? 'warning' : 'danger'}
            />
          ))}
        </div>

        {/* Win/lose summary */}
        {compareFlyers.some(f => f.isOwn) && compareFlyers.some(f => !f.isOwn) && (() => {
          const own = compareFlyers.find(f => f.isOwn)!;
          const comps = compareFlyers.filter(f => !f.isOwn);
          const wins = scoreLabels.filter(({ key }) => own.scores[key] >= Math.max(...comps.map(c => c.scores[key])));
          const losses = scoreLabels.filter(({ key }) => own.scores[key] < Math.min(...comps.map(c => c.scores[key])));
          return (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                <h3 className="font-bold text-green-700 text-sm mb-2">自社が勝っている項目</h3>
                {wins.length > 0 ? wins.map(w => <div key={w.key} className="text-sm text-green-600">✓ {w.label}</div>) : <div className="text-sm text-gray-400">なし</div>}
              </div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <h3 className="font-bold text-red-700 text-sm mb-2">競合に負けている項目</h3>
                {losses.length > 0 ? losses.map(l => <div key={l.key} className="text-sm text-red-600">✗ {l.label}</div>) : <div className="text-sm text-gray-400">なし（全項目同等以上）</div>}
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">競合チラシ分析</h1>
          <p className="text-sm text-gray-500">自社・競合のチラシをスコアリングして比較分析します</p>
        </div>
        <button onClick={() => setView('add')}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl">
          <Plus size={16} /> チラシを追加
        </button>
      </div>

      {flyers.length === 0 ? (
        <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
          <Upload size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">チラシをまだ追加していません</p>
          <p className="text-gray-400 text-sm mt-1">「チラシを追加」からスコアリングを開始してください</p>
          <button onClick={() => setView('add')} className="mt-4 bg-blue-600 text-white text-sm px-6 py-2.5 rounded-xl hover:bg-blue-700">
            最初のチラシを追加
          </button>
        </div>
      ) : (
        <>
          {/* Compare selection */}
          {compareIds.length >= 2 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center justify-between">
              <span className="text-sm text-blue-700">{compareIds.length}枚のチラシを選択中</span>
              <button onClick={() => setView('compare')} className="flex items-center gap-1 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">
                <BarChart2 size={14} /> 比較する <ChevronRight size={14} />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {flyers.map(f => {
              const selected = compareIds.includes(f.id);
              return (
                <div key={f.id} className={`bg-white rounded-2xl border-2 transition-all ${selected ? 'border-blue-500 shadow-md' : 'border-gray-200'} p-4`}>
                  {f.imageDataUrl && (
                    <img src={f.imageDataUrl} alt={f.name} className="w-full h-32 object-cover rounded-xl mb-3" />
                  )}
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="font-bold text-gray-800 text-sm">{f.name}</div>
                      <div className="text-xs text-gray-400">{f.company} · {f.createdAt}</div>
                    </div>
                    {f.isOwn && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">自社</span>}
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <div className="text-3xl font-bold text-blue-600">{f.total}</div>
                    <div className="text-xs text-gray-400">/ 100点</div>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full ml-2">
                      <div className={`h-full rounded-full ${f.total >= 75 ? 'bg-green-500' : f.total >= 55 ? 'bg-yellow-400' : 'bg-red-500'}`} style={{ width: `${f.total}%` }} />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 mb-3">
                    {scoreLabels.slice(0, 6).map(({ key, label }) => (
                      <div key={key} className="text-center">
                        <div className="text-xs text-gray-400 truncate">{label.slice(0, 5)}</div>
                        <div className={`text-sm font-bold ${f.scores[key] >= 7 ? 'text-green-600' : f.scores[key] >= 5 ? 'text-yellow-600' : 'text-red-500'}`}>{f.scores[key]}</div>
                      </div>
                    ))}
                  </div>

                  <button onClick={() => toggleCompare(f.id)}
                    className={`w-full py-2 rounded-xl text-sm font-semibold border transition-colors ${selected ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-blue-600 border-blue-200 hover:bg-blue-50'}`}>
                    {selected ? '✓ 比較選択中' : '比較に追加'}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
