export type MarketingLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface DiagnosisAnswers {
  // Step1: 基本情報
  yearsInBusiness: string;
  mainArea?: string;
  businessTypes?: string[];
  targetInquiry: string;
  monthlyInquiryTarget?: string;
  monthlyContractTarget?: string;
  monthlyProfitTarget?: string;
  monthlyInquiries: string;
  monthlyContracts: string;
  biggestChallenge: string;
  // Step2: チャネル
  hasWebsite: boolean;
  hasLP?: boolean;
  hasInstagram?: boolean;
  instagramCount?: string;
  hasYoutube?: boolean;
  hasTiktok?: boolean;
  hasLine: boolean;
  lineAccountCount?: string;
  hasGBP?: boolean;
  googleReviews: string;
  hasPortal?: boolean;
  hasFlyer?: boolean;
  hasQRTracking?: boolean;
  hasAds: boolean;
  adChannels?: string[];
  // Step3: 数字管理
  trackInquiriesByChannel?: boolean;
  trackAdCostByChannel?: boolean;
  knowsInquiryCPA?: boolean;
  knowsContractCPA?: boolean;
  knowsConversionSource?: boolean;
  checkHPAccess?: boolean;
  checkLineClicks?: boolean;
  checkFormConversion?: boolean;
  checkInstagramReach?: boolean;
  checkInstagramProfileVisits?: boolean;
  checkInstagramLinkClicks?: boolean;
  checkLineFriends?: boolean;
  checkLineBlockRate?: boolean;
  checkPortalPV?: boolean;
  checkQRScans?: boolean;
  // Step4: PDCA
  weeklyDataCheck?: boolean;
  monthlyROICheck?: boolean;
  comparesBeforeAfter?: boolean;
  stopsBadAds?: boolean;
  shiftsBudgetToGoodChannels?: boolean;
  improvedHPCTA?: boolean;
  improvedInstagram?: boolean;
  improvedLineMessage?: boolean;
  improvedPortalTitle?: boolean;
  improvedFlyerQR?: boolean;
  checksInquiryIncrease?: boolean;
  checksContractIncrease?: boolean;
  // Step5: 仕組み
  hasFollowUpRule?: boolean;
  hasMeetingFlow?: boolean;
  hasContractFlow?: boolean;
  recordsLostReason?: boolean;
  hasReferralSystem?: boolean;
  sendExistingCustomerLine?: boolean;
  hasReviewSystem?: boolean;
  hasPostContractUpsell?: boolean;
  // Legacy
  hasSNS?: boolean;
  hasTestimonials?: boolean;
  hasReferrals?: boolean;
}

export interface DiagnosisScore {
  total: number;
  clarity: number;
  targeting: number;
  trust: number;
  hpFunnel: number;
  sns: number;
  line: number;
  portal: number;
  adROI: number;
  dataTracking: number;
  pdca: number;
  level: MarketingLevel;
  scoredAt: string;
}

export interface FlyerData {
  id: string;
  name: string;
  imageUrl?: string;
  distributeArea: string;
  distributeCount: number;
  distributeDate: string;
  qrScans: number;
  lineRegistrations: number;
  hpVisits: number;
  instagramVisits: number;
  youtubeVisits: number;
  inquiries: number;
  contracts: number;
  notes: string;
  beforeAfter?: { metric: string; before: number; after: number }[];
}

export type QRDestination =
  | 'line' | 'homepage' | 'instagram' | 'youtube' | 'tiktok' | 'x'
  | 'facebook' | 'threads' | 'gbp' | 'googlereview' | 'form' | 'phone'
  | 'appointment' | 'materials' | 'valuation' | 'portal' | 'custom';

export type QRStatus = 'unused' | 'active' | 'distributing' | 'finished' | 'paused' | 'deleted';

export interface QRCodeEntry {
  id: string;
  name: string;
  flyerName: string;
  campaign: string;
  destination: QRDestination;
  destinationUrl: string;
  usage: string;
  target: string;
  area: string;
  plannedCount: number;
  startDate: string;
  endDate: string;
  notes: string;
  trackingUrl: string;
  scans: number;
  arrivals: number;
  lineRegistrations: number;
  inquiries: number;
  appointments: number;
  contracts: number;
  createdAt: string;
  status?: QRStatus;
  includeInAnalysis?: boolean;
  adCost?: number;
  printCost?: number;
  distributionCost?: number;
  ctaText?: string;
  urlChangedAt?: string;
  urlChangedFrom?: string;
}

