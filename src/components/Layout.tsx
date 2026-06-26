import React, { useState } from 'react';
import {
  LayoutDashboard, FileText, Globe, MessageCircle,
  Building2, Star, BarChart3, ClipboardList, RefreshCw,
  Users, ChevronLeft, ChevronRight, Menu, Camera, Video,
  Wifi, Target, Map, LogOut, FileSearch, QrCode, DollarSign,
  Layers, X, Share2, Trash2, Play, ClipboardCheck
} from 'lucide-react';

type Page =
  | 'dashboard' | 'diagnosis' | 'qrmanager' | 'flyerregistry' | 'homepage'
  | 'snsmanager' | 'linemanager' | 'instagram' | 'youtube' | 'line' | 'portal'
  | 'googlebiz' | 'competitor' | 'competitorflyer' | 'report'
  | 'tasks' | 'pdca' | 'channels' | 'challenge' | 'prioritymap' | 'adbudget'
  | 'analysis' | 'shindan';

interface LayoutProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  children: React.ReactNode;
  companyName: string;
  level: number;
  onLogout?: () => void;
  onReset?: () => void;
}

interface NavItem { id: Page; label: string; icon: React.ReactNode; }
interface NavGroup { label: string; items: NavItem[]; }

const navGroups: NavGroup[] = [
  {
    label: '概要',
    items: [
      { id: 'dashboard', label: 'ホーム', icon: <LayoutDashboard size={16} /> },
      { id: 'analysis', label: '自走分析', icon: <Play size={16} /> },
      { id: 'channels', label: 'チャネル連携', icon: <Wifi size={16} /> },
      { id: 'adbudget', label: '広告費・ROI', icon: <DollarSign size={16} /> },
    ],
  },
  {
    label: 'チャネル分析',
    items: [
      { id: 'homepage', label: 'ホームページ', icon: <Globe size={16} /> },
      { id: 'snsmanager', label: 'SNS管理', icon: <Share2 size={16} /> },
      { id: 'instagram', label: 'Instagram詳細', icon: <Camera size={16} /> },
      { id: 'youtube', label: 'YouTube詳細', icon: <Video size={16} /> },
      { id: 'linemanager', label: 'LINE管理', icon: <MessageCircle size={16} /> },
      { id: 'line', label: 'LINE詳細分析', icon: <MessageCircle size={16} /> },
      { id: 'portal', label: 'ポータル', icon: <Building2 size={16} /> },
      { id: 'googlebiz', label: 'Google口コミ', icon: <Star size={16} /> },
    ],
  },
  {
    label: 'チラシ・競合',
    items: [
      { id: 'qrmanager', label: 'QRコード', icon: <QrCode size={16} /> },
      { id: 'flyerregistry', label: 'チラシ登録', icon: <FileText size={16} /> },
      { id: 'competitor', label: '競合比較', icon: <Users size={16} /> },
      { id: 'competitorflyer', label: '競合チラシ', icon: <FileSearch size={16} /> },
    ],
  },
  {
    label: 'LINE診断',
    items: [
      { id: 'shindan', label: '診断結果一覧', icon: <ClipboardCheck size={16} /> },
    ],
  },
  {
    label: '課題・改善',
    items: [
      { id: 'challenge', label: '課題スコア', icon: <Target size={16} /> },
      { id: 'prioritymap', label: '優先度マップ', icon: <Map size={16} /> },
      { id: 'report', label: 'AIレポート', icon: <BarChart3 size={16} /> },
      { id: 'tasks', label: '改善タスク', icon: <ClipboardList size={16} /> },
      { id: 'pdca', label: 'PDCA管理', icon: <RefreshCw size={16} /> },
      { id: 'diagnosis', label: '診断をやり直す', icon: <Layers size={16} /> },
    ],
  },
];

