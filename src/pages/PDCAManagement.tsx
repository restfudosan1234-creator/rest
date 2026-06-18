import { useState } from 'react';
import type { AppState, PDCAItem } from '../types';
import { Plus, ChevronRight, ChevronLeft, CheckCircle, TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react';

interface Props { state: AppState; onUpdate: (update: Partial<AppState>) => void; }

const CHANNELS = ['Instagram', 'YouTube', 'TikTok', 'X（旧Twitter）', 'Facebook', 'Threads', '公式LINE', 'ホームページ', 'SUUMO', 'HOME\'S', 'athome', 'チラシ', 'Google口コミ', 'その他'];

const CHECK_TIMINGS = ['1週間後', '2週間後', '1ヶ月後', '2ヶ月後', '3ヶ月後'];

const STATUS_LABELS: Record<string, string> = {
  plan: '改善前（準備中）',
  doing: '改善中',
  check: '結果確認待ち',
  action: '結果判明',
  done: '完了',
};

const STATUS_COLORS: Record<string, string> = {
  plan: 'text-blue-400 bg-blue-900/30',
  doing: 'text-orange-400 bg-orange-900/30',
  check: 'text-yellow-400 bg-yellow-900/30',
  action: 'text-green-400 bg-green-900/30',
  done: 'text-slate-400 bg-slate-800',
};

function getJudgment(item: PDCAItem): { label: string; color: string; detail: string; next: string } {
  if (item.checkValue === undefined) {
    return { label: '確認待ち', color: 'text-slate-400', detail: '', next: '' };
  }
  const before = item.planBefore;
  const after = item.checkValue;
  const target = item.planTarget;
  const diff = after - before;
  const pct = before > 0 ? Math.round((diff / before) * 100) : 0;

  if (after >= target) {
    return {
      label: '目標達成',
      color: 'text-green-400',
      detail: `${item.planMetric}が${before}→${after}（+${pct}%）に改善し、目標${target}を達成しました。`,
      next: 'この改善を維持しながら次の課題に取り組んでください。',
    };
  }
  if (diff > 0) {
    const gap = target - after;
    return {
      label: '改善傾向あり（目標未達）',
      color: 'text-yellow-400',
      detail: `${item.planMetric}は${before}→${after}（+${pct}%）と改善していますが、目標${target}まであと${gap}足りません。`,
      next: `方向性は正しいです。あと${gap}上げるために何を追加できるか考えてください。`,
    };
  }
  if (diff === 0) {
    return {
      label: '変化なし',
      color: 'text-slate-400',
      detail: `${item.planMetric}は${before}→${after}で変わっていません。改善の効果が出ていません。`,
      next: '今回の改善内容を見直し、別のアプローチを試してください。',
    };
  }
  return {
    label: '悪化',
    color: 'text-red-400',
    detail: `${item.planMetric}が${before}→${after}（${pct}%）に悪化しました。今回の改善は逆効果でした。`,
    next: '今回の変更を元に戻し、原因を分析してから別の方法を試してください。',
  };
}

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

interface NewItemForm {
  channel: string;
  problem: string;
  improvement: string;
  metricName: string;
  beforeValue: string;
  doDate: string;
  checkTiming: string;
  successCriteria: string;
  targetValue: string;
}

const EMPTY_FORM: NewItemForm = {
  channel: '',
  problem: '',
  improvement: '',
  metricName: '',
  beforeValue: '',
  doDate: '',
  checkTiming: '2週間後',
  successCriteria: '',
  targetValue: '',
};

export default function PDCAManagement({ state, onUpdate }: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<NewItemForm>(EMPTY_FORM);
  const [checkInputId, setCheckInputId] = useState<string | null>(null);
  const [checkVal, setCheckVal] = useState('');

  const set = (k: keyof NewItemForm, v: string) => setForm(prev => ({ ...prev, [k]: v }));

  const canGoNext = (): boolean => {
    if (step === 1) return form.channel !== '';
    if (step === 2) return form.problem.trim() !== '';
    if (step === 3) return form.improvement.trim() !== '';
    if (step === 4) return form.metricName.trim() !== '' && form.beforeValue !== '' && !isNaN(Number(form.beforeValue));
    if (step === 5) return form.doDate !== '';
    if (step === 6) return form.checkTiming !== '';
    if (step === 7) return form.successCriteria.trim() !== '' && form.targetValue !== '' && !isNaN(Number(form.targetValue));
    return true;
  };

  const handleAdd = () => {
    const item: PDCAItem = {
      id: `pdca${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      channel: form.channel,
      plan: form.problem,
      planMetric: form.metricName,
      planBefore: Number(form.beforeValue),
      planTarget: Number(form.targetValue),
      do: form.improvement,
      doDate: form.doDate,
      status: 'doing',
      actionNote: `確認タイミング: ${form.checkTiming} / 成功基準: ${form.successCriteria}`,
    };
    onUpdate({ pdcaItems: [...state.pdcaItems, item] });
    setShowAdd(false);
    setForm(EMPTY_FORM);
    setStep(1);
  };

  const saveCheck = (id: string) => {
    const val = parseFloat(checkVal);
    if (isNaN(val)) return;
    const item = state.pdcaItems.find(i => i.id === id);
    if (!item) return;
    let action: PDCAItem['action'] = val >= item.planTarget ? 'continue' : val > item.planBefore ? 'watch' : 'switch';
    onUpdate({
      pdcaItems: state.pdcaItems.map(i => i.id === id
        ? { ...i, checkValue: val, checkDate: new Date().toISOString().slice(0, 10), action, status: 'action' }
        : i),
    });
    setCheckInputId(null);
    setCheckVal('');
  };

  const deleteItem = (id: string) => {
    if (!window.confirm('この記録を削除しますか？')) return;
    onUpdate({ pdcaItems: state.pdcaItems.filter(i => i.id !== id) });
  };

  const active = state.pdcaItems.filter(i => i.status !== 'done');
  const done = state.pdcaItems.filter(i => i.status === 'done');

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="rounded-xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold" style={{ color: 'var(--text)' }}>改善サイクル管理</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              「改善した → 数字が変わったか確認する → 続けるか変えるか判断する」をひとつひとつ記録します
            </p>
          </div>
          <button
            onClick={() => { setShowAdd(true); setStep(1); setForm(EMPTY_FORM); }}
            className="flex-shrink-0 flex items-center gap-1.5 text-sm font-semibold text-white px-4 py-2 rounded-lg"
            style={{ background: 'var(--accent)' }}
          >
            <Plus size={15} /> 改善を記録する
          </button>
        </div>
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[
            { label: '進行中', value: active.length, color: 'text-blue-400' },
            { label: '目標達成', value: state.pdcaItems.filter(i => i.action === 'continue' && i.checkValue !== undefined && i.checkValue >= i.planTarget).length, color: 'text-green-400' },
            { label: '要見直し', value: state.pdcaItems.filter(i => i.action === 'switch').length, color: 'text-red-400' },
          ].map(s => (
            <div key={s.label} className="text-center rounded-lg p-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Active items */}
      {active.length === 0 && done.length === 0 && (
        <div className="text-center py-12 rounded-xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>まだ改善記録がありません</p>
          <button
            onClick={() => { setShowAdd(true); setStep(1); setForm(EMPTY_FORM); }}
            className="mt-3 text-sm px-4 py-2 rounded-lg text-white"
            style={{ background: 'var(--accent)' }}
          >
            最初の改善を記録する
          </button>
        </div>
      )}

      {active.map(item => {
        const j = getJudgment(item);
        return (
          <div key={item.id} className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            {/* Card header */}
            <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{item.channel}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[item.status]}`}>{STATUS_LABELS[item.status]}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.createdAt}</span>
                <button onClick={() => deleteItem(item.id)} className="text-xs px-2 py-0.5 rounded" style={{ color: 'var(--text-muted)' }}>削除</button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Problem / Improvement */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg p-3" style={{ background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)' }}>
                  <div className="text-xs font-bold text-blue-400 mb-1">今の問題</div>
                  <p className="text-sm" style={{ color: 'var(--text)' }}>{item.plan}</p>
                </div>
                <div className="rounded-lg p-3" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
                  <div className="text-xs font-bold text-amber-400 mb-1">今回やる改善</div>
                  <p className="text-sm" style={{ color: 'var(--text)' }}>{item.do}</p>
                  {item.doDate && <p className="text-xs text-amber-500 mt-1">実施日: {item.doDate}</p>}
                </div>
              </div>

              {/* Before / After comparison */}
              <div className="rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}>
                <div className="text-xs font-bold mb-3" style={{ color: 'var(--text-muted)' }}>数字の変化 — {item.planMetric}</div>
                <div className="flex items-center gap-4">
                  {/* Before */}
                  <div className="text-center">
                    <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>改善前</div>
                    <div className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{item.planBefore}</div>
                  </div>
                  {/* Arrow */}
                  <div className="flex-1 flex flex-col items-center gap-1">
                    <ChevronRight size={20} style={{ color: 'var(--text-muted)' }} />
                  </div>
                  {/* After */}
                  <div className="text-center">
                    <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>改善後</div>
                    {item.checkValue !== undefined ? (
                      <div className={`text-2xl font-bold ${j.color}`}>{item.checkValue}</div>
                    ) : (
                      <div className="text-2xl font-bold" style={{ color: 'var(--text-muted)' }}>?</div>
                    )}
                  </div>
                  {/* Arrow */}
                  <div className="flex-1 flex flex-col items-center gap-1">
                    <ChevronRight size={20} style={{ color: 'var(--text-muted)' }} />
                  </div>
                  {/* Target */}
                  <div className="text-center">
                    <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>目標</div>
                    <div className="text-2xl font-bold text-green-400">{item.planTarget}</div>
                  </div>
                </div>

                {/* Change indicator */}
                {item.checkValue !== undefined && (
                  <div className="mt-3 flex items-center gap-2">
                    {item.checkValue > item.planBefore ? (
                      <TrendingUp size={16} className="text-green-400" />
                    ) : item.checkValue < item.planBefore ? (
                      <TrendingDown size={16} className="text-red-400" />
                    ) : (
                      <Minus size={16} className="text-slate-400" />
                    )}
                    <span className={`text-sm font-semibold ${j.color}`}>{j.label}</span>
                  </div>
                )}
              </div>

              {/* AI Judgment */}
              {item.checkValue !== undefined && j.detail && (
                <div className="rounded-lg p-4 space-y-2" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)' }}>
                  <div className="text-xs font-bold text-blue-400">AI判定</div>
                  <p className="text-sm" style={{ color: 'var(--text)' }}>{j.detail}</p>
                  {j.next && (
                    <div className="flex items-start gap-2 mt-2 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                      <AlertTriangle size={14} className="text-amber-400 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-amber-300">{j.next}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Additional notes (check timing / success criteria) */}
              {item.actionNote && (
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.actionNote}</div>
              )}

              {/* Enter result */}
              {item.status !== 'action' && item.status !== 'done' && (
                <div className="pt-1">
                  {checkInputId === item.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{item.planMetric}（改善後）:</span>
                      <input
                        type="number"
                        value={checkVal}
                        onChange={e => setCheckVal(e.target.value)}
                        className="w-24 rounded-lg px-3 py-1.5 text-sm"
                        style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid var(--border)', color: 'var(--text)' }}
                        placeholder="数値"
                        autoFocus
                      />
                      <button onClick={() => saveCheck(item.id)} className="text-sm px-3 py-1.5 rounded-lg text-white" style={{ background: 'var(--accent)' }}>
                        保存
                      </button>
                      <button onClick={() => { setCheckInputId(null); setCheckVal(''); }} className="text-sm px-3 py-1.5 rounded-lg" style={{ color: 'var(--text-muted)' }}>
                        キャンセル
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setCheckInputId(item.id); setCheckVal(''); }}
                      className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg"
                      style={{ background: 'rgba(37,99,235,0.2)', color: '#60a5fa', border: '1px solid rgba(37,99,235,0.3)' }}
                    >
                      <CheckCircle size={14} /> 改善後の数字を入力する
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Done items (collapsed) */}
      {done.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <span className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>完了した改善 ({done.length}件)</span>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {done.map(item => {
              const j = getJudgment(item);
              return (
                <div key={item.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <span className="text-sm" style={{ color: 'var(--text)' }}>{item.channel} — {item.planMetric}</span>
                    <span className={`ml-2 text-xs font-semibold ${j.color}`}>{j.label}</span>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.createdAt}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step-by-step Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl overflow-hidden" style={{ background: 'var(--navy-mid)', border: '1px solid var(--border)' }}>
            {/* Progress */}
            <div className="px-6 pt-5 pb-3">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-base font-bold" style={{ color: 'var(--text)' }}>改善を記録する</h3>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{step} / 7</span>
              </div>
              <div className="flex gap-1 mt-2">
                {([1,2,3,4,5,6,7] as Step[]).map(n => (
                  <div key={n} className={`h-1 flex-1 rounded-full transition-colors ${n <= step ? 'bg-blue-500' : ''}`} style={{ background: n <= step ? undefined : 'rgba(255,255,255,0.1)' }} />
                ))}
              </div>
            </div>

            {/* Step content */}
            <div className="px-6 pb-4 min-h-44">
              {step === 1 && (
                <StepWrap label="どのチャネルの改善ですか？" hint="Instagramやホームページなど、今回改善するものを選んでください">
                  <div className="grid grid-cols-2 gap-2">
                    {CHANNELS.map(ch => (
                      <button
                        key={ch}
                        onClick={() => set('channel', ch)}
                        className={`text-sm px-3 py-2 rounded-lg text-left transition-colors ${form.channel === ch ? 'bg-blue-600 text-white' : ''}`}
                        style={form.channel !== ch ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text)' } : {}}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </StepWrap>
              )}

              {step === 2 && (
                <StepWrap label="今の問題は何ですか？" hint="「問い合わせが少ない」「動画を見てもらえない」など、困っていることを書いてください">
                  <textarea
                    value={form.problem}
                    onChange={e => set('problem', e.target.value)}
                    rows={4}
                    className="w-full rounded-lg px-3 py-2 text-sm resize-none"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}
                    placeholder="例：Instagramの投稿を見ても問い合わせに繋がっていない"
                    autoFocus
                  />
                </StepWrap>
              )}

              {step === 3 && (
                <StepWrap label="今回やる改善は何ですか？" hint="具体的に何を変えるかを書いてください">
                  <textarea
                    value={form.improvement}
                    onChange={e => set('improvement', e.target.value)}
                    rows={4}
                    className="w-full rounded-lg px-3 py-2 text-sm resize-none"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}
                    placeholder="例：プロフィール文に「無料査定受付中」と連絡先を追加する"
                    autoFocus
                  />
                </StepWrap>
              )}

              {step === 4 && (
                <StepWrap label="改善前の数字を入れてください" hint="変化を確認するために、今の数字を記録しておきます">
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>何の数字を見る？（指標名）</label>
                      <input
                        type="text"
                        value={form.metricName}
                        onChange={e => set('metricName', e.target.value)}
                        className="w-full rounded-lg px-3 py-2 text-sm"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}
                        placeholder="例：プロフィールへの訪問数、問い合わせ数"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>今の数字（改善前）</label>
                      <input
                        type="number"
                        value={form.beforeValue}
                        onChange={e => set('beforeValue', e.target.value)}
                        className="w-full rounded-lg px-3 py-2 text-sm"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}
                        placeholder="例：3"
                      />
                    </div>
                  </div>
                </StepWrap>
              )}

              {step === 5 && (
                <StepWrap label="改善するのはいつ？" hint="今日やるなら今日の日付を入れてください">
                  <input
                    type="date"
                    value={form.doDate}
                    onChange={e => set('doDate', e.target.value)}
                    className="w-full rounded-lg px-3 py-2 text-sm"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}
                    autoFocus
                  />
                </StepWrap>
              )}

              {step === 6 && (
                <StepWrap label="結果はいつ確認しますか？" hint="改善してから数字を見るまでの期間を選んでください">
                  <div className="space-y-2">
                    {CHECK_TIMINGS.map(t => (
                      <button
                        key={t}
                        onClick={() => set('checkTiming', t)}
                        className={`w-full text-sm px-4 py-2.5 rounded-lg text-left transition-colors ${form.checkTiming === t ? 'bg-blue-600 text-white' : ''}`}
                        style={form.checkTiming !== t ? { background: 'rgba(255,255,255,0.06)', color: 'var(--text)' } : {}}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </StepWrap>
              )}

              {step === 7 && (
                <StepWrap label="どの数字になったら成功？" hint="目標を具体的な数字で決めておくと、後で判断しやすくなります">
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>成功の基準（一言で）</label>
                      <input
                        type="text"
                        value={form.successCriteria}
                        onChange={e => set('successCriteria', e.target.value)}
                        className="w-full rounded-lg px-3 py-2 text-sm"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}
                        placeholder="例：問い合わせが週2件以上になる"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>目標の数字（{form.metricName || '指標'}）</label>
                      <div className="flex items-center gap-2">
                        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>改善前: <strong style={{ color: 'var(--text)' }}>{form.beforeValue || '?'}</strong> →</span>
                        <input
                          type="number"
                          value={form.targetValue}
                          onChange={e => set('targetValue', e.target.value)}
                          className="flex-1 rounded-lg px-3 py-2 text-sm"
                          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}
                          placeholder="目標値"
                        />
                      </div>
                    </div>
                  </div>
                </StepWrap>
              )}
            </div>

            {/* Navigation */}
            <div className="px-6 pb-5 flex items-center gap-2">
              <button
                onClick={() => {
                  if (step === 1) { setShowAdd(false); }
                  else setStep(s => (s - 1) as Step);
                }}
                className="flex items-center gap-1 text-sm px-4 py-2 rounded-lg"
                style={{ color: 'var(--text-muted)', background: 'rgba(255,255,255,0.06)' }}
              >
                <ChevronLeft size={14} /> {step === 1 ? 'キャンセル' : '戻る'}
              </button>
              <div className="flex-1" />
              {step < 7 ? (
                <button
                  onClick={() => setStep(s => (s + 1) as Step)}
                  disabled={!canGoNext()}
                  className="flex items-center gap-1 text-sm px-5 py-2 rounded-lg font-semibold text-white disabled:opacity-40"
                  style={{ background: 'var(--accent)' }}
                >
                  次へ <ChevronRight size={14} />
                </button>
              ) : (
                <button
                  onClick={handleAdd}
                  disabled={!canGoNext()}
                  className="flex items-center gap-1 text-sm px-5 py-2 rounded-lg font-semibold text-white disabled:opacity-40"
                  style={{ background: '#16a34a' }}
                >
                  <CheckCircle size={14} /> 記録する
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StepWrap({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="text-base font-semibold" style={{ color: 'var(--text)' }}>{label}</p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{hint}</p>
      </div>
      {children}
    </div>
  );
}
