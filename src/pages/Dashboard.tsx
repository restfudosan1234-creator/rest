import { ChevronRight, Plus, WifiOff, AlertCircle, CheckCircle2, Clock, Play, AlertTriangle, Zap } from 'lucide-react';
import type { AppState } from '../types';
import type { ServerFetchResult } from '../utils/serverApi';

interface DashboardProps {
  state: AppState;
  onNavigate: (page: string) => void;
}

interface ChannelStatus {
  label: string;
  page: string;
  status: 'registered' | 'empty';
  count?: number;
  detail?: string;
  addLabel: string;
}

interface PriorityAction {
  id: string;
  urgent: boolean;
  title: string;
  reason: string;
  action: string;
  page: string;
  tag: string;
}

function computePriorityActions(state: AppState): PriorityAction[] {
  const today = new Date().toISOString().slice(0, 10);
  const actions: PriorityAction[] = [];

  // 1. 広告費がかかっているのに問い合わせが0件
  const badAds = state.adEntries.filter(a => a.cost > 0 && a.inquiries === 0);
  if (badAds.length > 0) {
    const worst = badAds.sort((a, b) => b.cost - a.cost)[0];
    actions.push({
      id: 'ad_no_inquiry',
      urgent: true,
      title: `「${worst.channel}」広告費${worst.cost.toLocaleString()}円で問い合わせ0件`,
      reason: '広告費が使われているのに問い合わせがありません。このまま続けると費用が無駄になります。',
      action: '広告・ROI管理で詳細を確認し、LP（ランディングページ）のLINE誘導を確認してください',
      page: 'adbudget',
      tag: '広告',
    });
  }

  // 2. PDCAの確認日が過ぎているもの
  const overduePdca = state.pdcaItems.filter(
    p => p.checkDate && p.checkDate <= today && p.status !== 'done' && p.status !== 'action'
  );
  if (overduePdca.length > 0) {
    const item = overduePdca[0];
    actions.push({
      id: 'pdca_overdue',
      urgent: true,
      title: `PDCAの確認日が過ぎています（${item.channel}）`,
      reason: `「${item.plan}」の確認日（${item.checkDate}）が来ています。数字を確認してPDCAを前に進めてください。`,
      action: 'PDCAサイクルページで確認結果を入力してください',
      page: 'pdca',
      tag: 'PDCA',
    });
  }

  // 3. URLを登録しているのに一度も分析していないチャネル
  const unanalyzed = (state.registeredChannels ?? []).filter(
    c => c.url && !c.serverFetchResult && c.status !== 'paused'
  );
  if (unanalyzed.length > 0) {
    actions.push({
      id: 'unanalyzed_channels',
      urgent: false,
      title: `${unanalyzed.length}件のチャネルがまだ分析されていません`,
      reason: `${unanalyzed.map(c => `「${c.name}」`).slice(0, 3).join('・')}などのURLが登録されていますが、自動分析が実行されていません。`,
      action: 'チャネル連携ページで「一括分析」ボタンを押してください',
      page: 'channels',
      tag: 'チャネル分析',
    });
  }

  // 4. 取得済みチャネルで指摘事項があるもの
  const channelsWithIssues = (state.registeredChannels ?? []).filter(c => {
    const sr = c.serverFetchResult as ServerFetchResult | undefined;
    return sr && (sr.status === 'success' || sr.status === 'partial') && sr.issues && sr.issues.length > 0;
  });
  if (channelsWithIssues.length > 0) {
    const ch = channelsWithIssues[0];
    const sr = ch.serverFetchResult as ServerFetchResult;
    const topIssue = sr.issues?.[0];
    actions.push({
      id: 'channel_issue',
      urgent: false,
      title: `「${ch.name}」に改善ポイントが${sr.issues!.length}件あります`,
      reason: topIssue ? topIssue.slice(0, 60) + (topIssue.length > 60 ? '…' : '') : '分析でページの問題点が見つかりました。',
      action: `チャネル連携ページで「${ch.name}」の分析結果を確認してください`,
      page: 'channels',
      tag: 'ページ改善',
    });
  }

  // 5. URLは登録されているが、スクショも手入力もない重要チャネル
  const noDataChannels = (state.registeredChannels ?? []).filter(c => {
    const importantTypes = ['instagram', 'homepage', 'line_official', 'suumo', 'homes', 'google_biz'];
    return importantTypes.includes(c.type) && !c.manualNumbers && (!c.screenshots || c.screenshots.length === 0) && c.status !== 'paused';
  });
  if (noDataChannels.length > 0 && actions.length < 5) {
    actions.push({
      id: 'no_manual_data',
      urgent: false,
      title: `重要チャネルの管理画面数字が未入力（${noDataChannels.length}件）`,
      reason: `${noDataChannels.map(c => `「${c.name}」`).slice(0, 2).join('・')}などでリーチ数・問い合わせ数が未入力です。数字がないと改善判断ができません。`,
      action: 'チャネル連携ページで「数字入力」タブから管理画面の数字を入れてください',
      page: 'channels',
      tag: 'データ入力',
    });
  }

  // 6. QRコードが配布されているのにスキャン数が0
  const deadQR = state.qrCodes.filter(q => {
    const adCost = Number(q.adCost) + Number(q.printCost) + Number(q.distributionCost);
    return adCost > 0 && (q.scans ?? 0) === 0 && q.status !== 'deleted';
  });
  if (deadQR.length > 0 && actions.length < 5) {
    actions.push({
      id: 'qr_no_scan',
      urgent: false,
      title: `チラシ・QRコードのスキャンが0件（${deadQR.length}件）`,
      reason: '費用をかけてチラシを配布しているのにQRスキャン数が0です。QRコードの位置・サイズを見直してください。',
      action: 'QRコード管理でスキャン数を確認・更新してください',
      page: 'qrmanager',
      tag: 'チラシ',
    });
  }

  return actions.slice(0, 5);
}