export interface FlyerEntry {
  id: string;
  name: string;
  imageDataUrl?: string;
  fileType?: string;
  fileName?: string;
  area: string;
  count: number;
  startDate: string;
  endDate: string;
  target: string;
  appeal: string;
  ctaText: string;
  linkedQRIds: string[];
  adCost: number;
  printCost: number;
  distributionCost: number;
  notes: string;
  qrScans: number;
  arrivals: number;
  lineRegistrations: number;
  hpVisits: number;
  formReach: number;
  inquiries: number;
  appointments: number;
  visits: number;
  contracts: number;
  createdAt: string;
  status?: 'active' | 'paused' | 'deleted';
}

export interface AdEntry {
  id: string;
  channel: string;
  campaign: string;
  cost: number;
  startDate: string;
  endDate: string;
  purpose: string;
  target: string;
  destination: string;
  clicks: number;
  inquiries: number;
  visits: number;
  contracts: number;
  revenue: number;
  grossProfit: number;
  notes: string;
  createdAt: string;
}

export interface HomepageData {
  week: string;
  sessions: number;
  users: number;
  lineClicks: number;
  phoneClicks: number;
  formReach: number;
  formComplete: number;
  pages: PageData[];
}

export interface PageData {
  name: string;
  views: number;
  exitRate: number;
  avgTime: number;
  ctaClicks: number;
}

export interface InstagramData {
  week: string;
  reach: number;
  profileVisits: number;
  linkClicks: number;
  followers: number;
  posts: InstagramPost[];
}

export interface InstagramPost {
  id: string;
  date: string;
  type: 'reel' | 'post' | 'story';
  reach: number;
  saves: number;
  shares: number;
  likes: number;
  profileVisits: number;
  linkClicks: number;
  caption: string;
}

export interface IGReelPost {
  id: string;
  caption: string;
  duration_seconds: number;
  published_at: string;
  post_url: string;
  post_type: string;
  views: number;
  reach: number;
  likes: number;
  shares: number;
  follows: number;
  comments: number;
  saves: number;
}

export interface YouTubeData {
  videos: YouTubeVideo[];
}

export interface YouTubeVideo {
  id: string;
  title: string;
  genre: string;
  publishDate: string;
  views: number;
  impressions: number;
  thumbnailCTR: number;
  avgViewDuration: number;
  retentionRate: number;
  likes: number;
  comments: number;
  descriptionClicks: number;
  lineRegistrations: number;
  hpVisits: number;
  inquiries: number;
}

export interface LineData {
  week: string;
  friendsAdded: number;
  blocked: number;
  blockRate: number;
  firstMessageRate: number;
  richMenuClicks: number;
  consultMessages: number;
  valuationRequests: number;
  storeReservations: number;
  broadcasts: LineBroadcast[];
}

export interface LineBroadcast {
  id: string;
  date: string;
  title: string;
  sent: number;
  opened: number;
  clicks: number;
}

export interface PortalData {
  id: string;
  portalName: string;
  portalUrl?: string;
  monthlyCost?: number;
  properties: PropertyData[];
}

export interface PropertyData {
  id: string;
  name: string;
  type: string;
  price: number;
  location: string;
  listedDate: string;
  updatedDate: string;
  views: number;
  inquiries: number;
  favorites: number;
  visits: number;
  contracts: number;
  adCost: number;
  photoCount: number;
  firstPhotoDesc: string;
  propertyUrl?: string;
  notes: string;
  competitors?: PortalCompetitor[];
}

export interface PortalCompetitor {
  company: string;
  title: string;
  catchCopy: string;
  firstPhoto: string;
  photoCount: number;
  inquiries?: number;
}

export interface GoogleBizData {
  week: string;
  searchViews: number;
  mapViews: number;
  routeSearches: number;
  phoneClicks: number;
  websiteClicks: number;
  photoViews: number;
  reviewCount: number;
  reviewRating: number;
  reviewReplyRate: number;
  competitors: CompetitorBizData[];
}

