import { createServer } from 'http';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const QR_DATA_FILE = join(__dirname, 'qr-data.json');
const SHINDAN_FILE = join(__dirname, '../shindan.html');
const SHINDAN_RESULTS_FILE = join(__dirname, 'shindan-results.json');

import { networkInterfaces } from 'os';

const PORT = process.env.PORT || 3001;

// 許可オリジン（Railway環境変数でカスタマイズ可）
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);

function isCorsAllowed(origin) {
  if (!origin) return true;
  // 環境変数で追加されたオリジン
  if (ALLOWED_ORIGINS.some(o => origin.startsWith(o))) return true;
  if (['http://localhost:5173', 'http://localhost:4173', 'http://localhost:3000', 'http://localhost:3001'].includes(origin)) return true;
  // 192.168.x.x / 10.x.x.x / 172.x.x.x のLAN IPを許可
  if (/^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)\d+:\d+/.test(origin)) return true;
  // manus.space など公開ドメインを許可
  if (/^https?:\/\/[a-z0-9-]+\.manus\.space/.test(origin)) return true;
  return false;
}

function getLocalIp() {
  const nets = networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return 'localhost';
}

// ─── 診断結果データ（ファイル永続化）──────────────────────────────────────
function loadShindanResults() {
  try {
    if (existsSync(SHINDAN_RESULTS_FILE)) return JSON.parse(readFileSync(SHINDAN_RESULTS_FILE, 'utf8'));
  } catch {}
  return [];
}
function saveShindanResults(data) {
  try { writeFileSync(SHINDAN_RESULTS_FILE, JSON.stringify(data, null, 2)); } catch {}
}
let shindanResults = loadShindanResults();

// ─── QRトラッキングデータ（ファイル永続化）───────────────────────────────
function loadQrData() {
  try {
    if (existsSync(QR_DATA_FILE)) return JSON.parse(readFileSync(QR_DATA_FILE, 'utf8'));
  } catch {}
  return {};
}
function saveQrData(data) {
  try { writeFileSync(QR_DATA_FILE, JSON.stringify(data, null, 2)); } catch {}
}
// { [qrId]: { destinationUrl, scans, createdAt, lastScannedAt, logs: [{readAt, ua, device, isTest}] } }
let qrStore = loadQrData();

function detectDevice(ua = '') {
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Windows Phone/i.test(ua)) return 'WindowsPhone';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows';
  return 'other';
}

function recordScan(qrId, ua, isTest = false) {
  const entry = qrStore[qrId];
  if (!entry) return;
  entry.scans = (entry.scans ?? 0) + 1;
  entry.lastScannedAt = new Date().toISOString();
  if (!entry.logs) entry.logs = [];
  entry.logs.unshift({ readAt: entry.lastScannedAt, device: detectDevice(ua), ua: (ua || '').slice(0, 200), isTest });
  if (entry.logs.length > 100) entry.logs = entry.logs.slice(0, 100); // 最大100件
  saveQrData(qrStore);
}