export default function Dashboard({ state, onNavigate }: DashboardProps) {
  const hasSNS = state.snsAccounts.length > 0;
  const hasLINE = state.lineAccounts.length > 0;
  const hasPortal = state.portalData.length > 0;
  const hasQR = state.qrCodes.length > 0;
  const hasFlyer = state.flyerEntries.length > 0;
  const hasAd = state.adEntries.length > 0;
  const hasCompetitor = state.competitors.length > 0;
  const hasHP = state.homepageData.length > 0;
  const hasGoogle = state.googleBizData.length > 0;
  const hasTask = state.tasks.length > 0;

  const totalRegistered = [hasSNS, hasLINE, hasPortal, hasQR, hasFlyer, hasAd, hasHP].filter(Boolean).length;
  const totalChannels = 7;

  const priorityActions = computePriorityActions(state);
  const urgentActions = priorityActions.filter(a => a.urgent);

  const channelRows: ChannelStatus[] = [
    {
      label: 'SNSアカウント',
      page: 'snsmanager',
      status: hasSNS ? 'registered' : 'empty',
      count: state.snsAccounts.length,
      detail: hasSNS ? `${state.snsAccounts.length}アカウント登録済み` : undefined,
      addLabel: 'SNSを追加する',
    },
    {
      label: '公式LINEアカウント',
      page: 'linemanager',
      status: hasLINE ? 'registered' : 'empty',
      count: state.lineAccounts.length,
      detail: hasLINE ? `${state.lineAccounts.length}アカウント登録済み` : undefined,
      addLabel: '公式LINEを追加する',
    },
    {
      label: 'ポータルサイト',
      page: 'portal',
      status: hasPortal ? 'registered' : 'empty',
      count: state.portalData.length,
      detail: hasPortal ? `${state.portalData.length}サイト登録済み` : undefined,
      addLabel: 'ポータルを追加する',
    },
    {
      label: 'チラシ・QRコード',
      page: 'qrmanager',
      status: hasQR || hasFlyer ? 'registered' : 'empty',
      detail: hasQR || hasFlyer ? `QR ${state.qrCodes.length}件 / チラシ ${state.flyerEntries.length}件` : undefined,
      addLabel: 'QRコードを作成する',
    },
    {
      label: 'ホームページ分析',
      page: 'homepage',
      status: hasHP ? 'registered' : 'empty',
      detail: hasHP ? `${state.homepageData.length}週分のデータあり` : undefined,
      addLabel: 'データを入力する',
    },
    {
      label: '広告費・ROI',
      page: 'adbudget',
      status: hasAd ? 'registered' : 'empty',
      count: state.adEntries.length,
      detail: hasAd ? `${state.adEntries.length}件の広告費記録済み` : undefined,
      addLabel: '広告費を入力する',
    },
    {
      label: '競合会社',
      page: 'competitor',
      status: hasCompetitor ? 'registered' : 'empty',
      count: state.competitors.length,
      detail: hasCompetitor ? `${state.competitors.length}社登録済み` : undefined,
      addLabel: '競合会社を追加する',
    },
  ];

  const todoChannels = channelRows.filter(c => c.status === 'empty');
  const doneChannels = channelRows.filter(c => c.status === 'registered');

  const activeTasks = state.tasks.filter(t => t.status !== 'done');

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>ホーム</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            今日やるべき最重要項目と登録・連携状況を確認できます
          </p>
          {state.lastFullAnalysisAt && (
            <p className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <Clock size={11} />
              最終分析: {new Date(state.lastFullAnalysisAt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              {state.lastAnalysisResults && (
                <span>
                  — 課題{state.lastAnalysisResults.reduce((s, r) => s + r.issues.length, 0)}件
                </span>
              )}
            </p>
          )}
        </div>
        <button
          onClick={() => onNavigate('analysis')}
          className="flex items-center gap-2 text-sm px-4 py-2.5 rounded-lg text-white font-semibold flex-shrink-0"
          style={{ background: 'var(--navy)' }}>
          <Play size={14} /> 全チャネルを分析する
        </button>
      </div>

      {/* ── 今すぐやるべきこと ── */}
      {priorityActions.length > 0 && (
        <div className="rounded-xl overflow-hidden"
          style={{ border: `2px solid ${urgentActions.length > 0 ? 'var(--danger-border)' : 'var(--warn-border)'}` }}>
          <div className="px-5 py-3 flex items-center gap-2"
            style={{ background: urgentActions.length > 0 ? 'var(--danger-bg)' : 'var(--warn-bg)', borderBottom: `1px solid ${urgentActions.length > 0 ? 'var(--danger-border)' : 'var(--warn-border)'}` }}>
            <Zap size={15} style={{ color: urgentActions.length > 0 ? 'var(--danger)' : 'var(--warn)' }} />
            <h2 className="text-sm font-bold" style={{ color: urgentActions.length > 0 ? 'var(--danger)' : 'var(--warn)' }}>
              今すぐやるべきこと
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full font-bold ml-auto text-white"
              style={{ background: urgentActions.length > 0 ? 'var(--danger)' : 'var(--warn)' }}>
              {priorityActions.length}件
            </span>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border-light)', background: 'var(--card)' }}>
            {priorityActions.map((action, i) => (
              <button
                key={action.id}
                onClick={() => onNavigate(action.page)}
                className="w-full flex items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-gray-50"
              >
                {/* 番号バッジ */}
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 text-white"
                  style={{ background: action.urgent ? 'var(--danger)' : 'var(--warn)' }}>
                  {i + 1}
                </div>

                {/* 内容 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {action.urgent && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-bold text-white flex items-center gap-0.5"
                        style={{ background: 'var(--danger)' }}>
                        <AlertTriangle size={9} /> 緊急
                      </span>
                    )}
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ background: action.urgent ? 'var(--danger-bg)' : 'var(--warn-bg)', color: action.urgent ? 'var(--danger)' : 'var(--warn)', border: `1px solid ${action.urgent ? 'var(--danger-border)' : 'var(--warn-border)'}` }}>
                      {action.tag}
                    </span>
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text)' }}>{action.title}</p>
                  <p className="text-xs mb-1.5" style={{ color: 'var(--text-sub)' }}>{action.reason}</p>
                  <p className="text-xs font-bold" style={{ color: action.urgent ? 'var(--danger)' : 'var(--accent)' }}>
                    → {action.action}
                  </p>
                </div>

                <ChevronRight size={14} className="flex-shrink-0 mt-1" style={{ color: 'var(--text-muted)' }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 問題なし */}
      {priorityActions.length === 0 && totalRegistered > 0 && (
        <div className="rounded-xl p-4 flex items-center gap-3"
          style={{ background: 'var(--good-bg)', border: '1px solid var(--good-border)' }}>
          <CheckCircle2 size={18} style={{ color: 'var(--good)' }} className="flex-shrink-0" />
          <div>
            <p className="text-sm font-bold" style={{ color: 'var(--good)' }}>正常：今すぐ対応が必要な問題はありません</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-sub)' }}>引き続きデータを入力・更新すると、問題が早期に発見できます。</p>
          </div>
        </div>
      )}

      {/* セットアップ進捗 */}
      <div className="rounded-xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>セットアップ状況</h2>
          <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>{totalRegistered} / {totalChannels} 完了</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--border-light)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${(totalRegistered / totalChannels) * 100}%`, background: 'var(--accent)' }} />
        </div>
        {totalRegistered === 0 && (
          <p className="text-sm mt-3" style={{ color: 'var(--text-sub)' }}>
            まだ何も登録されていません。下の「次に登録するもの」から順番に進めてください。
          </p>
        )}
        {totalRegistered > 0 && totalRegistered < totalChannels && (
          <p className="text-xs mt-3" style={{ color: 'var(--text-sub)' }}>
            残り {totalChannels - totalRegistered} 件を登録すると、より正確な分析ができます。
          </p>
        )}
        {totalRegistered === totalChannels && (
          <p className="text-xs mt-3 font-semibold" style={{ color: 'var(--good)' }}>
            正常：全てのチャネルが登録されています。
          </p>
        )}
      </div>

      {/* 連携・登録状況 */}
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>連携・登録状況</h2>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border-light)' }}>
          {channelRows.map(ch => (
            <div key={ch.label} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                {ch.status === 'registered' ? (
                  <CheckCircle2 size={16} className="flex-shrink-0" style={{ color: 'var(--good)' }} />
                ) : (
                  <WifiOff size={16} className="flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
                )}
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>{ch.label}</div>
                  {ch.status === 'registered' && ch.detail && (
                    <div className="text-xs mt-0.5 font-medium" style={{ color: 'var(--good)' }}>{ch.detail}</div>
                  )}
                  {ch.status === 'empty' && (
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>未登録</div>
                  )}
                </div>
              </div>
              {ch.status === 'registered' ? (
                <button onClick={() => onNavigate(ch.page)}
                  className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                  style={{ background: 'var(--info-bg)', color: 'var(--info)', border: '1px solid var(--info-border)' }}>
                  分析を見る
                </button>
              ) : (
                <button onClick={() => onNavigate(ch.page)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-semibold text-white"
                  style={{ background: 'var(--accent)' }}>
                  <Plus size={12} /> {ch.addLabel}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 次に登録するもの */}
      {todoChannels.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>次に登録するもの</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-sub)' }}>上から順番に進めるとスムーズです</p>
          </div>
          <div className="p-4 space-y-2">
            {todoChannels.slice(0, 3).map((ch, i) => (
              <button key={ch.label} onClick={() => onNavigate(ch.page)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-colors hover:bg-gray-50"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                    style={{ background: 'var(--accent)' }}>
                    {i + 1}
                  </div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{ch.addLabel}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-sub)' }}>{ch.label}</div>
                  </div>
                </div>
                <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active tasks */}
      {hasTask && activeTasks.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>進行中の改善タスク</h2>
            <button onClick={() => onNavigate('tasks')} className="text-xs font-semibold hover:underline" style={{ color: 'var(--accent)' }}>全て見る</button>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-light)' }}>
            {activeTasks.slice(0, 3).map(task => (
              <div key={task.id} className="px-5 py-3 flex items-start gap-3">
                <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0"
                  style={{ background: task.priority === 1 ? 'var(--danger)' : task.priority === 2 ? 'var(--warn)' : 'var(--accent)' }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>{task.title}</div>
                  <div className="text-xs mt-0.5 flex items-center gap-2" style={{ color: 'var(--text-sub)' }}>
                    <span>{task.channel}</span>
                    {task.deadline && (<><span>·</span><Clock size={10} /><span>{task.deadline}</span></>)}
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0 font-medium"
                  style={task.status === 'inprogress'
                    ? { background: 'var(--info-bg)', color: 'var(--info)', border: '1px solid var(--info-border)' }
                    : { background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                  {task.status === 'inprogress' ? '対応中' : '未対応'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PDCA summary */}
      {state.pdcaItems.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>改善サイクルの記録</h2>
            <button onClick={() => onNavigate('pdca')} className="text-xs font-semibold hover:underline" style={{ color: 'var(--accent)' }}>全て見る</button>
          </div>
          <div className="px-5 py-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-extrabold" style={{ color: 'var(--accent)' }}>{state.pdcaItems.filter(i => i.status !== 'done').length}</div>
                <div className="text-xs mt-0.5 font-medium" style={{ color: 'var(--text-sub)' }}>進行中</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold" style={{ color: 'var(--good)' }}>
                  {state.pdcaItems.filter(i => i.checkValue !== undefined && i.checkValue >= i.planTarget).length}
                </div>
                <div className="text-xs mt-0.5 font-medium" style={{ color: 'var(--text-sub)' }}>目標達成</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold" style={{ color: 'var(--danger)' }}>
                  {state.pdcaItems.filter(i => i.action === 'switch').length}
                </div>
                <div className="text-xs mt-0.5 font-medium" style={{ color: 'var(--text-sub)' }}>要見直し</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Registered channels analysis links */}
      {doneChannels.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>登録済みチャネルの分析</h2>
          </div>
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {doneChannels.map(ch => (
              <button
                key={ch.label}
                onClick={() => onNavigate(ch.page)}
                className="flex items-center justify-between px-4 py-3 rounded-lg text-left"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
              >
                <div>
                  <div className="text-xs font-medium" style={{ color: 'var(--text)' }}>{ch.label}</div>
                  <div className="text-xs mt-0.5 text-green-400">{ch.detail}</div>
                </div>
                <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />
              </button>
            ))}
            {hasGoogle && (
              <button
                onClick={() => onNavigate('googlebiz')}
                className="flex items-center justify-between px-4 py-3 rounded-lg text-left"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}
              >
                <div>
                  <div className="text-xs font-medium" style={{ color: 'var(--text)' }}>Google口コミ</div>
                  <div className="text-xs mt-0.5 text-green-400">{state.googleBizData.length}週分のデータあり</div>
                </div>
                <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Onboarding: completely empty */}
      {totalRegistered === 0 && (
        <div className="rounded-xl p-5 space-y-4" style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.2)' }}>
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-blue-400" />
            <h2 className="text-sm font-bold text-blue-300">はじめかた</h2>
          </div>
          <div className="space-y-3">
            {[
              { step: 1, title: 'SNSアカウントを追加する', desc: 'Instagram、YouTube、TikTokなど、使っているSNSを登録します', page: 'snsmanager' },
              { step: 2, title: '公式LINEアカウントを追加する', desc: '公式LINEを使っている場合は登録します', page: 'linemanager' },
              { step: 3, title: 'QRコードを作成する', desc: 'チラシに載せるQRコードを作り、反応数を計測します', page: 'qrmanager' },
            ].map(item => (
              <button
                key={item.step}
                onClick={() => onNavigate(item.page)}
                className="w-full flex items-start gap-3 text-left p-3 rounded-lg group transition-colors"
                style={{ background: 'rgba(255,255,255,0.06)' }}
              >
                <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {item.step}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-blue-200">{item.title}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{item.desc}</div>
                </div>
                <ChevronRight size={14} className="text-blue-400 mt-1 flex-shrink-0" />
              </button>
            ))}
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            ※ チャネルを追加しなくてもアプリは使えます。追加したものだけが分析対象になります。
          </p>
        </div>
      )}

      {/* Other tools */}
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>その他のツール</h2>
        </div>
        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[
            { label: 'チャネル連携設定', page: 'channels' },
            { label: '競合分析', page: 'competitor' },
            { label: '改善タスク', page: 'tasks' },
            { label: '改善サイクル', page: 'pdca' },
            { label: 'AIレポート', page: 'report' },
            { label: '優先度マップ', page: 'prioritymap' },
          ].map(item => (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className="flex items-center justify-between px-3 py-2.5 rounded-lg text-left"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}
            >
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.label}</span>
              <ChevronRight size={12} style={{ color: 'var(--text-muted)' }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