export interface CompetitorBizData {
  name: string;
  reviewCount: number;
  reviewRating: number;
}

export interface CompetitorData {
  id: string;
  name: string;
  websiteUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  googleBizUrl: string;
  notes: string;
  scores: {
    website: number;
    instagram: number;
    youtube: number;
    googleBiz: number;
    portal: number;
  };
  strengths: string[];
  weaknesses: string[];
}

export interface PDCAItem {
  id: string;
  createdAt: string;
  channel: string;
  plan: string;
  planMetric: string;
  planBefore: number;
  planTarget: number;
  do: string;
  doDate: string;
  checkValue?: number;
  checkDate?: string;
  action?: 'continue' | 'watch' | 'switch' | 'improve';
  actionNote?: string;
  status: 'plan' | 'doing' | 'check' | 'action' | 'done';
}

export interface ImprovementTask {
  id: string;
  createdAt: string;
  priority: 1 | 2 | 3;
  channel: string;
  title: string;
  detail: string;
  reason: string;
  expectedMetric: string;
  deadline: string;
  assignee: string;
  status: 'todo' | 'inprogress' | 'done';
  beforeValue?: number;
  afterValue?: number;
  metricName?: string;
  checkWeeks: number;
}

export interface WeeklyReport {
  id: string;
  weekStart: string;
  score: number;
  summary: string;
  good: string[];
  bad: string[];
  bottleneck: string;
  immediateActions: ImprovementTask[];
  watchItems: string[];
  competitorGap: string;
  aiComment?: string;
}

export type LINEAccountRole =
  | 'official' | 'president' | 'sale' | 'inheritance' | 'vacancy'
  | 'purchase' | 'rental' | 'investment' | 'owner' | 'referral'
  | 'existing' | 'recruit' | 'other';

export interface LINEAccount {
  id: string;
  accountName: string;
  role: LINEAccountRole;
  lineId: string;
  friendAddUrl: string;
  manageUrl: string;
  status: 'connected' | 'manual' | 'disconnected';
  operator: string;
  includeInAnalysis: boolean;
  hasAds: boolean;
  notes: string;
  createdAt: string;
  weeklyData: LINEWeeklyData[];
}

export interface LINEWeeklyData {
  week: string;
  friendsAdded: number;
  blocked: number;
  blockRate: number;
  firstMessageRate: number;
  richMenuClicks: number;
  consultMessages: number;
  valuationRequests: number;
  storeReservations: number;
  inquiries: number;
  contracts: number;
  broadcastSent: number;
  broadcastClicks: number;
  broadcastConsults: number;
  adCost: number;
  broadcastCost: number;
  revenue: number;
  grossProfit: number;
}

export type SNSPlatform =
  | 'instagram' | 'youtube' | 'tiktok' | 'x' | 'facebook'
  | 'threads' | 'linevoom' | 'pinterest' | 'note' | 'blog' | 'other';

export type SNSAccountRole =
  | 'official' | 'president' | 'store' | 'sale' | 'inheritance'
  | 'vacancy' | 'purchase' | 'rental' | 'investment' | 'renovation'
  | 'recruit' | 'owner' | 'referral' | 'other';

export interface SNSAccount {
  id: string;
  platform: SNSPlatform;
  accountName: string;
  accountUrl: string;
  role: SNSAccountRole;
  operator: string;
  status: 'connected' | 'manual' | 'disconnected';
  connectionMethod?: 'api' | 'screenshot' | 'manual';
  manageUrl?: string;
  includeInAnalysis: boolean;
  hasAds: boolean;
  notes: string;
  createdAt: string;
  // 週次データ（直近4週分）
  weeklyData: SNSWeeklyData[];
}

export interface SNSWeeklyData {
  week: string; // YYYY-MM-DD
  posts: number;
  impressions: number;
  reach: number;
  clicks: number;
  profileVisits: number;
  linkClicks: number;
  saves: number;
  shares: number;
  comments: number;
  followersGained: number;
  lineRegistrations: number;
  hpVisits: number;
  inquiries: number;
  appointments: number;
  visits: number;
  contracts: number;
  adCost: number;
}

// ---- チャネル登録型 ----

