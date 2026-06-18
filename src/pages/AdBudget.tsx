import { useState } from 'react';
import type { AppState, AdEntry } from '../types';
import { Plus, ArrowLeft, TrendingUp, TrendingDown, AlertTriangle, Clock, XCircle } from 'lucide-react';

interface Props { state: AppState; onUpdate: (s: Partial<AppState>) => void; }
type View = 'overview' | 'add' | 'list';

const CHANNELS = [
  'チラシ（ポスティング）', 'Instagram広告', 'YouTube広告', 'TikTok広告',
  'X広告', 'Facebook広告', 'Google広告（リスティング）', 'Google広告（ディスプレイ）',
  'Yahoo!広告', '公式LINE配信費', 'ポータルサイト（SUUMO）', 'ポータルサイト（HOME\'S）',
  'ポータルサイト（athome）', 'ポータルサイト（Yahoo!不動産）', 'ポータルサイト（楽待）',
  'ポータルサイト（健美家）', 'ホームページ制作費', 'SEO費用', 'MEO費用',
  '動画制作費', '写真撮影費', '外注費', 'その他',
];

type Verdict = 'good' | 'improve' | 'danger' | 'stop' | 'watch' | 'nodata' | 'move';

function getVerdict(ad: AdEntry): { verdict: Verdict; label: string; text: string } {
  const totalInvestment = ad.cost;
  if (totalInvestment === 0) return { verdict: 'nodata', label: 'データ不足', text: 'コストが入力されていません。' };
  if (ad.inquiries === 0 && ad.clicks === 0) return { verdict: 'nodata', label: '判断できません', text: 'クリック数・問い合わせ数を入力してください。データが揃い次第AI判定を行います。' };

  const roi = ad.grossProfit > 0 ? (ad.grossProfit / totalInvestment) * 100 : 0;
  const cpi = ad.inquiries > 0 ? Math.round(totalInvestment / ad.inquiries) : 0;
  const ctr = ad.clicks > 0 ? (ad.inquiries / ad.clicks) * 100 : 0;

  if (roi >= 300 && ad.contracts > 0) {
    return {
      verdict: 'good',
      label: '効果が出ています',
      text: `広告費${totalInvestment.toLocaleString()}円に対して粗利${ad.grossProfit.toLocaleString()}円（ROI ${roi.toFixed(0)}%）。成約${ad.contracts}件を獲得しています。この媒体は継続候補です。同じ条件で予算を拡大することを検討してください。`,
    };
  }
  if (roi >= 100 && ad.inquiries > 0) {
    return {
      verdict: 'improve',
      label: '改善すれば継続可能です',
      text: `ROI ${roi.toFixed(0)}%と一定の効果は出ています。問い合わせ${ad.inquiries}件・来店${ad.visits}件。ただし成約率が低い場合は、遷移先の改善か商談フォローに問題がある可能性があります。来月の数字を見て判断してください。`,
    };
  }
  if (ad.clicks > 0 && ad.inquiries === 0) {
    return {
      verdict: 'danger',
      label: '早急に改善してください',
      text: `クリック${ad.clicks}件に対して問い合わせ0件です。広告費${totalInvestment.toLocaleString()}円が成果につながっていません。遷移先のページ・オファー内容・ターゲット設定を見直してください。1週間改善しても問い合わせが出ない場合は停止を検討してください。`,
    };
  }
  if (cpi > 100000 && ad.contracts === 0) {
    return {
      verdict: 'stop',
      label: '撤退または停止を検討してください',
      text: `1件あたりの問い合わせコストが${cpi.toLocaleString()}円と高く、成約がありません。この媒体での現在の設定・クリエイティブでは費用対効果が出ていません。改善が難しい場合は予算を他チャネルに移すことを検討してください。`,
    };
  }
  if (ctr < 1 && ad.clicks > 50) {
    return {
      verdict: 'improve',
      label: '改善した方が良い',
      text: `クリックからの問い合わせ転換率が${ctr.toFixed(2)}%と低い状態です。広告の入口（クリック）は取れていますが、遷移先での離脱が多い可能性があります。LP・LINE登録画面・オファー内容を改善してください。`,
    };
  }
  return {
    verdict: 'watch',
    label: '様子を見る',
    text: `問い合わせ${ad.inquiries}件。${cpi > 0 ? `1件あたり${cpi.toLocaleString()}円。` : ''}まだデータが少ない段階です。2〜4週間継続して数字を積み上げてから判断してください。`,
  };
}

