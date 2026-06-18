import type { ChannelCategoryType } from '../types';

export interface ServerFetchResult {
  status: 'success' | 'partial' | 'failed' | 'restricted' | 'error' | 'server_offline';
  reason?: string;
  detail?: string;
  channelNote?: string;
  alternatives?: string[];
  httpStatus?: number;
  finalUrl?: string;
  fetchedAt?: string;
  channelType?: string;

  // Base page content
  title?: string | null;
  description?: string | null;
  ogImage?: string | null;
  siteName?: string | null;

  // Homepage
  hasLineButton?: boolean;
  hasPhoneButton?: boolean;
  hasForm?: boolean;
  hasContactPage?: boolean;
  hasCTA?: boolean;
  hasTestimonial?: boolean;
  hasStaffInfo?: boolean;
  hasRealEstateKeywords?: boolean;
  h1Text?: string | null;
  h2Texts?: string[];
  ctaTexts?: string[];
  isSellPage?: boolean;
  isInheritancePage?: boolean;
  isBuyPage?: boolean;
  imageCount?: number;
  linkCount?: number;

  // Instagram
  username?: string | null;
  accountName?: string | null;
  bio?: string | null;
  followerCount?: string | null;
  postCount?: string | null;
  hasLineLink?: boolean;
  hasHPLink?: boolean;
  hasLinkInBio?: boolean;

  // YouTube
  channelName?: string | null;
  channelDesc?: string | null;
  isChannel?: boolean;
  isVideo?: boolean;
  videoTitles?: string[];
  hasQuestionTitle?: boolean;
  hasNumberTitle?: boolean;
  hasBenefitTitle?: boolean;

  // Portal
  propTitle?: string | null;
  price?: string | null;
  address?: string | null;
  isSUUMO?: boolean;
  isHOMES?: boolean;
  isAthome?: boolean;
  hasInquiryBtn?: boolean;
  hasAgentInfo?: boolean;
  photoCount?: number;

  // LINE
  lineDesc?: string | null;
  hasFriendAdd?: boolean;
  hasLineId?: boolean;

  // Analysis results (all channels)
  obtained?: string[];
  notObtained?: string[];
  issues?: string[];
  strengths?: string[];
  topIssue?: string | null;
  concreteAction?: string | null;
}

const API_BASE = '/api';
const TIMEOUT_MS = 15000;

export async function checkServerHealth(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${API_BASE}/health`, { signal: ctrl.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

async function postApi<T>(endpoint: string, body: object): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    return await res.json() as T;
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

export async function analyzeUrlOnServer(
  url: string,
  channelType: ChannelCategoryType
): Promise<ServerFetchResult> {
  if (!url) {
    return { status: 'error', reason: 'URLが入力されていません', alternatives: ['URLを入力してください'] };
  }

  try {
    const online = await checkServerHealth();
    if (!online) {
      return {
        status: 'server_offline',
        reason: '分析サーバーが起動していません',
        detail: 'ターミナルで「npm run dev:server」を実行して分析サーバーを起動してください。起動後に再度「分析する」ボタンを押してください。',
        alternatives: ['もう一度確認する', 'URLを保存だけする', 'スクショを貼る', '数字を手入力する'],
      };
    }
    const result = await postApi<ServerFetchResult>('/analyze-url', { url, channelType });
    return result;
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      return {
        status: 'failed',
        reason: 'URL取得がタイムアウトしました',
        detail: 'ページが重いか、一時的に開けない状態です',
        alternatives: ['もう一度取得する', 'スクショを貼る', '数字を手入力する'],
      };
    }
    return {
      status: 'server_offline',
      reason: '分析サーバーに接続できませんでした',
      detail: 'ターミナルで「npm run dev:server」を実行して分析サーバーを起動してください。起動後に再度「分析する」ボタンを押してください。',
      alternatives: ['もう一度確認する', 'URLを保存だけする', 'スクショを貼る', '数字を手入力する'],
    };
  }
}

export async function checkUrlReachable(url: string): Promise<{ valid: boolean; reason?: string; reachable?: boolean }> {
  if (!url) return { valid: false, reason: 'URLが入力されていません' };
  try {
    const result = await postApi<{ valid: boolean; reason?: string; reachable?: boolean }>('/check-url', { url });
    return result;
  } catch {
    return { valid: true, reachable: undefined }; // If server is offline, skip the check
  }
}

export function statusLabel(status: ServerFetchResult['status']): string {
  switch (status) {
    case 'success': return '取得成功';
    case 'partial': return '一部取得成功';
    case 'failed': return '取得失敗';
    case 'restricted': return '外部制限あり';
    case 'error': return '入力エラー';
    case 'server_offline': return 'サーバーオフライン';
    default: return '不明';
  }
}

export function statusColor(status: ServerFetchResult['status']): string {
  switch (status) {
    case 'success': return 'text-green-400';
    case 'partial': return 'text-yellow-400';
    case 'failed':
    case 'restricted':
    case 'error': return 'text-red-400';
    case 'server_offline': return 'text-gray-400';
    default: return 'text-gray-400';
  }
}

// ─── QRトラッキング API ────────────────────────────────────────────────────

/** QRコードをサーバーに登録してトラッキングURLを受け取る */
export async function registerQrOnServer(id: string, destinationUrl: string): Promise<string | null> {
  try {
    const res = await fetch('/api/qr/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, destinationUrl }),
    });
    const data = await res.json() as { ok: boolean; trackingPath: string };
    if (data.ok) return data.trackingPath;
  } catch {}
  return null;
}

/** サーバーから全QRのスキャン数を取得する */
export async function fetchQrCounts(): Promise<Record<string, number>> {
  try {
    const res = await fetch('/api/qr/counts');
    if (res.ok) return await res.json() as Record<string, number>;
  } catch {}
  return {};
}

export interface QrScanLog { readAt: string; device: string; ua: string; isTest: boolean; }

/** QRのスキャンログを取得する */
export async function fetchQrLogs(qrId: string): Promise<{ scans: number; lastScannedAt: string | null; logs: QrScanLog[] }> {
  try {
    const res = await fetch(`/api/qr/logs/${qrId}`);
    if (res.ok) return await res.json() as { scans: number; lastScannedAt: string | null; logs: QrScanLog[] };
  } catch {}
  return { scans: 0, lastScannedAt: null, logs: [] };
}

/** フロントのQRデータをサーバーに同期（サーバー再起動後の復元用） */
export async function syncQrDataToServer(qrCodes: { id: string; destinationUrl: string; scans: number }[]): Promise<void> {
  try {
    await fetch('/api/qr/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrCodes }),
    });
  } catch {}
}

/** テスト計測（スマホなしで読み取りをシミュレート） */
export async function testScanQr(qrId: string): Promise<{ ok: boolean; scans?: number; error?: string }> {
  try {
    const res = await fetch('/api/qr/test-scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: qrId }),
    });
    return await res.json() as { ok: boolean; scans?: number; error?: string };
  } catch {
    return { ok: false, error: 'サーバーに接続できません' };
  }
}