function cors(res, req) {
  const origin = req.headers.origin || '';
  if (isCorsAllowed(origin)) res.setHeader('Access-Control-Allow-Origin', origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function isPublicUrl(url) {
  try {
    const u = new URL(url);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    const h = u.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return false;
    if (/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(h)) return false;
    return true;
  } catch { return false; }
}

// HTML helper
function extractText(html, pattern) {
  try {
    const m = html.match(new RegExp(pattern, 'is'));
    if (!m) return null;
    return m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#039;/g, "'").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
  } catch { return null; }
}

function getAll(html, pattern) {
  try {
    const re = new RegExp(pattern, 'gis');
    const results = [];
    let m;
    while ((m = re.exec(html)) !== null && results.length < 20) {
      const v = m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
      if (v) results.push(v);
    }
    return results;
  } catch { return []; }
}

// ─── 共通OGP・meta抽出 ────────────────────────────────────────────────────────
function extractBaseInfo(html) {
  const title =
    extractText(html, '<title[^>]*>([^<]{1,200})</title>') ||
    extractText(html, '<meta[^>]*property=["\']og:title["\'][^>]*content=["\']([^"\']{1,200})["\']') ||
    extractText(html, '<meta[^>]*content=["\']([^"\']{1,200})["\'][^>]*property=["\']og:title["\']');

  const description =
    extractText(html, '<meta[^>]*name=["\']description["\'][^>]*content=["\']([^"\']{1,400})["\']') ||
    extractText(html, '<meta[^>]*content=["\']([^"\']{1,400})["\'][^>]*name=["\']description["\']') ||
    extractText(html, '<meta[^>]*property=["\']og:description["\'][^>]*content=["\']([^"\']{1,400})["\']');

  const ogImage =
    extractText(html, '<meta[^>]*property=["\']og:image["\'][^>]*content=["\']([^"\']+)["\']') ||
    extractText(html, '<meta[^>]*content=["\']([^"\']+)["\'][^>]*property=["\']og:image["\']');

  const siteName = extractText(html, '<meta[^>]*property=["\']og:site_name["\'][^>]*content=["\']([^"\']+)["\']');

  return { title, description, ogImage, siteName };
}

// ─── ホームページ・LP 専用分析 ────────────────────────────────────────────────
function analyzeHomepage(html, url) {
  const base = extractBaseInfo(html);

  const hasLineButton = /line\.me\/R|友だち追加|友達追加|LINEで相談|LINEで問い合わせ|lineid|line-it\.com/i.test(html);
  const hasPhoneButton = /href=["\']tel:/i.test(html);
  const hasForm = /<form[\s>]/i.test(html);
  const hasContactPage = /お問い合わせ|問い合わせページ|contact/i.test(html);
  const hasCTA = /今すぐ|無料|査定|相談|申し込み|資料請求|ご連絡/i.test(html);
  const hasTestimonial = /お客様の声|口コミ|評価|感想|事例/i.test(html);
  const hasStaffInfo = /代表|スタッフ|担当者|プロフィール|社員紹介/i.test(html);
  const hasRealEstateKeywords = /売却|相続|購入|賃貸|不動産|査定|物件|リノベ|空き家/i.test(html);

  // CTAのテキスト抽出
  const ctaTexts = getAll(html, '<(?:a|button)[^>]*(?:class|id)[^>]*(?:cta|btn|button|contact)[^>]*>([^<]{2,40})</(?:a|button)>');
  const h1Text = extractText(html, '<h1[^>]*>([^<]{1,200})</h1>');
  const h2Texts = getAll(html, '<h2[^>]*>([^<]{5,100})</h2>').slice(0, 5);
  const imgCount = (html.match(/<img[^>]+src/gi) || []).length;
  const linkCount = (html.match(/<a[^>]+href/gi) || []).length;

  // ページ種別判定
  const isSellPage = /売却|査定|売る|売りたい/i.test(url + html);
  const isInheritancePage = /相続|実家|空き家/i.test(url + html);
  const isBuyPage = /購入|買いたい|マイホーム/i.test(url + html);

  const obtained = [];
  const notObtained = ['アクセス数（月間）', 'LINEクリック数', 'フォーム完了数', '問い合わせ数'];

  if (base.title) obtained.push(`ページタイトル：「${base.title}」`);
  if (h1Text) obtained.push(`ファーストビュー見出し：「${h1Text}」`);
  if (base.description) obtained.push('説明文（meta description）');
  if (imgCount > 0) obtained.push(`画像${imgCount}枚`);
  if (linkCount > 0) obtained.push(`リンク${linkCount}件`);
  if (hasLineButton) obtained.push('LINE相談ボタンあり');
  if (hasPhoneButton) obtained.push('電話ボタンあり');
  if (hasForm) obtained.push('問い合わせフォームあり');
  if (hasTestimonial) obtained.push('お客様の声・実績掲載あり');

  // AI判定コメント生成
  const issues = [];
  const strengths = [];

  if (!hasLineButton) issues.push('LINEへの誘導が見当たりません。スマホからすぐ相談できるLINEボタンを上部に設置してください。');
  else strengths.push('LINEへの誘導があります。');

  if (!hasPhoneButton) issues.push('電話ボタンが見当たりません。電話での問い合わせを促す場合は設置してください。');
  if (!hasForm) issues.push('問い合わせフォームが見当たりません。フォームがあると問い合わせのハードルが下がります。');
  if (!hasTestimonial) issues.push('お客様の声・実績が見当たりません。信頼材料として掲載すると成約率が上がります。');
  else strengths.push('お客様の声・実績が掲載されています。');

  if (!hasCTA) issues.push('「今すぐ」「無料で相談」などのCTA（行動を促す言葉）が弱い可能性があります。');
  if (!base.description) issues.push('説明文（meta description）が未設定です。検索結果での見え方が弱くなります。');

  const topIssue = issues[0] || null;
  const concreteAction = topIssue
    ? `【具体的な改善案】${topIssue}\n\n【確認する数字】LINEクリック数・問い合わせ数・フォーム送信数\n【テスト期間】7日間\n【成功基準】LINEクリック数が1.5倍以上になれば成功`
    : null;

  return {
    ...base,
    hasLineButton, hasPhoneButton, hasForm, hasContactPage: hasContactPage || hasForm,
    hasCTA, hasTestimonial, hasStaffInfo, hasRealEstateKeywords,
    h1Text, h2Texts, ctaTexts,
    isSellPage, isInheritancePage, isBuyPage,
    imageCount: imgCount, linkCount,
    obtained, notObtained,
    issues, strengths, topIssue, concreteAction,
    channelType: 'homepage',
  };
}

// ─── Instagram 専用分析 ───────────────────────────────────────────────────────
function analyzeInstagram(html, url) {
  const base = extractBaseInfo(html);

  // Instagram公開ページからの抽出
  const username = url.match(/instagram\.com\/([^/?#]+)/)?.[1] || null;
  const bio = base.description || null;
  const hasLineLink = /line\.me|lin\.ee/i.test(html);
  const hasHPLink = /https?:\/\/(?!www\.instagram)/i.test(html);
  const hasLinkInBio = /linktree|lit\.link|linktr\.ee|taplink/i.test(html);
  const followerCount = extractText(html, '"edge_followed_by":{"count":([0-9]+)}') ||
    extractText(html, '"followers_count":([0-9]+)') || null;
  const postCount = extractText(html, '"edge_owner_to_timeline_media":{"count":([0-9]+)}') || null;
  const accountName = base.title?.replace(/ \(@[^)]+\).*$/, '').replace(/ • Instagram.*$/, '') || null;

  const obtained = [];
  const notObtained = ['リーチ数', 'プロフィールアクセス数', 'リンククリック数', 'LINE登録数', '問い合わせ数', 'フォロワー増加数'];

  if (accountName) obtained.push(`アカウント名：「${accountName}」`);
  if (username) obtained.push(`ユーザー名：@${username}`);
  if (bio) obtained.push(`プロフィール文`);
  if (followerCount) obtained.push(`フォロワー数：${Number(followerCount).toLocaleString()}人`);
  if (postCount) obtained.push(`投稿数：${postCount}件`);
  if (hasLineLink) obtained.push('LINEリンクあり');
  if (hasHPLink) obtained.push('外部リンクあり');

  const issues = [];
  const strengths = [];

  if (!hasLineLink && !hasHPLink && !hasLinkInBio) {
    issues.push('プロフィールにLINEやホームページへの誘導リンクが見当たりません。プロフィールのリンク欄に登録することで、フォロワーを見込み客に変えられます。');
  } else if (hasLineLink) {
    strengths.push('LINEへのリンクが設置されています。');
  }

  if (!bio || bio.length < 30) {
    issues.push('プロフィール文が短い、または取得できませんでした。プロフィール冒頭2行に「誰向けか」「何が得られるか」「LINE登録する理由」を入れてください。');
  }

  const concreteAction = issues.length > 0
    ? `【修正が必要な箇所】${issues[0]}\n\n【修正文言の例】\n1行目：豊橋・豊川の相続不動産で後悔しないために\n2行目：空き家・実家売却の無料チェックはLINEから\n\n【確認する数字】プロフィールアクセス数・リンククリック数・LINE登録数\n【テスト期間】7日間\n【成功基準】リンククリック率が1.5倍以上`
    : null;

  const fetchNote = 'Instagramは管理画面数字（リーチ・プロフィールアクセス・LINE登録数）を自動取得できません。インサイト画面のスクショを貼るか、数字を手入力してください。';

  return {
    ...base,
    username, accountName, bio, followerCount, postCount,
    hasLineLink, hasHPLink, hasLinkInBio,
    obtained, notObtained,
    issues, strengths, concreteAction,
    channelNote: fetchNote,
    channelType: 'instagram',
  };
}

// ─── YouTube 専用分析 ─────────────────────────────────────────────────────────
function analyzeYouTube(html, url) {
  const base = extractBaseInfo(html);

  const channelName = base.title?.replace(/ - YouTube$/, '') || null;
  const channelDesc = base.description || null;
  const isChannel = /youtube\.com\/@|youtube\.com\/channel|youtube\.com\/c\//i.test(url);
  const isVideo = /youtube\.com\/watch|youtu\.be\//i.test(url);

  const videoTitles = getAll(html, '"title":\\{"runs":\\[\\{"text":"([^"]{5,100})"\\}\\]\\}').slice(0, 8);
  const hasLineLink = /line\.me|lin\.ee/i.test(html);
  const hasHPLink = /https?:\/\/(?!www\.youtube|youtu\.be)/i.test(html);

  // 動画タイトルの質チェック
  const hasQuestionTitle = videoTitles.some(t => t.includes('？') || t.includes('?') || t.includes('なぜ') || t.includes('なの'));
  const hasNumberTitle = videoTitles.some(t => /[0-9０-９]/.test(t));
  const hasBenefitTitle = videoTitles.some(t => /損|得|注意|失敗|成功|無料|方法|コツ|ポイント/.test(t));

  const obtained = [];
  const notObtained = ['再生数', '登録者数増加', '視聴維持率', 'クリック率', '問い合わせ数'];

  if (channelName) obtained.push(`チャンネル名：「${channelName}」`);
  if (channelDesc) obtained.push('チャンネル説明文');
  if (base.ogImage) obtained.push('サムネイル画像');
  if (videoTitles.length > 0) obtained.push(`動画タイトル${videoTitles.length}件`);
  if (hasLineLink) obtained.push('LINEリンクあり');

  const issues = [];
  const strengths = [];

  if (!hasLineLink) issues.push('概要欄にLINEへの誘導リンクが見当たりません。動画の概要欄とチャンネル概要欄にLINEリンクを入れてください。');
  if (videoTitles.length === 0) issues.push('動画一覧を取得できませんでした。動画一覧のスクショを貼ると、タイトルやサムネイルを分析できます。');
  if (videoTitles.length > 0 && !hasBenefitTitle && !hasQuestionTitle) {
    issues.push(`動画タイトルに「損しない」「注意」「○○な方法」などの悩み解決ワードが少ない可能性があります。取得できたタイトル例：「${videoTitles[0]}」`);
  }
  if (hasHPLink || hasLineLink) strengths.push('外部誘導リンクが設置されています。');

  const concreteAction = issues.length > 0
    ? `【修正が必要な箇所】${issues[0]}\n\n【具体的な修正内容】\nチャンネル概要欄に以下を追加してください：\n「▼ 相続・売却・空き家の無料相談はこちら\n${hasLineLink ? '（LINE）' : 'https://line.me/あなたのID'}」\n\n各動画の概要欄にも同様のリンクを追加してください。\n\n【確認する数字】動画のクリック率・視聴維持率・概要欄クリック数\n【テスト期間】14日間\n【成功基準】LINE登録数が週1件以上増加すれば成功`
    : null;

  return {
    ...base,
    channelName, channelDesc, isChannel, isVideo,
    videoTitles, hasLineLink, hasHPLink,
    hasQuestionTitle, hasNumberTitle, hasBenefitTitle,
    obtained, notObtained,
    issues, strengths, concreteAction,
    channelNote: 'YouTubeは管理者数字（再生数・チャンネル登録者数・クリック率）を自動取得できません。YouTube Studio画面のスクショを貼るか、数字を手入力してください。',
    channelType: 'youtube',
  };
}

// ─── ポータルサイト 専用分析 ──────────────────────────────────────────────────
function analyzePortal(html, url) {
  const base = extractBaseInfo(html);

  const isSUUMO = /suumo\.jp/i.test(url);
  const isHOMES = /homes\.co\.jp/i.test(url);
  const isAthome = /athome\.co\.jp/i.test(url);

  const price = extractText(html, '(?:価格|売出価格|賃料)[^0-9]*([0-9,，]+(?:万円|円))') ||
    extractText(html, '([0-9,，]+万円)');
  const address = extractText(html, '(?:所在地|住所)[：:：]\\s*([^\n<]{5,50})');
  const propTitle = base.title?.replace(/ - (?:SUUMO|HOME\'S|athome).*/i, '') || null;
  const hasInquiryBtn = /問い合わせ|内見|見学|申し込み/i.test(html);
  const hasAgentInfo = /担当者|エージェント|仲介会社|問い合わせ先/i.test(html);
  const photoCount = (html.match(/class="[^"]*(?:photo|image|img|pic)[^"]*"/gi) || []).length;

  const obtained = [];
  const notObtained = ['PV数', 'お気に入り登録数', '問い合わせ数', '掲載順位'];

  if (propTitle) obtained.push(`物件タイトル：「${propTitle}」`);
  if (price) obtained.push(`価格：${price}`);
  if (address) obtained.push(`所在地：${address}`);
  if (hasInquiryBtn) obtained.push('問い合わせボタンあり');
  if (hasAgentInfo) obtained.push('担当者・会社情報あり');
  if (base.ogImage) obtained.push('物件画像（OGP）');

  const issues = [];
  const strengths = [];

  if (!hasInquiryBtn) issues.push('問い合わせボタンが見当たりません。');
  if (photoCount < 3) issues.push('物件写真が少ない可能性があります。写真が多いほど問い合わせ率が上がります。最低10枚以上、特に外観・リビング・キッチンを1〜3枚目に配置してください。');
  if (!hasAgentInfo) issues.push('担当者・会社情報が弱い可能性があります。顔写真付きのコメントを入れると信頼度が上がります。');
  if (propTitle && propTitle.length < 15) issues.push(`物件タイトルが短い可能性があります（「${propTitle}」）。「相続・住み替え可・価格交渉歓迎」などの訴求ポイントをタイトルに入れてください。`);

  const concreteAction = issues.length > 0
    ? `【修正が必要な箇所】${issues[0]}\n\n【確認する数字】PV数・お気に入り数・問い合わせ数（管理画面で確認）\n\n管理画面のスクショを貼るか、数字を手入力してください。\n\n【テスト期間】修正後14日間で変化を確認`
    : null;

  return {
    ...base,
    propTitle, price, address, isSUUMO, isHOMES, isAthome,
    hasInquiryBtn, hasAgentInfo, photoCount,
    obtained, notObtained,
    issues, strengths, concreteAction,
    channelNote: 'ポータルのPV・お気に入り・問い合わせ数は管理画面でしか確認できません。SUUMO・HOME\'S等の管理画面のスクショを貼るか、数字を手入力してください。',
    channelType: 'portal',
  };
}

// ─── LINE 専用分析 ────────────────────────────────────────────────────────────
function analyzeLine(html, url) {
  const base = extractBaseInfo(html);
  const accountName = extractText(html, '"name":"([^"]{2,50})"') || base.title?.replace(/LINEで送る|LINE.*$/, '').trim() || null;
  const lineDesc = base.description || null;
  const hasFriendAdd = /友だち追加|友達追加|Add friend/i.test(html);
  const hasLineId = /line\.me\/ti\/p\/|lin\.ee\//i.test(url);

  const obtained = [];
  const notObtained = ['友だち数', 'ブロック率', '配信開封率', 'LINE経由問い合わせ数'];

  if (accountName) obtained.push(`アカウント名：「${accountName}」`);
  if (lineDesc) obtained.push('アカウント説明文');
  if (hasFriendAdd) obtained.push('友だち追加ボタンあり');

  const issues = [];
  if (!lineDesc || lineDesc.length < 20) {
    issues.push('LINEアカウントの説明文が短い、または取得できませんでした。「登録したら何が得られるか」を明確に書いてください。');
  }

  return {
    ...base,
    accountName, lineDesc, hasFriendAdd, hasLineId,
    obtained, notObtained, issues,
    channelNote: 'LINE公式アカウントの管理画面数字（友だち数・ブロック率・開封率）は自動取得できません。LINE Official Account Managerのスクショを貼るか、数字を手入力してください。',
    channelType: 'line',
  };
}

// ─── 汎用ページ分析 ──────────────────────────────────────────────────────────
function extractPageInfo(html, url, channelType) {
  // Channel-specific analysis
  if (channelType === 'instagram' || /instagram\.com/i.test(url)) return analyzeInstagram(html, url);
  if (channelType === 'youtube' || /youtube\.com|youtu\.be/i.test(url)) return analyzeYouTube(html, url);
  if (/suumo\.jp|homes\.co\.jp|athome\.co\.jp|rehouse\.co\.jp/i.test(url)) return analyzePortal(html, url);
  if (channelType === 'line_official' || /lin\.ee|line\.me\/ti/i.test(url)) return analyzeLine(html, url);
  // Default: homepage/LP analysis
  return analyzeHomepage(html, url);
}

function getChannelFetchNote(channelType) {
  const restricted = {
    instagram: 'Instagramはログイン不要の公開情報のみ取得しています。管理画面数字（リーチ・プロフィールアクセス等）はインサイト画面のスクショを貼るか手入力してください。',
    facebook: 'Facebookはログインなしでは取得が制限されています。スクショを貼って分析を続けてください。',
    tiktok: 'TikTokは公開ページでも取得が制限される場合があります。スクショを貼って分析を続けてください。',
    x: 'XはBot対策により取得が制限される場合があります。スクショを貼って分析を続けてください。',
    google_analytics: 'Googleアナリティクスは管理画面のため自動取得できません。スクショや手入力で数字を補完してください。',
    google_biz: 'Googleビジネスプロフィールは一部情報のみ取得できます。管理画面の数字はスクショや手入力で補完してください。',
    line_official: 'LINE公式アカウントの管理情報は自動取得できません。管理画面のスクショや手入力で数字を補完してください。',
    youtube: 'YouTubeは公開情報のみ取得しています。再生数・登録者数等はYouTube Studioのスクショを貼るか手入力してください。',
  };
  return restricted[channelType] || null;
}

async function fetchWithRetry(url, maxAttempts = 2) {
  let lastError = null;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch(url, {
        signal: ctrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8',
          'Accept-Encoding': 'gzip, deflate',
          'Cache-Control': 'no-cache',
        },
        redirect: 'follow',
      });
      clearTimeout(timer);
      return { res, error: null };
    } catch (e) {
      lastError = e;
      if (e.name === 'AbortError') break;
    }
  }
  return { res: null, error: lastError };
}

const server = createServer(async (req, res) => {
  cors(res, req);

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  // ─── 診断ツール配信 ────────────────────────────────────────────────────────
  if (req.method === 'GET' && req.url === '/shindan') {
    try {
      const html = readFileSync(SHINDAN_FILE, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch {
      res.writeHead(404); res.end('診断ページが見つかりません');
    }
    return;
  }

  // ─── 診断結果API ────────────────────────────────────────────────────────
  if (req.method === 'GET' && req.url === '/api/shindan/results') {
    return json(res, { results: shindanResults });
  }

  if (req.method === 'GET' && (req.url === '/health' || req.url === '/api/health')) {
    return json(res, { status: 'ok', server: 'online', message: 'URL分析サーバー稼働中', time: new Date().toISOString(), version: '1.2.0', localIp: getLocalIp() });
  }

  // ─── QRリダイレクト（GETリクエスト、ボディなし）──────────────────────────
  if (req.method === 'GET') {
    const redirectMatch = req.url?.match(/^\/r\/([^/?#]+)/);
    if (redirectMatch) {
      const qrId = redirectMatch[1];
      const entry = qrStore[qrId];
      if (!entry) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h2>QRコードが見つかりません</h2><p>リンクが変更された可能性があります。</p>');
        return;
      }
      const ua = req.headers['user-agent'] || '';
      recordScan(qrId, ua, false);
      console.log(`📱 QRスキャン: ${qrId} → ${entry.destinationUrl} (合計${qrStore[qrId].scans}回) [${detectDevice(ua)}]`);
      res.writeHead(302, { Location: entry.destinationUrl, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }

    if (req.url === '/api/qr/counts') {
      const counts = {};
      for (const [id, d] of Object.entries(qrStore)) counts[id] = d.scans ?? 0;
      return json(res, counts);
    }

    // スキャンログ取得
    const logsMatch = req.url?.match(/^\/api\/qr\/logs\/([^/?#]+)/);
    if (logsMatch) {
      const qrId = logsMatch[1];
      const entry = qrStore[qrId];
      if (!entry) return json(res, { scans: 0, lastScannedAt: null, logs: [] });
      return json(res, { scans: entry.scans ?? 0, lastScannedAt: entry.lastScannedAt ?? null, logs: entry.logs ?? [] });
    }
  }

  // テスト計測（POST）
  if (req.method === 'POST' && req.url === '/api/qr/test-scan') {
    let body = '';
    req.on('data', c => body += c);
    await new Promise(r => req.on('end', r));
    let pd = {};
    try { pd = JSON.parse(body); } catch {}
    const { id } = pd;
    if (!id || !qrStore[id]) return json(res, { ok: false, error: 'QRコードが見つかりません' }, 404);
    recordScan(id, 'TestScan/1.0 (テスト読み取り)', true);
    return json(res, { ok: true, scans: qrStore[id].scans });
  }


  if (req.method !== 'POST') return json(res, { error: 'Method not allowed' }, 405);

  let body = '';
  req.on('data', chunk => body += chunk);
  await new Promise(r => req.on('end', r));
  let data = {};
  try { data = JSON.parse(body); } catch { return json(res, { status: 'error', reason: '無効なリクエストです' }, 400); }

  if (req.url === '/api/shindan/submit') {
    const { resultType, answers, answeredAt, ua } = data;
    if (!resultType || !answers) return json(res, { ok: false }, 400);
    const entry = {
      id: `s_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,
      resultType,
      answers,
      answeredAt: answeredAt || new Date().toISOString(),
      ua: (ua || '').slice(0, 120),
    };
    shindanResults.unshift(entry);
    if (shindanResults.length > 1000) shindanResults = shindanResults.slice(0, 1000);
    saveShindanResults(shindanResults);
    console.log(`📋 診断結果保存: 結果${resultType} (合計${shindanResults.length}件)`);
    return json(res, { ok: true, id: entry.id });
  }

  if (req.url === '/api/check-url') {
    const { url } = data;
    if (!url) return json(res, { valid: false, reason: 'URLが入力されていません' });
    if (!isPublicUrl(url)) return json(res, { valid: false, reason: 'URLの形式が正しくありません。http:// または https:// で始まるURLを入力してください' });
    const { res: httpRes, error } = await fetchWithRetry(url, 1);
    if (error || !httpRes) {
      const reason = error?.name === 'AbortError'
        ? '接続がタイムアウトしました。ページが重いか、一時的に開けない状態です'
        : 'このURLに接続できませんでした。URLが正しいか確認してください';
      return json(res, { valid: false, reachable: false, reason });
    }
    return json(res, { valid: true, reachable: true, httpStatus: httpRes.status, finalUrl: httpRes.url, reason: httpRes.status >= 400 ? `ページが見つかりません（ステータス: ${httpRes.status}）` : null });
  }

  if (req.url === '/api/analyze-url') {
    const { url, channelType } = data;
    if (!url) return json(res, { status: 'error', reason: 'URLが入力されていません', alternatives: ['URLを入力してください'] });
    if (!isPublicUrl(url)) {
      return json(res, { status: 'error', reason: 'URLの形式が正しくありません', detail: 'http:// または https:// で始まるURLを入力してください', alternatives: ['URLを修正する'] });
    }

    const channelNote = getChannelFetchNote(channelType) || null;
    const { res: httpRes, error } = await fetchWithRetry(url);

    if (error) {
      const isTimeout = error.name === 'AbortError';
      return json(res, {
        status: 'failed',
        reason: isTimeout ? 'ページの読み込みに時間がかかりすぎました' : 'ページ情報を取得できませんでした',
        detail: isTimeout ? '一時的にページが重いか、外部サービス側で取得を制限している可能性があります' : 'URLが正しいか確認するか、スクショや手入力で分析を続けてください',
        channelNote,
        alternatives: ['URLを確認する', 'もう一度取得する', 'スクショを貼る', '数字を手入力する'],
      });
    }

    if (!httpRes.ok) {
      const statusReasons = {
        403: 'このサービスは外部からの自動取得を制限しています。スクショや手入力で分析を続けてください。',
        404: 'ページが見つかりません。URLが正しいか確認してください。',
        429: 'アクセスが集中しています。しばらく待ってから再試行してください。',
        500: 'サイト側でエラーが発生しています。一時的に開けない状態です。',
      };
      const reason = statusReasons[httpRes.status] || `ページの取得に失敗しました（コード: ${httpRes.status}）`;
      return json(res, { status: httpRes.status === 403 ? 'restricted' : 'failed', httpStatus: httpRes.status, reason, channelNote, alternatives: ['URLを確認する', 'スクショを貼る', '数字を手入力する'] });
    }

    const html = await httpRes.text();
    const info = extractPageInfo(html, url, channelType);
    const fetchedAt = new Date().toISOString();
    const fetchStatus = info.obtained && info.obtained.length >= 3 ? 'success' : 'partial';

    return json(res, { status: fetchStatus, finalUrl: httpRes.url, httpStatus: httpRes.status, channelNote: channelNote || info.channelNote, fetchedAt, ...info });
  }

  // ─── QRトラッキング：登録 ─────────────────────────────────────────────────
  if (req.url === '/api/qr/register' && req.method === 'POST') {
    const { id, destinationUrl } = data;
    if (!id || !destinationUrl) return json(res, { error: 'id と destinationUrl が必要です' }, 400);
    qrStore[id] = { destinationUrl, scans: qrStore[id]?.scans ?? 0, createdAt: qrStore[id]?.createdAt ?? new Date().toISOString() };
    saveQrData(qrStore);
    return json(res, { ok: true, id, trackingPath: `/r/${id}` });
  }

  // ─── QRデータ同期（フロントエンドからの初期化）──────────────────────────
  // サーバー再起動後にフロントのlocalStorageデータでスキャン数を復元する
  if (req.url === '/api/qr/sync' && req.method === 'POST') {
    const { qrCodes } = data; // [{ id, destinationUrl, scans }]
    if (!Array.isArray(qrCodes)) return json(res, { ok: false, error: 'qrCodes配列が必要です' }, 400);
    let updated = 0;
    for (const qr of qrCodes) {
      if (!qr.id || !qr.destinationUrl) continue;
      const existing = qrStore[qr.id];
      const baseScans = Math.max(existing?.scans ?? 0, qr.scans ?? 0);
      qrStore[qr.id] = {
        destinationUrl: qr.destinationUrl,
        scans: baseScans,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        lastScannedAt: existing?.lastScannedAt ?? null,
        logs: existing?.logs ?? [],
      };
      updated++;
    }
    saveQrData(qrStore);
    console.log(`🔄 QRデータ同期: ${updated}件`);
    return json(res, { ok: true, synced: updated });
  }

  json(res, { error: 'Not found' }, 404);
});

server.listen(PORT, '0.0.0.0', () => {
  const localIp = getLocalIp();
  const isCloud = !!process.env.RAILWAY_ENVIRONMENT || !!process.env.RENDER;
  console.log(`✅ URL分析サーバー起動中（v1.3）`);
  if (isCloud) {
    console.log(`   クラウド稼働中: PORT ${PORT}`);
    console.log(`   許可オリジン: ${ALLOWED_ORIGINS.join(', ') || '（環境変数ALLOWED_ORIGINSで設定）'}`);
  } else {
    console.log(`   PC用:    http://localhost:${PORT}`);
    console.log(`   スマホ用: http://${localIp}:${PORT}  ← 同じWi-Fiで接続可能`);
    console.log(`   QRドメイン設定値: http://${localIp}:${PORT}`);
  }
  console.log(`   登録済みQR数: ${Object.keys(qrStore).length}件`);
});
