import { useState } from 'react';
import type { AppState, CompetitorData } from '../types';
import AIComment from '../components/AIComment';
import { Plus, TrendingUp, TrendingDown } from 'lucide-react';

interface Props { state: AppState; onUpdate: (update: Partial<AppState>) => void; }

const scoreLabels = ['ホームページ', 'Instagram', 'YouTube', 'Google口コミ', 'ポータル'];
const channelKeys: (keyof CompetitorData['scores'])[] = ['website', 'instagram', 'youtube', 'googleBiz', 'portal'];

export default function CompetitorAnalysis({ state, onUpdate }: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [newComp, setNewComp] = useState<Partial<CompetitorData>>({});

  const handleAdd = () => {
    const added: CompetitorData = {
      id: `c${Date.now()}`,
      name: newComp.name || '競合企業',
      websiteUrl: newComp.websiteUrl || '',
      instagramUrl: newComp.instagramUrl || '',
      youtubeUrl: '',
      googleBizUrl: '',
      notes: newComp.notes || '',
      scores: { website: 5, instagram: 5, youtube: 3, googleBiz: 5, portal: 5 },
      strengths: [],
      weaknesses: [],
    };
    onUpdate({ competitors: [...state.competitors, added] });
    setShowAdd(false);
    setNewComp({});
  };

  if (state.competitors.length === 0 && !showAdd) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>競合比較</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>自社と競合を比較して、勝てる場所・負けている場所を数字で確認します</p>
          </div>
          <button onClick={() => setShowAdd(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm flex items-center gap-2 hover:bg-blue-700">
            <Plus size={16} /> 競合を追加
          </button>
        </div>
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <p className="text-4xl mb-4">🏢</p>
          <h2 className="text-base font-bold mb-2" style={{ color: 'var(--text)' }}>競合がまだ登録されていません</h2>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            競合他社を登録すると、媒体ごとのスコア比較や<br />勝っている点・負けている点を確認できます
          </p>
          <button onClick={() => setShowAdd(true)}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700">
            最初の競合を追加する
          </button>
        </div>
        {showAdd && <AddModal newComp={newComp} setNewComp={setNewComp} onAdd={handleAdd} onCancel={() => { setShowAdd(false); setNewComp({}); }} />}
      </div>
    );
  }

  // Derive self scores from actual data
  const hp = state.homepageData[0];
  const ig = state.instagramData[0];
  const yt = state.youtubeData;
  const gbp = state.googleBizData[0];
  const portals = state.portalData;

  const myScores = {
    website: hp ? Math.min(10, Math.round((hp.lineClicks / Math.max(hp.sessions, 1)) * 100 / 1.5)) : null,
    instagram: ig ? Math.min(10, Math.round((ig.linkClicks / Math.max(ig.profileVisits, 1)) * 100 / 3)) : null,
    youtube: yt.videos.length > 0 ? Math.min(10, Math.round(yt.videos.reduce((s, v) => s + v.retentionRate, 0) / yt.videos.length / 5)) : null,
    googleBiz: gbp ? Math.min(10, Math.round(Math.min(gbp.reviewCount, 50) / 5)) : null,
    portal: portals.length > 0 ? Math.min(10, Math.round(portals.flatMap(p => p.properties).reduce((s, p) => s + (p.inquiries / Math.max(p.views, 1)) * 100, 0) / Math.max(portals.flatMap(p => p.properties).length, 1) * 20)) : null,
  };

  const hasAnyMyScore = Object.values(myScores).some(v => v !== null);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>競合比較</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>自社と競合を比較して、勝てる場所・負けている場所を数字で確認します</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm flex items-center gap-2 hover:bg-blue-700">
          <Plus size={16} /> 競合を追加
        </button>
      </div>

      {/* Score comparison table */}
      <div className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h2 className="font-semibold mb-1 text-sm" style={{ color: 'var(--text)' }}>媒体別スコア比較（10点満点）</h2>
        {!hasAnyMyScore && (
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
            各チャネルのデータを入力すると自社スコアが自動計算されます
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th className="text-left py-2 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>媒体</th>
                <th className="py-2 px-3 text-blue-400 font-bold">自社</th>
                {state.competitors.map(c => (
                  <th key={c.id} className="py-2 px-3 font-medium" style={{ color: 'var(--text-muted)' }}>{c.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {channelKeys.map((key, i) => {
                const myVal = myScores[key];
                return (
                  <tr key={key} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="py-2 pr-4" style={{ color: 'var(--text-muted)' }}>{scoreLabels[i]}</td>
                    <td className="py-2 px-3 text-center">
                      {myVal !== null ? <ScoreCell score={myVal} /> : <span className="text-xs" style={{ color: 'var(--text-muted)' }}>未入力</span>}
                    </td>
                    {state.competitors.map(c => (
                      <td key={c.id} className="py-2 px-3 text-center">
                        <ScoreCell score={c.scores[key]} myScore={myVal ?? undefined} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {state.competitors.map(comp => {
        const winning: string[] = [];
        const losing: string[] = [];

        channelKeys.forEach((key, i) => {
          const mine = myScores[key];
          if (mine === null) return;
          if (mine > comp.scores[key]) winning.push(scoreLabels[i]);
          else if (comp.scores[key] > mine) losing.push(scoreLabels[i]);
        });
        winning.push(...comp.strengths);
        losing.push(...comp.weaknesses);

        return (
          <div key={comp.id} className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <h2 className="font-semibold mb-4" style={{ color: 'var(--text)' }}>{comp.name} との比較</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="bg-green-900/20 border border-green-700/30 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp size={16} className="text-green-400" />
                  <span className="font-semibold text-green-400 text-sm">自社が勝っている点</span>
                </div>
                {winning.length > 0 ? (
                  <ul className="space-y-1">
                    {winning.map((s, i) => (
                      <li key={i} className="text-xs text-green-300 flex items-start gap-1">
                        <span>✓</span> {s}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>データ入力後に自動判定されます</p>
                )}
              </div>
              <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown size={16} className="text-red-400" />
                  <span className="font-semibold text-red-400 text-sm">競合に負けている点</span>
                </div>
                {losing.length > 0 ? (
                  <ul className="space-y-1">
                    {losing.map((w, i) => (
                      <li key={i} className="text-xs text-red-300 flex items-start gap-1">
                        <span>!</span> {w}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>データ入力後に自動判定されます</p>
                )}
              </div>
            </div>

            {comp.notes && (
              <AIComment text={comp.notes} type="info" title="メモ" />
            )}
          </div>
        );
      })}

      {showAdd && <AddModal newComp={newComp} setNewComp={setNewComp} onAdd={handleAdd} onCancel={() => { setShowAdd(false); setNewComp({}); }} />}
    </div>
  );
}

function AddModal({ newComp, setNewComp, onAdd, onCancel }: {
  newComp: Partial<CompetitorData>;
  setNewComp: (fn: (p: Partial<CompetitorData>) => Partial<CompetitorData>) => void;
  onAdd: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="rounded-2xl p-6 w-full max-w-md space-y-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <h3 className="font-bold" style={{ color: 'var(--text)' }}>競合を追加</h3>
        {[
          { key: 'name', label: '会社名' },
          { key: 'websiteUrl', label: 'ホームページURL' },
          { key: 'instagramUrl', label: 'Instagram URL' },
          { key: 'notes', label: 'メモ（口コミ数・特徴など）' },
        ].map(f => (
          <div key={f.key}>
            <label className="text-xs" style={{ color: 'var(--text-muted)' }}>{f.label}</label>
            <input type="text" value={(newComp as any)[f.key] || ''}
              onChange={e => setNewComp(prev => ({ ...prev, [f.key]: e.target.value }))}
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <button onClick={onCancel}
            className="flex-1 rounded-xl py-2 text-sm"
            style={{ border: '1px solid var(--border)', color: 'var(--text)' }}>
            キャンセル
          </button>
          <button onClick={onAdd}
            className="flex-1 bg-blue-600 text-white rounded-xl py-2 text-sm font-semibold hover:bg-blue-700">
            追加する
          </button>
        </div>
      </div>
    </div>
  );
}

function ScoreCell({ score, myScore }: { score: number; myScore?: number }) {
  const color = score >= 8 ? '#22c55e' : score >= 6 ? '#eab308' : '#ef4444';
  return (
    <span className="font-bold" style={{ color }}>
      {score}
      {myScore !== undefined && (score > myScore ? ' ▲' : score < myScore ? ' ▼' : '')}
    </span>
  );
}