export type ChannelCategoryType =
  | 'instagram' | 'youtube' | 'tiktok' | 'x' | 'facebook' | 'threads'
  | 'linevoom' | 'note' | 'blog'
  | 'homepage' | 'lp' | 'inquiry_form' | 'appointment'
  | 'line_official'
  | 'suumo' | 'homes' | 'athome' | 'yahoo_fudosan' | 'ouchino'
  | 'rakumachi' | 'kenbiya' | 'fudosan_invest'
  | 'google_biz' | 'google_analytics' | 'google_review'
  | 'qr_flyer'
  | 'ad_account'
  | 'other';

export type DataInputMethod = 'url_only' | 'manual' | 'screenshot' | 'csv' | 'api';

export interface ChannelUrlContentCheck {
  category: string;
  item: string;
  importance: 'critical' | 'high' | 'medium';
}

export interface ChannelUrlAnalysis {
  contentChecklist: ChannelUrlContentCheck[];
  missingNumbers: string[];
  nextActions: string[];
  warnPoints: string[];
  goodPoints: string[];
  summary: string;
  analyzedAt: string;
}

export interface RegisteredChannel {
  id: string;
  type: ChannelCategoryType;
  name: string;
  url: string;
  manageUrl?: string;
  role?: string;
  dataMethod: DataInputMethod;
  level: 0 | 1 | 2 | 3 | 4 | 5;
  urlAnalysis?: ChannelUrlAnalysis;
  lastAnalyzedAt?: string;
  notes: string;
  createdAt: string;
  includeInAnalysis: boolean;
  linkedDataId?: string;
  screenshots?: string[];          // base64 image data URLs
  manualNumbers?: Record<string, number>; // channel-specific manually entered numbers
  operator?: string;               // 担当者
  status: 'active' | 'paused';
  serverFetchResult?: unknown; // result from server URL analysis (ServerFetchResult)
}

// ---- 分析エンジン型 ----

export type AnalysisLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type AnalysisAccuracy = 'high' | 'medium' | 'low' | 'none';

export interface AnalysisIssue {
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'funnel' | 'content' | 'cta' | 'data_missing' | 'cost' | 'engagement' | 'conversion';
  title: string;
  evidence: string;
  recommendation: string;
  checkAfterDays: number;
  successCriteria: string;
  metric?: { name: string; current: number; benchmark: number; unit: string };
}

export interface ChannelAnalysisResult {
  channelType: 'sns' | 'line' | 'homepage' | 'portal' | 'googlebiz' | 'ad' | 'flyer' | 'qr';
  channelId: string;
  channelName: string;
  level: AnalysisLevel;
  accuracy: AnalysisAccuracy;
  dataSource: string[];
  issues: AnalysisIssue[];
  positives: string[];
  summary: string;
  funnelSteps?: { label: string; value: number; rate?: number; isBottleneck?: boolean }[];
  pdcaSuggestions: {
    title: string;
    channel: string;
    plan: string;
    metric: string;
    before: number;
    target: number;
    checkAfterDays: number;
  }[];
  missingData: string[];
  analyzedAt: string;
}

export interface AnalysisSchedule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'manual';
  dayOfWeek?: number; // 0=Sunday
  lastRunAt?: string;
  nextRunAt?: string;
}

// ---- AppState ----

export interface AppState {
  diagnosed: boolean;
  level: MarketingLevel;
  diagnosisAnswers?: DiagnosisAnswers;
  diagnosisScore?: DiagnosisScore;
  flyers: FlyerData[];
  qrCodes: QRCodeEntry[];
  flyerEntries: FlyerEntry[];
  adEntries: AdEntry[];
  snsAccounts: SNSAccount[];
  lineAccounts: LINEAccount[];
  homepageData: HomepageData[];
  instagramData: InstagramData[];
  instagramPosts?: IGReelPost[];
  youtubeData: YouTubeData;
  lineData: LineData[];
  portalData: PortalData[];
  googleBizData: GoogleBizData[];
  competitors: CompetitorData[];
  pdcaItems: PDCAItem[];
  tasks: ImprovementTask[];
  weeklyReports: WeeklyReport[];
  companyName: string;
  publicDomain?: string;
  registeredChannels: RegisteredChannel[];
  analysisSchedule?: AnalysisSchedule;
  lastAnalysisResults?: ChannelAnalysisResult[];
  lastFullAnalysisAt?: string;
}
