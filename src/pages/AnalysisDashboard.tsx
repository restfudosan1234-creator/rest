import { useState, useCallback } from 'react';
import {
  Play, RefreshCw, AlertTriangle, CheckCircle2, AlertCircle,
  ChevronDown, ChevronUp, Calendar, Clock, Plus, BarChart2,
  TrendingDown, Info
} from 'lucide-react';
import type { AppState, ChannelAnalysisResult, AnalysisIssue, AnalysisSchedule } from '../types';
import { analyzeAllChannels, type AllAnalysisResult } from '../utils/analysisEngine';

interface Props {
  state: AppState;
  onUpdate: (u: Partial<AppState>) => void;
  onNavigate: (page: string) => void;
}

// ── 重要度バッジ ──────────────────────────────────────────────────
function SeverityBadge({ s }: { s: AnalysisIssue['severity'] }) {
  const map = {
    critical: { label: '重大', bg: 'rgba(239,68,68,0.15)', color: '#f87171', border: 'rgba(239,68,68,0.3)' },
    high:     { label: '高',   bg: 'rgba(251,146,60,0.15)', color: '#fb923c', border: 'rgba(251,146,60,0.3)' },
    medium:   { label: '中',   bg: 'rgba(250,204,21,0.15)', color: '#facc15', border: 'rgba(250,204,21,0.3)' },
    low:      { label: '低',   bg: 'rgba(148,163,184,0.12)', color: '#94a3b8', border: 'rgba(148,163,184,0.2)' },
  };
  const c = map[s];
  return (
    <span className="text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0"
      style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}` }}>
      {c.label}
    </span>
  );
}

// ── 分析レベルバー ────────────────────────────────────────────────
function LevelBar({ level }: { level: number }) {
  const labels = ['未登録', 'URL登録', '数値入力', '詳細データ', 'API連携', '完全連携'];
  const colors = ['#475569', '#3b82f6', '#3b82f6', '#10b981', '#10b981', '#10b981'];
  return (
    <div>
      <div className="flex gap-0.5">
        {[1,2,3,4,5].map(i => (
          <div key={i} className="h-1.5 flex-1 rounded-sm"
            style={{ background: i <= level ? colors[level] : 'rgba(255,255,255,0.1)' }} />
        ))}
      </div>
      <div className="text-xs mt-0.5" style={{ color: level >= 3 ? '#10b981' : level >= 1 ? '#60a5fa' : '#64748b' }}>
        Lv.{level} {labels[level]}
      </div>
    </div>
  );
}

// ── 精度バッジ ────────────────────────────────────────────────────
function AccuracyBadge({ acc }: { acc: string }) {
  const map: Record<string, { label: string; color: string }> = {
    high:   { label: '精度：高', color: '#10b981' },
    medium: { label: '精度：中', color: '#3b82f6' },
    low:    { label: '精度：低', color: '#f59e0b' },
    none:   { label: '判断不可', color: '#94a3b8' },
  };
  const c = map[acc] ?? map['none'];
  return (
    <span className="text-xs font-medium" style={{ color: c.color }}>{c.label}</span>
  );
}

// ── チャネル分析カード ────────────────────────────────────────────
function ChannelCard({
  result, onAddToPDCA,
}: {
  result: ChannelAnalysisResult;
  onAddToPDCA: (suggestion: ChannelAnalysisResult['pdcaSuggestions'][number]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const criticals = result.issues.filter(i => i.severity === 'critical');
  const highs = result.issues.filter(i => i.severity === 'high');
  const others = result.issues.filter(i => i.severity === 'medium' || i.severity === 'low');

  const headerColor = criticals.length > 0 ? 'var(--danger)'
    : highs.length > 0 ? '#f59e0b'
    : result.issues.length === 0 ? 'var(--success)' : 'var(--text)';

  return (
    <div className="rounded-xl border overflow-hidden" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
      {/* ヘッダー */}
      <button
        className="w-full flex items-start gap-3 px-4 py-3.5 text-left"
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{result.channelName}</span>
            <AccuracyBadge acc={result.accuracy} />
            {result.dataSource.map(d => (
              <span key={d} className="text-xs px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                {d}
              </span>
            ))}
          </div>
          <div className="mt-1.5 mb-1">
            <LevelBar level={result.level} />
          </div>
          <p className="text-xs mt-1" style={{ color: headerColor }}>{result.summary}</p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          {criticals.length > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171' }}>
              重大{criticals.length}件
            </span>
          )}
          {highs.length > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{ background: 'rgba(251,146,60,0.12)', color: '#fb923c' }}>
              高{highs.length}件
            </span>
          )}
          {result.issues.length === 0 && result.accuracy !== 'none' && (
            <span className="text-xs text-green-400">問題なし</span>
          )}
          {expanded ? <ChevronUp size={14} style={{ color: 'var(--text-muted)' }} />
            : <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />}
        </div>
      </button>

      {/* 詳細展開 */}
      {expanded && (
        <div className="border-t px-4 pb-4 space-y-4" style={{ borderColor: 'var(--border)' }}>

          {/* 良い点 */}
          {result.positives.length > 0 && (
            <div className="pt-3">
              <div className="text-xs font-bold mb-2 text-green-400">✓ 良い点</div>
              <div className="space-y-1">
                {result.positives.map((p, i) => (
                  <div key={i} className="text-xs flex items-start gap-1.5" style={{ color: 'var(--text)' }}>
                    <CheckCircle2 size={12} className="text-green-400 flex-shrink-0 mt-0.5" />
                    {p}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 課題一覧 */}
          {result.issues.length > 0 && (
            <div>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>⚠ 課題（{result.issues.length}件）</div>
              <div className="space-y-3">
                {[...criticals, ...highs, ...others].map((issue, i) => (
                  <div key={i} className="rounded-lg p-3 space-y-1.5"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2">
                      <SeverityBadge s={issue.severity} />
                      <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>{issue.title}</span>
                    </div>
                    <div className="text-xs rounded px-2 py-1" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)' }}>
                      📊 {issue.evidence}
                    </div>
                    {issue.metric && (
                      <div className="flex items-center gap-2 text-xs">
                        <span style={{ color: 'var(--text-muted)' }}>現状:</span>
                        <span className="font-bold" style={{ color: issue.severity === 'critical' ? 'var(--danger)' : '#f59e0b' }}>
                          {typeof issue.metric.current === 'number' ? issue.metric.current.toLocaleString() : issue.metric.current}{issue.metric.unit}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>目標:</span>
                        <span className="font-bold text-green-400">
                          {issue.metric.benchmark.toLocaleString()}{issue.metric.unit}以上
                        </span>
                      </div>
                    )}
                    <div className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>
                      💡 {issue.recommendation}
                    </div>
                    <div className="text-xs flex gap-4" style={{ color: 'var(--text-muted)' }}>
                      <span>✅ 成功基準: {issue.successCriteria}</span>
                      <span>📅 確認: {issue.checkAfterDays}日後</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ファネル */}
          {result.funnelSteps && result.funnelSteps.length > 1 && (
            <div>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>📊 ファネル</div>
              <div className="flex items-end gap-1 flex-wrap">
                {result.funnelSteps.map((step, i) => (
                  <div key={i} className="flex items-center gap-1">
                    {i > 0 && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>→</span>}
                    <div className="text-center px-2 py-1.5 rounded-lg min-w-[48px]"
                      style={{ background: step.isBottleneck ? 'rgba(239,68,68,0.12)' : 'var(--bg)', border: `1px solid ${step.isBottleneck ? 'rgba(239,68,68,0.3)' : 'var(--border)'}` }}>
                      <div className="text-xs font-bold" style={{ color: step.isBottleneck ? '#f87171' : 'var(--text)' }}>
                        {step.value.toLocaleString()}
                      </div>
                      {step.rate !== undefined && (
                        <div className="text-xs" style={{ color: step.isBottleneck ? '#f87171' : 'var(--text-muted)', fontSize: '10px' }}>
                          {step.rate.toFixed(1)}%
                        </div>
                      )}
                      <div className="text-xs" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>{step.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 不足データ */}
          {result.missingData.length > 0 && (
            <div className="rounded-lg px-3 py-2.5 space-y-1"
              style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)' }}>
              <div className="text-xs font-bold text-blue-400">📋 入力すると分析精度が上がる項目</div>
              {result.missingData.map((m, i) => (
                <div key={i} className="text-xs" style={{ color: 'var(--text-muted)' }}>• {m}</div>
              ))}
            </div>
          )}

          {/* PDCAタスク化 */}
          {result.pdcaSuggestions.length > 0 && (
            <div>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>🔁 PDCAタスクに追加</div>
              <div className="space-y-2">
                {result.pdcaSuggestions.map((s, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 rounded-lg px-3 py-2"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium" style={{ color: 'var(--text)' }}>{s.title}</div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {s.metric}: {s.before.toLocaleString()} → 目標{s.target.toLocaleString()} / {s.checkAfterDays}日後確認
                      </div>
                    </div>
                    <button
                      onClick={() => onAddToPDCA(s)}
                      className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg text-white flex-shrink-0"
                      style={{ background: 'var(--navy)' }}>
                      <Plus size={10} /> 追加
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── メインページ ─────────────────────────────────────────────────
export default function AnalysisDashboard({ state, onUpdate, onNavigate }: Props) {
  const [analysisResult, setAnalysisResult] = useState<AllAnalysisResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [schedule, setSchedule] = useState<AnalysisSchedule>(
    state.analysisSchedule ?? { frequency: 'weekly', dayOfWeek: 1 }
  );

  const runAnalysis = useCallback(() => {
    setIsRunning(true);
    // 分析はルールベースで同期処理、視覚的な演出のため100ms待つ
    setTimeout(() => {
      const result = analyzeAllChannels(state);
      setAnalysisResult(result);
      onUpdate({
        lastAnalysisResults: result.results,
        lastFullAnalysisAt: result.analyzedAt,
      });
      setIsRunning(false);
    }, 100);
  }, [state, onUpdate]);

  const handleAddToPDCA = useCallback((s: ChannelAnalysisResult['pdcaSuggestions'][number]) => {
    const now = new Date().toISOString().slice(0, 10);
    const checkDate = new Date(Date.now() + s.checkAfterDays * 86400000).toISOString().slice(0, 10);
    const newItem = {
      id: `pdca_${Date.now()}`,
      createdAt: now,
      channel: s.channel,
      plan: s.title,
      planMetric: s.metric,
      planBefore: s.before,
      planTarget: s.target,
      do: s.plan,
      doDate: now,
      checkDate,
      status: 'plan' as const,
    };
    onUpdate({ pdcaItems: [...(state.pdcaItems ?? []), newItem] });
  }, [state, onUpdate]);

  const saveSchedule = () => {
    onUpdate({ analysisSchedule: schedule });
    setShowSchedule(false);
  };

  // 既存の分析結果（AppStateから復元）
  const displayResult = analysisResult ?? (
    state.lastAnalysisResults && state.lastFullAnalysisAt
      ? {
          results: state.lastAnalysisResults,
          totalIssues: state.lastAnalysisResults.reduce((s, r) => s + r.issues.length, 0),
          criticalCount: state.lastAnalysisResults.reduce((s, r) => s + r.issues.filter(i => i.severity === 'critical').length, 0),
          highCount: state.lastAnalysisResults.reduce((s, r) => s + r.issues.filter(i => i.severity === 'high').length, 0),
          worstChannel: null,
          bestChannel: null,
          unanalyzedChannels: [],
          analyzedAt: state.lastFullAnalysisAt,
        } as AllAnalysisResult
      : null
  );

  const dayLabels = ['日', '月', '火', '水', '木', '金', '土'];

  return (
    <div className="max-w-4xl space-y-5">
      {/* ヘッダー */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>自走分析ダッシュボード</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            登録済みチャネルをまとめて分析し、課題と改善案を自動で出します
          </p>
          {state.lastFullAnalysisAt && (
            <p className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <Clock size={11} /> 最終分析: {new Date(state.lastFullAnalysisAt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowSchedule(s => !s)}
            className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--card)' }}>
            <Calendar size={13} /> スケジュール
          </button>
          <button
            onClick={runAnalysis}
            disabled={isRunning}
            className="flex items-center gap-2 text-sm px-5 py-2.5 rounded-lg text-white font-semibold disabled:opacity-60"
            style={{ background: isRunning ? '#374151' : 'var(--navy)' }}>
            {isRunning
              ? <><RefreshCw size={15} className="animate-spin" /> 分析中...</>
              : <><Play size={15} /> 全チャネルを分析する</>}
          </button>
        </div>
      </div>

      {/* スケジュール設定 */}
      {showSchedule && (
        <div className="rounded-xl border p-4 space-y-3" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>分析スケジュール設定</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold mb-1 block" style={{ color: 'var(--text)' }}>分析頻度</label>
              <select value={schedule.frequency}
                onChange={e => setSchedule(s => ({ ...s, frequency: e.target.value as AnalysisSchedule['frequency'] }))}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text)', background: 'var(--bg)' }}>
                <option value="daily">毎日</option>
                <option value="weekly">週1回</option>
                <option value="monthly">月1回</option>
                <option value="manual">手動のみ</option>
              </select>
            </div>
            {schedule.frequency === 'weekly' && (
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: 'var(--text)' }}>曜日</label>
                <div className="flex gap-1">
                  {dayLabels.map((d, i) => (
                    <button key={i}
                      onClick={() => setSchedule(s => ({ ...s, dayOfWeek: i }))}
                      className="flex-1 py-2 text-xs rounded-lg border transition-all"
                      style={{
                        background: schedule.dayOfWeek === i ? 'var(--navy)' : 'var(--bg)',
                        color: schedule.dayOfWeek === i ? 'white' : 'var(--text-muted)',
                        borderColor: schedule.dayOfWeek === i ? 'var(--navy)' : 'var(--border)',
                      }}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={saveSchedule}
              className="text-sm px-4 py-2 rounded-lg text-white"
              style={{ background: 'var(--navy)' }}>保存</button>
            <button onClick={() => setShowSchedule(false)}
              className="text-sm px-4 py-2 rounded-lg border"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>キャンセル</button>
          </div>
        </div>
      )}

      {/* 未実行状態 */}
      {!displayResult && !isRunning && (
        <div className="rounded-xl border p-10 text-center" style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <BarChart2 size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm font-medium mb-2" style={{ color: 'var(--text)' }}>まだ分析が実行されていません</p>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            「全チャネルを分析する」ボタンを押すと、登録済みチャネルの課題と改善案を自動で出します
          </p>
          <button onClick={runAnalysis}
            className="text-sm px-6 py-2.5 rounded-lg text-white font-semibold"
            style={{ background: 'var(--navy)' }}>
            <Play size={14} className="inline mr-1.5" />今すぐ分析する
          </button>
        </div>
      )}

      {/* 分析サマリー */}
      {displayResult && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: '分析チャネル数', value: displayResult.results.length, unit: '件', color: 'var(--text)' },
              { label: '重大課題', value: displayResult.criticalCount, unit: '件', color: displayResult.criticalCount > 0 ? 'var(--danger)' : 'var(--text)' },
              { label: '高優先課題', value: displayResult.highCount, unit: '件', color: displayResult.highCount > 0 ? '#f59e0b' : 'var(--text)' },
              { label: '分析対象外', value: displayResult.unanalyzedChannels.length, unit: '件', color: 'var(--text-muted)' },
            ].map(m => (
              <div key={m.label} className="rounded-xl p-4 text-center"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{m.label}</div>
                <div className="text-2xl font-bold" style={{ color: m.color }}>
                  {m.value}<span className="text-sm font-normal ml-0.5" style={{ color: 'var(--text-muted)' }}>{m.unit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* 最重要・最成果チャネル */}
          {(displayResult.worstChannel || displayResult.bestChannel) && (
            <div className="rounded-xl border p-4 space-y-2"
              style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>今すぐ対応すべきチャネル</div>
              <div className="flex gap-2 flex-wrap">
                {displayResult.worstChannel && (
                  <div className="flex items-start gap-1.5 rounded-lg px-3 py-2 text-xs flex-1 min-w-0"
                    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                    <TrendingDown size={13} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <div className="font-bold" style={{ color: 'var(--danger)' }}>最優先改善</div>
                      <div style={{ color: 'var(--text)' }}>{displayResult.worstChannel.channelName}</div>
                      <div style={{ color: 'var(--text-muted)' }}>{displayResult.worstChannel.summary}</div>
                    </div>
                  </div>
                )}
                {displayResult.bestChannel && displayResult.bestChannel !== displayResult.worstChannel && (
                  <div className="flex items-start gap-1.5 rounded-lg px-3 py-2 text-xs flex-1 min-w-0"
                    style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <CheckCircle2 size={13} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <div className="font-bold text-green-400">最成果チャネル</div>
                      <div style={{ color: 'var(--text)' }}>{displayResult.bestChannel.channelName}</div>
                      <div style={{ color: 'var(--text-muted)' }}>{displayResult.bestChannel.positives[0] ?? ''}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* チャネル別結果 */}
          <div>
            <div className="text-sm font-bold mb-3" style={{ color: 'var(--text)' }}>
              チャネル別分析結果（{displayResult.results.length}件）
            </div>
            <div className="space-y-3">
              {/* 重大・高優先を先に表示 */}
              {[
                ...displayResult.results.filter(r => r.issues.some(i => i.severity === 'critical')),
                ...displayResult.results.filter(r => !r.issues.some(i => i.severity === 'critical') && r.issues.some(i => i.severity === 'high')),
                ...displayResult.results.filter(r => !r.issues.some(i => i.severity === 'critical' || i.severity === 'high')),
              ].map(result => (
                <ChannelCard key={result.channelId} result={result} onAddToPDCA={handleAddToPDCA} />
              ))}
            </div>
          </div>

          {/* 分析対象外 */}
          {displayResult.unanalyzedChannels.length > 0 && (
            <div className="rounded-xl border p-4"
              style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <Info size={13} /> 分析対象外のチャネル
              </div>
              <div className="space-y-1">
                {displayResult.unanalyzedChannels.map((ch, i) => (
                  <div key={i} className="text-xs flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <AlertCircle size={11} />
                    <span className="font-medium" style={{ color: 'var(--text)' }}>{ch.name}:</span>
                    {ch.reason}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 分析精度の説明 */}
          <div className="rounded-xl border p-4"
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>
              分析レベルについて
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {[
                { lv: 'Lv.0', label: '未登録', desc: '分析不可' },
                { lv: 'Lv.1', label: 'URL登録のみ', desc: '公開ページ分析可' },
                { lv: 'Lv.2', label: '数値入力済み', desc: '基本数字分析可' },
                { lv: 'Lv.3', label: '詳細データあり', desc: 'ファネル分析可' },
                { lv: 'Lv.4', label: 'API連携済み', desc: '自動データ取得可' },
                { lv: 'Lv.5', label: '完全連携', desc: '精密PDCA分析可' },
              ].map(item => (
                <div key={item.lv} className="rounded-lg px-2 py-1.5"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <span className="font-bold" style={{ color: 'var(--accent)' }}>{item.lv}</span>
                  <span className="ml-1" style={{ color: 'var(--text)' }}>{item.label}</span>
                  <div style={{ color: 'var(--text-muted)' }}>{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* アクションリンク */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { label: 'PDCAを管理する', page: 'pdca', desc: '改善サイクルを管理' },
              { label: '改善タスクを見る', page: 'tasks', desc: '具体的なタスク管理' },
              { label: 'AIレポートを見る', page: 'report', desc: '週次レポート' },
              { label: 'SNS管理', page: 'snsmanager', desc: 'SNS週次データ入力' },
              { label: '競合比較', page: 'competitor', desc: '競合との比較分析' },
              { label: '課題スコア', page: 'challenge', desc: 'チャネル別スコア' },
            ].map(item => (
              <button key={item.page} onClick={() => onNavigate(item.page)}
                className="flex flex-col px-3 py-2.5 rounded-lg text-left"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>{item.label}</span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.desc}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* データ未登録の場合 */}
      {displayResult && displayResult.results.length === 0 && (
        <div className="rounded-xl border p-8 text-center"
          style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <AlertTriangle size={36} className="mx-auto mb-3" style={{ color: 'var(--warn)' }} />
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text)' }}>分析できるチャネルがありません</p>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            SNS・LINE・広告費・チラシなど、少なくとも1つのチャネルを登録してください
          </p>
          <button onClick={() => onNavigate('snsmanager')}
            className="text-sm px-5 py-2.5 rounded-lg text-white"
            style={{ background: 'var(--navy)' }}>
            SNSアカウントを追加する
          </button>
        </div>
      )}
    </div>
  );
}