const verdictStyle: Record<Verdict, { bg: string; text: string; icon: React.ReactNode }> = {
  good:    { bg: 'bg-green-50 border-green-200',   text: 'text-green-700',  icon: <TrendingUp size={14} /> },
  improve: { bg: 'bg-amber-50 border-amber-200',   text: 'text-amber-700',  icon: <TrendingDown size={14} /> },
  danger:  { bg: 'bg-red-50 border-red-200',       text: 'text-red-700',    icon: <AlertTriangle size={14} /> },
  stop:    { bg: 'bg-red-100 border-red-300',      text: 'text-red-800',    icon: <XCircle size={14} /> },
  watch:   { bg: 'bg-slate-50 border-slate-200',   text: 'text-slate-600',  icon: <Clock size={14} /> },
  nodata:  { bg: 'bg-slate-50 border-slate-200',   text: 'text-slate-500',  icon: <Clock size={14} /> },
  move:    { bg: 'bg-orange-50 border-orange-200', text: 'text-orange-700', icon: <TrendingDown size={14} /> },
};

const emptyForm = (): Omit<AdEntry, 'id' | 'createdAt'> => ({
  channel: '', campaign: '', cost: 0, startDate: '', endDate: '',
  purpose: '', target: '', destination: '',
  clicks: 0, inquiries: 0, visits: 0, contracts: 0,
  revenue: 0, grossProfit: 0, notes: '',
});

import React from 'react';