export default function Layout({ currentPage, onNavigate, children, companyName, level, onLogout, onReset }: LayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const navBtn = (item: NavItem) => (
    <button
      key={item.id}
      onClick={() => { onNavigate(item.id); setMobileOpen(false); }}
      title={collapsed ? item.label : undefined}
      className={[
        'w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md mx-1 transition-colors',
        collapsed ? 'justify-center w-10 mx-auto' : '',
        currentPage === item.id
          ? 'bg-blue-600 text-white font-medium'
          : 'text-slate-300 hover:text-white hover:bg-slate-700',
      ].join(' ')}
    >
      <span className="flex-shrink-0">{item.icon}</span>
      {!collapsed && <span className="truncate">{item.label}</span>}
    </button>
  );

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={[
          'fixed top-0 left-0 h-screen z-50 flex flex-col transition-all duration-300',
          collapsed ? 'w-14' : 'w-56',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        ].join(' ')}
        style={{ background: 'var(--navy)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-3 py-4 border-b border-white/10 flex-shrink-0">
          {!collapsed && (
            <div className="min-w-0 mr-2">
              <div className="text-xs font-bold text-white tracking-wide">不動産AI分析</div>
              <div className="text-xs text-slate-400 truncate mt-0.5">{companyName}</div>
            </div>
          )}
          <button
            onClick={() => { setCollapsed(!collapsed); setMobileOpen(false); }}
            className="flex-shrink-0 text-slate-400 hover:text-white p-1 rounded"
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>

        {/* Level badge */}
        {!collapsed && (
          <div className="mx-3 mt-3 mb-1 rounded-lg p-2.5 text-center" style={{ background: 'rgba(37,99,235,0.2)', border: '1px solid rgba(37,99,235,0.3)' }}>
            <div className="text-xs text-slate-400">マーケティングレベル</div>
            <div className="text-xl font-bold text-blue-400 leading-tight">{level}<span className="text-sm text-slate-500 font-normal"> / 10</span></div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2 space-y-0.5">
          {navGroups.map(group => (
            <div key={group.label} className="mb-1">
              {!collapsed && (
                <div className="px-4 pt-3 pb-1 text-xs font-semibold text-slate-500 uppercase tracking-widest">
                  {group.label}
                </div>
              )}
              {collapsed && <div className="border-t border-white/5 my-1 mx-2" />}
              {group.items.map(navBtn)}
            </div>
          ))}
        </nav>

        {/* Footer buttons */}
        <div className="border-t border-white/10 p-2 flex-shrink-0 space-y-1">
          {/* Reset confirm */}
          {confirmReset && !collapsed && (
            <div className="bg-red-900/40 border border-red-500/40 rounded-lg px-3 py-2 mb-2">
              <p className="text-xs text-red-300 mb-2">全データを削除して最初からやり直しますか？</p>
              <div className="flex gap-1">
                <button
                  onClick={() => { setConfirmReset(false); onReset?.(); }}
                  className="flex-1 bg-red-600 text-white text-xs py-1.5 rounded-md font-semibold"
                >
                  リセット実行
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 text-slate-400 text-xs py-1.5 rounded-md border border-white/10"
                >
                  キャンセル
                </button>
              </div>
            </div>
          )}

          {onReset && (
            <button
              onClick={() => setConfirmReset(true)}
              title={collapsed ? 'データをリセット' : undefined}
              className={[
                'flex items-center gap-2.5 px-3 py-2 text-xs text-red-400/70 hover:text-red-300 hover:bg-red-900/20 rounded-md transition-colors',
                collapsed ? 'w-10 mx-auto justify-center' : 'w-full',
              ].join(' ')}
            >
              <Trash2 size={14} />
              {!collapsed && <span>データをリセット</span>}
            </button>
          )}

          {onLogout && (
            <button
              onClick={onLogout}
              title={collapsed ? 'ログアウト' : undefined}
              className={[
                'flex items-center gap-2.5 px-3 py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-700 rounded-md transition-colors',
                collapsed ? 'w-10 mx-auto justify-center' : 'w-full',
              ].join(' ')}
            >
              <LogOut size={15} />
              {!collapsed && <span>ログアウト</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main — desktop: offset by sidebar width; mobile: full width (sidebar is off-screen) */}
      <div
        className={['flex flex-col h-screen overflow-y-auto transition-all duration-300', collapsed ? 'lg:ml-14' : 'lg:ml-56'].join(' ')}
      >
        {/* Mobile header (shown only on small screens, no sidebar) */}
        <header
          className="lg:hidden flex items-center gap-3 px-4 py-3 sticky top-0 z-30 flex-shrink-0"
          style={{ background: 'var(--navy)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
        >
          <button onClick={() => setMobileOpen(true)} className="text-slate-300">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="text-sm font-bold text-white">不動産AI分析</span>
          <div className="ml-auto text-xs text-slate-400">Lv.{level}</div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