export default function AdBudget({ state, onUpdate }: Props) {
  const [view, setView] = useState<View>('overview');
  const [form, setForm] = useState(emptyForm());
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [periodMode, setPeriodMode] = useState<'all' | 'custom'>('all');

  const allEntries = state.adEntries || [];

  const adEntries = periodMode === 'custom' && (filterFrom || filterTo)
    ? allEntries.filter(a => {
        const date = a.startDate || a.createdAt || '';
        if (filterFrom && date < filterFrom) return false;
        if (filterTo && a.endDate && a.endDate > filterTo) return false;
        if (filterTo && !a.endDate && date > filterTo) return false;
        return true;
      })
    : allEntries;

  const setF = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const totalCost = adEntries.reduce((s, a) => s + a.cost, 0);
  const totalInquiries = adEntries.reduce((s, a) => s + a.inquiries, 0);
  const totalVisits = adEntries.reduce((s, a) => s + a.visits, 0);
  const totalContracts = adEntries.reduce((s, a) => s + a.contracts, 0);
  const totalProfit = adEntries.reduce((s, a) => s + a.grossProfit, 0);
  const avgROI = totalCost > 0 && totalProfit > 0 ? Math.round((totalProfit / totalCost) * 100) : 0;

  const sorted = [...adEntries].sort((a, b) => {
    const roiA = a.cost > 0 ? a.grossProfit / a.cost : 0;
    const roiB = b.cost > 0 ? b.grossProfit / b.cost : 0;
    return roiB - roiA;
  });
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];

  const handleAdd = () => {
    const entry: AdEntry = { ...form, id: `ad${Date.now()}`, createdAt: new Date().toISOString().slice(0, 10) };
    onUpdate({ adEntries: [...adEntries, entry] });
    setForm(emptyForm());
    setView('overview');
  };

  if (view === 'add') {
    const totalCostCalc = (Number(form.cost) || 0);
    const roiCalc = totalCostCalc > 0 && form.grossProfit > 0 ? Math.round((form.grossProfit / totalCostCalc) * 100) : 0;
    return (
      <div className="max-w-2xl space-y-6">
        <button onClick={() => setView('overview')} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
          <ArrowLeft size={14} /> 戻る
        </button>
        <h1 className="text-xl font-bold text-slate-900">広告費を登録</h1>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <F label="チャネル *">
            <select value={form.channel} onChange={e => setF('channel', e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">選択してください</option>
              {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </F>
          <F label="キャンペーン名">
            <I value={form.campaign} onChange={v => setF('campaign', v)} placeholder="例：2024年6月 相続リード獲得" />
          </F>
          <div className="grid grid-cols-3 gap-3">
            <F label="広告費（円）*"><I value={form.cost || ''} onChange={v => setF('cost', Number(v))} type="number" placeholder="50000" /></F>
            <F label="開始日"><I value={form.startDate} onChange={v => setF('startDate', v)} type="date" /></F>
            <F label="終了日"><I value={form.endDate} onChange={v => setF('endDate', v)} type="date" /></F>
          </div>
          <F label="目的"><I value={form.purpose} onChange={v => setF('purpose', v)} placeholder="例：LINE登録・問い合わせ獲得" /></F>
          <div className="grid grid-cols-2 gap-3">
            <F label="ターゲット"><I value={form.target} onChange={v => setF('target', v)} placeholder="例：50〜65歳・相続関心層" /></F>
            <F label="遷移先"><I value={form.destination} onChange={v => setF('destination', v)} placeholder="例：公式LINE登録ページ" /></F>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">成果（配信後に入力）</p>
            <div className="grid grid-cols-2 gap-3">
              <F label="クリック数"><I value={form.clicks || ''} onChange={v => setF('clicks', Number(v))} type="number" placeholder="0" /></F>
              <F label="問い合わせ数"><I value={form.inquiries || ''} onChange={v => setF('inquiries', Number(v))} type="number" placeholder="0" /></F>
              <F label="来店数"><I value={form.visits || ''} onChange={v => setF('visits', Number(v))} type="number" placeholder="0" /></F>
              <F label="成約数"><I value={form.contracts || ''} onChange={v => setF('contracts', Number(v))} type="number" placeholder="0" /></F>
              <F label="売上（円）"><I value={form.revenue || ''} onChange={v => setF('revenue', Number(v))} type="number" placeholder="0" /></F>
              <F label="粗利（円）"><I value={form.grossProfit || ''} onChange={v => setF('grossProfit', Number(v))} type="number" placeholder="0" /></F>
            </div>
            {roiCalc > 0 && (
              <div className="mt-3 bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                <span className="text-xs text-green-600">広告費回収率（ROI）</span>
                <div className="text-2xl font-bold text-green-700">{roiCalc}%</div>
              </div>
            )}
          </div>

          <F label="備考">
            <textarea value={form.notes} onChange={e => setF('notes', e.target.value)} rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </F>

          <button onClick={handleAdd} disabled={!form.channel || !form.cost}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold py-3 rounded-xl text-sm">
            登録する
          </button>
        </div>
      </div>
    );
  }

  // Overview
  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">広告費・ROI管理</h1>
          <p className="text-sm text-slate-500 mt-1">各チャネルの広告費と成果を記録し、費用対効果をAIが判定します。</p>
        </div>
        <button onClick={() => setView('add')}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl">
          <Plus size={15} /> 広告費を登録
        </button>
      </div>

      {/* Period filter */}
      {allEntries.length > 0 && (
        <div className="rounded-xl p-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>分析期間</span>
            <button onClick={() => setPeriodMode('all')}
              className={`text-xs px-3 py-1.5 rounded-lg ${periodMode === 'all' ? 'bg-blue-600 text-white' : ''}`}
              style={periodMode !== 'all' ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' } : {}}>
              全期間
            </button>
            <button onClick={() => setPeriodMode('custom')}
              className={`text-xs px-3 py-1.5 rounded-lg ${periodMode === 'custom' ? 'bg-blue-600 text-white' : ''}`}
              style={periodMode !== 'custom' ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' } : {}}>
              期間を指定
            </button>
            {periodMode === 'custom' && (
              <>
                <input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)}
                  className="text-xs px-2 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>〜</span>
                <input type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)}
                  className="text-xs px-2 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }} />
              </>
            )}
            {periodMode === 'custom' && adEntries.length < allEntries.length && (
              <span className="text-xs text-blue-400">{adEntries.length}件表示中（全{allEntries.length}件）</span>
            )}
          </div>
        </div>
      )}

      {/* Summary */}
      {adEntries.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <SummaryCard label="今月の総広告費" value={`¥${totalCost.toLocaleString()}`} />
            <SummaryCard label="総問い合わせ数" value={`${totalInquiries}件`} />
            <SummaryCard label="総成約数" value={`${totalContracts}件`} sub={`来店${totalVisits}件`} />
            <SummaryCard label="広告費回収率（ROI）" value={`${avgROI}%`} highlight={avgROI >= 200} />
          </div>

          {totalInquiries > 0 && (
            <div className="grid grid-cols-3 gap-3">
              <SummaryCard label="問い合わせ単価" value={`¥${Math.round(totalCost / totalInquiries).toLocaleString()}`} />
              <SummaryCard label="来店単価" value={totalVisits > 0 ? `¥${Math.round(totalCost / totalVisits).toLocaleString()}` : '—'} />
              <SummaryCard label="成約単価" value={totalContracts > 0 ? `¥${Math.round(totalCost / totalContracts).toLocaleString()}` : '—'} />
            </div>
          )}

          {/* Best / Worst */}
          {adEntries.length >= 2 && (
            <div className="grid grid-cols-2 gap-4">
              {best && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-2">最も費用対効果が高い</p>
                  <p className="font-bold text-slate-900 text-sm">{best.channel}</p>
                  <p className="text-xs text-slate-500">{best.campaign}</p>
                  <p className="text-sm text-green-700 font-semibold mt-1">
                    ROI {best.cost > 0 ? Math.round(best.grossProfit / best.cost * 100) : 0}%
                    / 問い合わせ {best.inquiries}件
                  </p>
                </div>
              )}
              {worst && worst.id !== best?.id && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-2">費用対効果の改善が必要</p>
                  <p className="font-bold text-slate-900 text-sm">{worst.channel}</p>
                  <p className="text-xs text-slate-500">{worst.campaign}</p>
                  <p className="text-sm text-red-700 font-semibold mt-1">
                    ROI {worst.cost > 0 ? Math.round(worst.grossProfit / worst.cost * 100) : 0}%
                    / 問い合わせ {worst.inquiries}件
                  </p>
                </div>
              )}
            </div>
          )}

          {/* AI total summary */}
          {adEntries.length >= 2 && (
            <div className="bg-slate-900 rounded-xl p-5 text-white">
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-3">AI総合分析</p>
              <p className="text-sm text-slate-200 leading-relaxed">
                今月の総広告費は{totalCost.toLocaleString()}円です。
                {totalInquiries > 0 && ` 問い合わせ${totalInquiries}件・成約${totalContracts}件・粗利${totalProfit.toLocaleString()}円。広告費回収率は${avgROI}%です。`}
                {best && ` 最も費用対効果が高いのは「${best.channel}」です（ROI ${best.cost > 0 ? Math.round(best.grossProfit / best.cost * 100) : 0}%）。`}
                {worst && worst.id !== best?.id && worst.grossProfit <= 0 && ` 一方で「${worst.channel}」は成果が出ていません。遷移先・クリエイティブの改善、または予算の移動を検討してください。`}
              </p>
            </div>
          )}
        </>
      )}

      {/* Channel list */}
      {adEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <p className="text-slate-500 font-medium">広告費がまだ登録されていません</p>
          <p className="text-slate-400 text-sm mt-1 mb-4">各チャネルの広告費と成果を登録すると、AIが費用対効果を判定します</p>
          <button onClick={() => setView('add')} className="bg-blue-600 text-white text-sm px-6 py-2.5 rounded-xl hover:bg-blue-700">
            最初の広告費を登録
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-600">チャネル別 詳細</p>
          {adEntries.map(ad => {
            const { verdict, label, text } = getVerdict(ad);
            const vs = verdictStyle[verdict];
            const roi = ad.cost > 0 ? Math.round(ad.grossProfit / ad.cost * 100) : 0;
            const cpi = ad.inquiries > 0 ? Math.round(ad.cost / ad.inquiries) : 0;
            return (
              <div key={ad.id} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm">{ad.channel}</h3>
                    <p className="text-xs text-slate-400">{ad.campaign} / {ad.startDate}{ad.endDate ? ` 〜 ${ad.endDate}` : ''}</p>
                  </div>
                  <span className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg border ${vs.bg} ${vs.text}`}>
                    {vs.icon} {label}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 mb-3">
                  <MiniStat label="広告費" value={`¥${ad.cost.toLocaleString()}`} />
                  <MiniStat label="問い合わせ" value={`${ad.inquiries}件`} />
                  <MiniStat label="成約" value={`${ad.contracts}件`} />
                  <MiniStat label="ROI" value={roi > 0 ? `${roi}%` : '—'} good={roi >= 200} bad={roi === 0 && ad.inquiries === 0 && ad.clicks > 0} />
                </div>

                {cpi > 0 && (
                  <div className="flex gap-4 mb-3 text-xs text-slate-400">
                    <span>クリック単価 {ad.clicks > 0 ? `¥${Math.round(ad.cost / ad.clicks).toLocaleString()}` : '—'}</span>
                    <span>問い合わせ単価 ¥{cpi.toLocaleString()}</span>
                    {ad.contracts > 0 && <span>成約単価 ¥{Math.round(ad.cost / ad.contracts).toLocaleString()}</span>}
                  </div>
                )}

                <div className={`rounded-lg p-3 text-xs border ${vs.bg}`}>
                  <span className={`font-semibold ${vs.text}`}>AI判定: </span>
                  <span className="text-slate-600">{text}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 block mb-1">{label}</label>
      {children}
    </div>
  );
}
function I({ value, onChange, placeholder, type = 'text' }: { value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />;
}
function SummaryCard({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-4 border ${highlight ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200'}`}>
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className={`text-xl font-bold ${highlight ? 'text-green-700' : 'text-slate-900'}`}>{value}</div>
      {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}
function MiniStat({ label, value, good, bad }: { label: string; value: string; good?: boolean; bad?: boolean }) {
  return (
    <div className="bg-slate-50 rounded-lg p-2.5 text-center">
      <div className="text-xs text-slate-400 mb-0.5">{label}</div>
      <div className={`text-sm font-bold ${good ? 'text-green-700' : bad ? 'text-red-600' : 'text-slate-900'}`}>{value}</div>
    </div>
  );
}
