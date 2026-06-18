import type {
  AppState, SNSAccount, LINEAccount, AdEntry, FlyerEntry,
  HomepageData, GoogleBizData, PortalData,
  ChannelAnalysisResult, AnalysisIssue, AnalysisLevel, AnalysisAccuracy,
} from '../types';

// ── 業界ベンチマーク（不動産会社） ─────────────────────────────
const BM = {
  instagram: { profileRate: 3.0, linkClickRate: 0.5, lineRate: 0.1, inquiryRate: 0.02, postsPerWeek: 3 },
  youtube: { ctr: 4.0, retentionRate: 40, inquiryPerVideo: 0.1 },
  line: { blockRate: 5.0, messageRate: 10.0, richMenuRate: 15.0 },
  homepage: { lineClickRate: 5.0, formCompleteRate: 1.5 },
  ad: { maxCPL: 30000, minCTR: 1.0, minROI: 3.0 },
  flyer: { responseRate: 0.3, inquiryRate: 0.05 },
  portal: { inquiryRate: 2.0 },
  google: { minReviews: 20, minRating: 4.0, replyRate: 80 },
};

// ── 共通ヘルパー ────────────────────────────────────────────────
function pct(val: number, total: number) { return total > 0 ? val / total * 100 : 0; }
function fmtPct(v: number, d = 1) { return `${v.toFixed(d)}%`; }

function issue(
  severity: AnalysisIssue['severity'],
  category: AnalysisIssue['category'],
  title: string,
  evidence: string,
  recommendation: string,
  checkAfterDays: number,
  successCriteria: string,
  metric?: AnalysisIssue['metric'],
): AnalysisIssue {
  return { severity, category, title, evidence, recommendation, checkAfterDays, successCriteria, metric };
}

function buildPdca(
  issues: AnalysisIssue[],
  channelName: string,
  maxCount = 2,
) {
  return issues
    .filter(i => i.severity === 'critical' || i.severity === 'high')
    .slice(0, maxCount)
    .map(i => ({
      title: i.title,
      channel: channelName,
      plan: i.recommendation,
      metric: i.metric?.name ?? '問い合わせ数',
      before: i.metric?.current ?? 0,
      target: i.metric?.benchmark ?? 1,
      checkAfterDays: i.checkAfterDays,
    }));
}

function platformLabel(p: string) {
  const m: Record<string, string> = {
    instagram: 'Instagram', youtube: 'YouTube', tiktok: 'TikTok',
    x: 'X', facebook: 'Facebook', threads: 'Threads', linevoom: 'LINE VOOM',
    pinterest: 'Pinterest', note: 'note', blog: 'ブログ', other: 'その他',
  };
  return m[p] ?? p;
}

function accuracy(level: AnalysisLevel): AnalysisAccuracy {
  if (level >= 4) return 'high';
  if (level >= 2) return 'medium';
  if (level >= 1) return 'low';
  return 'none';
}

// ── SNS Analysis ─────────────────────────────────────────────────
function getSNSLevel(acc: SNSAccount): AnalysisLevel {
  const hasUrl = !!acc.accountUrl;
  const hasData = acc.weeklyData.length > 0;
  if (!hasUrl && !hasData) return 0;
  if (hasUrl && !hasData) return 1;
  const w = acc.weeklyData[0];
  const hasConv = (w?.lineRegistrations ?? 0) > 0 || (w?.inquiries ?? 0) > 0;
  const isConnected = acc.status === 'connected';
  if (isConnected) return hasConv ? 5 : 4;
  return hasConv ? 3 : 2;
}

export function analyzeSNSAccount(acc: SNSAccount): ChannelAnalysisResult {
  const level = getSNSLevel(acc);
  const issues: AnalysisIssue[] = [];
  const positives: string[] = [];
  const missingData: string[] = [];
  const dataSource: string[] = [];
  const channelName = `${platformLabel(acc.platform)} / ${acc.accountName}`;

  if (acc.accountUrl) dataSource.push('アカウントURL登録済み');

  if (acc.weeklyData.length === 0) {
    missingData.push('週次データ（リーチ・LINE登録・問い合わせ数）');
    return {
      channelType: 'sns', channelId: acc.id, channelName, level,
      accuracy: 'none', dataSource,
      issues: [issue('high', 'data_missing', '週次データが未入力です',
        '週次データ: 0件',
        `${platformLabel(acc.platform)}のインサイト画面からリーチ・プロフィールアクセス・LINE登録数・問い合わせ数を入力してください。`,
        7, '週次データが1週分以上入力されていること')],
      positives: [], summary: 'データ未入力のため分析できません。',
      funnelSteps: [], pdcaSuggestions: [], missingData,
      analyzedAt: new Date().toISOString(),
    };
  }

  const methodLabel = acc.connectionMethod === 'api' ? '公式連携'
    : acc.connectionMethod === 'screenshot' ? 'スクショ入力' : '手入力';
  dataSource.push(`週次データ（${methodLabel}）`);

  const w = acc.weeklyData[0];
  const prev = acc.weeklyData[1];
  const reach = w.reach;

  // 不足データの検出
  if (reach > 0) {
    if (!w.lineRegistrations) missingData.push('LINE登録数');
    if (!w.inquiries) missingData.push('問い合わせ数');
    if (!w.profileVisits) missingData.push('プロフィールアクセス数');
  }

  // ── リーチ ─────────────────────────
  if (reach === 0) {
    issues.push(issue('critical', 'engagement', 'リーチ数が0件です',
      'リーチ: 0件',
      'リール投稿を週3本以上行い、ハッシュタグを10〜15個付けてください。投稿直後1時間のコメントへの返信がリーチを伸ばします。',
      7, 'リーチが週300件以上になること'));
  } else {
    // プロフィールアクセス率
    if (w.profileVisits > 0) {
      const r = pct(w.profileVisits, reach);
      if (r < BM.instagram.profileRate) {
        issues.push(issue('high', 'funnel', 'プロフィールへの誘導が弱い',
          `リーチ${reach.toLocaleString()}件 → プロフィール${w.profileVisits}件（${fmtPct(r)}）。目安: 3%以上`,
          `投稿の文末に毎回「プロフィールのリンクから無料相談できます」と記載してください。投稿1枚目で「${acc.role === 'sale' ? '売却価格を無料で確認' : '専門家に直接相談'}」と伝えてください。`,
          14, 'プロフィールアクセス率が3%以上になること',
          { name: 'プロフィールアクセス率', current: r, benchmark: BM.instagram.profileRate, unit: '%' }));
      } else {
        positives.push(`プロフィールアクセス率${fmtPct(r)}（目安3%以上クリア）`);
      }
    }

    // LINE登録率
    const lineRate = pct(w.lineRegistrations, reach);
    if (lineRate < BM.instagram.lineRate) {
      const sv: AnalysisIssue['severity'] = lineRate < 0.03 ? 'critical' : 'high';
      issues.push(issue(sv, 'conversion', 'LINE登録率が目標を下回っています',
        `リーチ${reach.toLocaleString()}件 → LINE登録${w.lineRegistrations}件（${fmtPct(lineRate, 2)}）。目標: 0.1%以上`,
        'プロフィールのLINEリンクを最上部に置き「登録で○○無料」など特典を明記してください。ストーリーズで週2回「LINE相談」を誘導する投稿を入れてください。',
        14, 'LINE登録率が0.1%以上になること',
        { name: 'LINE登録率', current: lineRate, benchmark: BM.instagram.lineRate, unit: '%' }));
    } else if (w.lineRegistrations > 0) {
      positives.push(`LINE登録率${fmtPct(lineRate, 2)}（目標0.1%達成）`);
    }

    // 問い合わせ
    if (w.inquiries > 0) {
      positives.push(`問い合わせ${w.inquiries}件発生（成果が出ています）`);
    } else if (reach > 1000) {
      issues.push(issue('high', 'conversion', 'リーチあるが問い合わせ0件',
        `リーチ${reach.toLocaleString()}件 → 問い合わせ0件`,
        'LINE登録後に自動メッセージで「無料査定の申し込みはこちら」と送っているか確認してください。投稿のCTAを「詳しくはプロフィールから」ではなく「今すぐLINEで相談」に変えてください。',
        14, 'LINE登録または問い合わせが週1件以上発生すること'));
    }
  }

  // 投稿頻度
  if (w.posts === 0) {
    issues.push(issue('critical', 'engagement', 'この週は投稿が0本です',
      '週次投稿数: 0件',
      'Instagramは継続投稿が命です。最低でも週3本（リール中心）を維持してください。「相続した実家どうする？」「売却前に知るべき3つのこと」など課題解決型タイトルが効果的です。',
      7, '週3本以上の投稿が継続できること'));
  } else if (w.posts < 3) {
    issues.push(issue('medium', 'engagement', `投稿頻度が低い（週${w.posts}本）`,
      `週次投稿数: ${w.posts}本 / 推奨: 3本以上`,
      '投稿テーマを月初に20個リストアップし、週3本のスケジュールを固定してください。リールは保存・シェアが多くリーチ拡大に最も効果的です。',
      14, '週3本以上の投稿が継続できること'));
  } else {
    positives.push(`週${w.posts}本の投稿を維持しています`);
  }

  // 広告費
  if (w.adCost > 0) {
    if (w.inquiries === 0) {
      issues.push(issue('critical', 'cost', `広告費${w.adCost.toLocaleString()}円で問い合わせ0件`,
        `広告費: ${w.adCost.toLocaleString()}円 / 問い合わせ: 0件`,
        '広告のターゲット、クリエイティブ、遷移先LP（LINE or フォーム）を全て見直してください。遷移先がInstagramトップではなくLINEに直接つながっているか確認してください。',
        7, '問い合わせ単価が30,000円以下になること',
        { name: '問い合わせ単価', current: 0, benchmark: 30000, unit: '円' }));
    } else {
      const cpl = w.adCost / w.inquiries;
      if (cpl > BM.ad.maxCPL) {
        issues.push(issue('high', 'cost', `問い合わせ単価が高すぎます（${cpl.toLocaleString()}円）`,
          `広告費${w.adCost.toLocaleString()}円 / 問い合わせ${w.inquiries}件 = 単価${cpl.toLocaleString()}円（目安: 30,000円以下）`,
          'クリエイティブのA/Bテストを実施し、CTRが低い素材を差し替えてください。ターゲット年齢・地域を絞り込むとCPLが改善するケースが多いです。',
          14, '問い合わせ単価が30,000円以下になること',
          { name: '問い合わせ単価', current: cpl, benchmark: BM.ad.maxCPL, unit: '円' }));
      } else {
        positives.push(`広告の問い合わせ単価${cpl.toLocaleString()}円（目安30,000円以内）`);
      }
    }
  }

  // 前週比
  if (prev && reach > 0 && prev.reach > 0) {
    const chg = pct(w.reach - prev.reach, prev.reach);
    if (chg < -20) {
      issues.push(issue('medium', 'engagement', `リーチが先週比${chg.toFixed(0)}%減少`,
        `先週: ${prev.reach.toLocaleString()}件 → 今週: ${reach.toLocaleString()}件`,
        'リーチ急減の主な原因は「投稿頻度の低下」「リール未投稿」「ハッシュタグの固定化」です。今週はリール動画を2本以上投稿してください。',
        7, 'リーチが前週比以上になること'));
    } else if (chg > 20) {
      positives.push(`リーチが先週比+${chg.toFixed(0)}%増加傾向`);
    }
  }

  // ファネルステップ
  const funnelSteps = [
    { label: 'リーチ', value: reach },
    ...(w.profileVisits > 0 ? [{ label: 'プロフィール', value: w.profileVisits, rate: pct(w.profileVisits, reach), isBottleneck: pct(w.profileVisits, reach) < BM.instagram.profileRate }] : []),
    ...(w.linkClicks > 0 ? [{ label: 'リンクClick', value: w.linkClicks, rate: pct(w.linkClicks, reach) }] : []),
    { label: 'LINE登録', value: w.lineRegistrations, rate: pct(w.lineRegistrations, reach), isBottleneck: pct(w.lineRegistrations, reach) < BM.instagram.lineRate },
    { label: '問い合わせ', value: w.inquiries, rate: w.lineRegistrations > 0 ? pct(w.inquiries, w.lineRegistrations) : 0 },
    { label: '来店', value: w.visits },
    { label: '成約', value: w.contracts },
  ];

  const criticalCount = issues.filter(i => i.severity === 'critical').length;
  const highCount = issues.filter(i => i.severity === 'high').length;
  const summary = criticalCount > 0
    ? `重大な課題が${criticalCount}件あります。${reach === 0 ? 'まず投稿継続とリーチ改善が最優先です。' : reach > 500 && w.inquiries === 0 ? `リーチ${reach.toLocaleString()}件ありますが問い合わせにつながっていません。` : ''}`
    : highCount > 0 ? `改善が必要な項目が${highCount}件あります。`
    : positives.length > 0 ? `数字は概ね目標範囲内です。` : 'データが不足しています。';

  return {
    channelType: 'sns', channelId: acc.id, channelName, level,
    accuracy: accuracy(level), dataSource, issues, positives, summary,
    funnelSteps, pdcaSuggestions: buildPdca(issues, channelName),
    missingData, analyzedAt: new Date().toISOString(),
  };
}

// ── LINE Analysis ─────────────────────────────────────────────────
function getLINELevel(acc: LINEAccount): AnalysisLevel {
  const hasUrl = !!acc.friendAddUrl;
  const hasData = acc.weeklyData.length > 0;
  if (!hasUrl && !hasData) return 0;
  if (hasUrl && !hasData) return 1;
  const w = acc.weeklyData[0];
  const hasConv = (w?.inquiries ?? 0) > 0;
  if (acc.status === 'connected') return hasConv ? 5 : 4;
  return hasConv ? 3 : 2;
}

export function analyzeLINEAccount(acc: LINEAccount): ChannelAnalysisResult {
  const level = getLINELevel(acc);
  const issues: AnalysisIssue[] = [];
  const positives: string[] = [];
  const missingData: string[] = [];
  const dataSource: string[] = [];
  const channelName = `LINE / ${acc.accountName}`;

  if (acc.friendAddUrl) dataSource.push('友だち追加URL登録済み');

  if (acc.weeklyData.length === 0) {
    missingData.push('週次データ');
    return {
      channelType: 'line', channelId: acc.id, channelName, level,
      accuracy: 'none', dataSource,
      issues: [issue('high', 'data_missing', 'LINEの週次データが未入力です',
        '週次データ: 0件',
        'LINE管理画面から「友だち追加数」「ブロック数」「リッチメニュークリック数」「相談メッセージ数」を入力してください。',
        7, '週次データが1週分以上入力されていること')],
      positives: [], summary: 'データ未入力のため分析できません。',
      pdcaSuggestions: [], missingData, analyzedAt: new Date().toISOString(),
    };
  }

  const methodLabel = acc.status === 'connected' ? '公式連携' : '手入力';
  dataSource.push(`週次データ（${methodLabel}）`);
  const w = acc.weeklyData[0];

  // ブロック率
  const friends = w.friendsAdded;
  if (w.blocked > 0 && friends > 0) {
    const blockRate = pct(w.blocked, friends);
    if (blockRate > BM.line.blockRate) {
      issues.push(issue('high', 'engagement', `ブロック率が高い（${fmtPct(blockRate)}）`,
        `友だち追加${friends}件 / ブロック${w.blocked}件（${fmtPct(blockRate)}）。目安: 5%以下`,
        '登録直後のメッセージが売り込み色が強い場合、ブロック率が上がります。「まず役立つ情報をお届けします」という初回メッセージに変え、頻度を週1回以下にしてください。',
        14, 'ブロック率が5%以下になること',
        { name: 'ブロック率', current: blockRate, benchmark: BM.line.blockRate, unit: '%' }));
    } else {
      positives.push(`ブロック率${fmtPct(blockRate)}（目安5%以下クリア）`);
    }
  }

  // 相談メッセージ
  if (w.consultMessages === 0 && friends > 5) {
    issues.push(issue('high', 'conversion', '友だちはいるが相談メッセージが0件',
      `友だち追加${friends}件 / 相談メッセージ0件`,
      'リッチメニューに「無料相談する」ボタンを大きく配置してください。登録後3日目に「何かお悩みはありますか？」という自動メッセージを送る設定を入れてください。',
      14, '週1件以上の相談メッセージが発生すること'));
  } else if (w.consultMessages > 0) {
    positives.push(`相談メッセージ${w.consultMessages}件（LINEが問い合わせ窓口として機能しています）`);
  }

  // 問い合わせ
  if (w.inquiries > 0) {
    positives.push(`LINE経由で問い合わせ${w.inquiries}件`);
  }

  if (!w.inquiries) missingData.push('問い合わせ数（LINE経由）');
  if (!w.richMenuClicks) missingData.push('リッチメニュークリック数');

  const summary = issues.length === 0
    ? 'LINEは概ね正常に機能しています。'
    : `改善が必要な項目が${issues.length}件あります。`;

  return {
    channelType: 'line', channelId: acc.id, channelName, level,
    accuracy: accuracy(level), dataSource, issues, positives, summary,
    pdcaSuggestions: buildPdca(issues, channelName),
    missingData, analyzedAt: new Date().toISOString(),
  };
}

// ── Ad Analysis ───────────────────────────────────────────────────
export function analyzeAdEntries(entries: AdEntry[]): ChannelAnalysisResult | null {
  if (entries.length === 0) return null;
  const issues: AnalysisIssue[] = [];
  const positives: string[] = [];
  const missingData: string[] = [];
  const channelName = '広告費・ROI';

  const totalCost = entries.reduce((s, e) => s + e.cost, 0);
  const totalInquiries = entries.reduce((s, e) => s + e.inquiries, 0);
  const totalContracts = entries.reduce((s, e) => s + e.contracts, 0);
  const totalRevenue = entries.reduce((s, e) => s + e.revenue, 0);

  const cpl = totalInquiries > 0 ? totalCost / totalInquiries : 0;
  const roi = totalCost > 0 && totalRevenue > 0 ? totalRevenue / totalCost : 0;

  if (totalInquiries === 0) {
    missingData.push('問い合わせ数');
    issues.push(issue('high', 'data_missing', '問い合わせ数が未入力です',
      `広告費合計: ${totalCost.toLocaleString()}円 / 問い合わせ: 未入力`,
      '各広告エントリーの「問い合わせ数」を入力してください。問い合わせ単価を計算するために必要です。',
      7, '問い合わせ数が入力されていること'));
  } else if (cpl > BM.ad.maxCPL) {
    issues.push(issue('critical', 'cost', `問い合わせ単価が高すぎます（${cpl.toLocaleString()}円）`,
      `広告費${totalCost.toLocaleString()}円 / 問い合わせ${totalInquiries}件 = ${cpl.toLocaleString()}円（目安: 30,000円以下）`,
      '最も単価が高い広告のクリエイティブ・ターゲット・遷移先を見直してください。効果の低い広告を停止し、成果の出ているものに予算を集中してください。',
      14, '問い合わせ単価が30,000円以下になること',
      { name: '問い合わせ単価', current: cpl, benchmark: BM.ad.maxCPL, unit: '円' }));
  } else {
    positives.push(`問い合わせ単価${cpl.toLocaleString()}円（目安30,000円以内）`);
  }

  if (roi > 0) {
    if (roi < BM.ad.minROI) {
      issues.push(issue('high', 'cost', `広告ROIが目標を下回っています（${roi.toFixed(1)}倍）`,
        `広告費${totalCost.toLocaleString()}円 / 売上${totalRevenue.toLocaleString()}円 = ROI ${roi.toFixed(1)}倍（目標: 3倍以上）`,
        '成約数が少ないか、成約単価が低い可能性があります。成約に至るまでの商談フローを見直してください。',
        30, 'ROIが3倍以上になること',
        { name: 'ROI', current: roi, benchmark: BM.ad.minROI, unit: '倍' }));
    } else {
      positives.push(`ROI ${roi.toFixed(1)}倍（目標3倍以上クリア）`);
    }
  } else {
    missingData.push('売上・粗利');
  }

  if (totalContracts > 0 && totalInquiries > 0) {
    positives.push(`成約率${fmtPct(pct(totalContracts, totalInquiries))}（問い合わせ${totalInquiries}件 → 成約${totalContracts}件）`);
  }

  const level: AnalysisLevel = totalRevenue > 0 ? 5 : totalContracts > 0 ? 4 : totalInquiries > 0 ? 3 : 2;

  return {
    channelType: 'ad', channelId: 'ad', channelName, level,
    accuracy: accuracy(level),
    dataSource: [`広告エントリー${entries.length}件（手入力）`],
    issues, positives,
    summary: issues.find(i => i.severity === 'critical')
      ? `重大な課題があります。広告費${totalCost.toLocaleString()}円に対する成果を要確認。`
      : `広告費合計${totalCost.toLocaleString()}円。問い合わせ${totalInquiries}件、成約${totalContracts}件。`,
    pdcaSuggestions: buildPdca(issues, channelName),
    missingData, analyzedAt: new Date().toISOString(),
  };
}

// ── Flyer Analysis ────────────────────────────────────────────────
export function analyzeFlyerEntries(entries: FlyerEntry[]): ChannelAnalysisResult | null {
  if (entries.length === 0) return null;
  const issues: AnalysisIssue[] = [];
  const positives: string[] = [];
  const missingData: string[] = [];
  const channelName = 'チラシ';

  const totalCount = entries.reduce((s, e) => s + e.count, 0);
  const totalInquiries = entries.reduce((s, e) => s + e.inquiries, 0);
  const totalArrivals = entries.reduce((s, e) => s + e.arrivals, 0);
  const totalCost = entries.reduce((s, e) => s + e.adCost + e.printCost + e.distributionCost, 0);

  const responseRate = pct(totalArrivals, totalCount);

  if (totalArrivals === 0 && totalInquiries === 0) {
    missingData.push('反応数（QRスキャン・問い合わせ）');
    issues.push(issue('medium', 'data_missing', '配布結果の数字が未入力です',
      `配布${totalCount.toLocaleString()}枚 / 反応数: 未入力`,
      '各チラシの「QRスキャン数」「問い合わせ数」を入力してください。QRコードを設置するとリアルタイムで反応数が分かります。',
      7, '反応数が入力されていること'));
  } else {
    if (responseRate < BM.flyer.responseRate) {
      issues.push(issue('medium', 'funnel', `チラシ反応率が低い（${fmtPct(responseRate, 2)}）`,
        `配布${totalCount.toLocaleString()}枚 / QRスキャン等${totalArrivals}件（${fmtPct(responseRate, 2)}）。目安: 0.3%以上`,
        'チラシのファーストビューに「売却無料相談」「空き家どうする？」など直接的な課題を大きく載せてください。QRコードのCTAを「今すぐLINEで無料相談」に変えてください。',
        30, 'チラシ反応率が0.3%以上になること',
        { name: 'チラシ反応率', current: responseRate, benchmark: BM.flyer.responseRate, unit: '%' }));
    } else {
      positives.push(`チラシ反応率${fmtPct(responseRate, 2)}（目安0.3%以上クリア）`);
    }

    if (totalInquiries > 0) {
      positives.push(`チラシ経由で問い合わせ${totalInquiries}件`);
    }
  }

  if (totalCost > 0 && totalInquiries > 0) {
    const cpl = totalCost / totalInquiries;
    if (cpl > BM.ad.maxCPL) {
      issues.push(issue('high', 'cost', `チラシの問い合わせ単価が高い（${cpl.toLocaleString()}円）`,
        `総費用${totalCost.toLocaleString()}円 / 問い合わせ${totalInquiries}件 = 単価${cpl.toLocaleString()}円`,
        'チラシの内容改善（タイトル・CTA・配布エリア絞り込み）または枚数を減らし、デジタル広告との組み合わせを検討してください。',
        30, '問い合わせ単価が30,000円以下になること',
        { name: '問い合わせ単価', current: cpl, benchmark: BM.ad.maxCPL, unit: '円' }));
    }
  }

  const level: AnalysisLevel = totalInquiries > 0 ? 3 : totalArrivals > 0 ? 2 : 1;

  return {
    channelType: 'flyer', channelId: 'flyer', channelName, level,
    accuracy: accuracy(level),
    dataSource: [`チラシ${entries.length}件（手入力）`],
    issues, positives,
    summary: `配布${totalCount.toLocaleString()}枚。問い合わせ${totalInquiries}件、反応${totalArrivals}件。`,
    pdcaSuggestions: buildPdca(issues, channelName),
    missingData, analyzedAt: new Date().toISOString(),
  };
}

// ── Homepage Analysis ─────────────────────────────────────────────
export function analyzeHomepageData(data: HomepageData[]): ChannelAnalysisResult | null {
  if (data.length === 0) return null;
  const issues: AnalysisIssue[] = [];
  const positives: string[] = [];
  const missingData: string[] = [];
  const channelName = 'ホームページ';
  const latest = data[0];

  const lineClickRate = pct(latest.lineClicks, latest.sessions);
  const formCompleteRate = pct(latest.formComplete, latest.sessions);

  if (lineClickRate < BM.homepage.lineClickRate) {
    issues.push(issue(lineClickRate < 2 ? 'critical' : 'high', 'cta', `LINEクリック率が低い（${fmtPct(lineClickRate)}）`,
      `セッション${latest.sessions.toLocaleString()} / LINEクリック${latest.lineClicks}件（${fmtPct(lineClickRate)}）。目安: 5%以上`,
      'スマホ画面の下部にLINE固定バナーを設置してください。ファーストビューにもLINE誘導ボタンを追加し「無料相談はこちら」という文言にしてください。',
      14, 'LINEクリック率が5%以上になること',
      { name: 'LINEクリック率', current: lineClickRate, benchmark: BM.homepage.lineClickRate, unit: '%' }));
  } else {
    positives.push(`LINEクリック率${fmtPct(lineClickRate)}（目安5%以上クリア）`);
  }

  if (latest.formReach > 0 && latest.formComplete > 0) {
    const completionRate = pct(latest.formComplete, latest.formReach);
    if (completionRate < 50) {
      issues.push(issue('medium', 'funnel', `フォーム離脱率が高い（完了率${fmtPct(completionRate)}）`,
        `フォーム到達${latest.formReach}件 / 完了${latest.formComplete}件（${fmtPct(completionRate)}）`,
        'フォームの項目数を5つ以下に減らし、「必須」マークを最小限にしてください。「名前・電話番号・相談内容」の3項目だけにすると完了率が上がります。',
        14, 'フォーム完了率が50%以上になること'));
    } else {
      positives.push(`フォーム完了率${fmtPct(completionRate)}（良好）`);
    }
  }

  if (formCompleteRate < BM.homepage.formCompleteRate) {
    missingData.push('ページ別PV・滞在時間・直帰率');
  }

  if (latest.sessions === 0) {
    issues.push(issue('critical', 'engagement', 'HPへのアクセスが0件',
      'セッション数: 0件',
      'SNS・LINE・チラシからHPへの導線があるか確認してください。Googleビジネスプロフィールにもホームページリンクを設定してください。',
      14, 'セッション数が週50件以上になること'));
  } else {
    positives.push(`週${latest.sessions.toLocaleString()}セッションのアクセスがあります`);
  }

  const level: AnalysisLevel = latest.formComplete > 0 ? 4 : latest.lineClicks > 0 ? 3 : latest.sessions > 0 ? 2 : 1;

  return {
    channelType: 'homepage', channelId: 'homepage', channelName, level,
    accuracy: accuracy(level),
    dataSource: [`週次データ${data.length}週分（手入力）`],
    issues, positives,
    summary: `週${latest.sessions.toLocaleString()}セッション。LINE${latest.lineClicks}クリック、問い合わせ${latest.formComplete}件。`,
    funnelSteps: [
      { label: 'セッション', value: latest.sessions },
      { label: 'LINE Click', value: latest.lineClicks, rate: lineClickRate, isBottleneck: lineClickRate < BM.homepage.lineClickRate },
      { label: 'フォーム到達', value: latest.formReach, rate: pct(latest.formReach, latest.sessions) },
      { label: 'フォーム完了', value: latest.formComplete, rate: latest.formReach > 0 ? pct(latest.formComplete, latest.formReach) : 0 },
    ],
    pdcaSuggestions: buildPdca(issues, channelName),
    missingData, analyzedAt: new Date().toISOString(),
  };
}

// ── Google Biz Analysis ───────────────────────────────────────────
export function analyzeGoogleBiz(data: GoogleBizData[]): ChannelAnalysisResult | null {
  if (data.length === 0) return null;
  const issues: AnalysisIssue[] = [];
  const positives: string[] = [];
  const channelName = 'Googleビジネスプロフィール';
  const latest = data[0];

  if (latest.reviewCount < BM.google.minReviews) {
    issues.push(issue(latest.reviewCount < 5 ? 'critical' : 'high', 'content', `口コミ数が少ない（${latest.reviewCount}件）`,
      `口コミ数: ${latest.reviewCount}件（目安: 20件以上）`,
      '成約したお客様に「Googleマップで口コミをお願いします」とLINEで一言送ってください。QRコードを印刷して手渡しするのも効果的です。口コミ1件追加ごとに検索順位が改善します。',
      30, '口コミが20件以上になること',
      { name: '口コミ数', current: latest.reviewCount, benchmark: BM.google.minReviews, unit: '件' }));
  } else {
    positives.push(`口コミ${latest.reviewCount}件（目安20件以上クリア）`);
  }

  if (latest.reviewRating < BM.google.minRating) {
    issues.push(issue('high', 'content', `評価が低い（${latest.reviewRating.toFixed(1)}点）`,
      `評価: ${latest.reviewRating.toFixed(1)}点（目安: 4.0以上）`,
      '低評価の口コミには丁寧に返信し、具体的な改善策を記載してください。社内でよくある不満点を確認し、サービス改善につなげてください。',
      30, '評価が4.0以上になること',
      { name: '評価', current: latest.reviewRating, benchmark: BM.google.minRating, unit: '点' }));
  } else {
    positives.push(`評価${latest.reviewRating.toFixed(1)}点（目安4.0以上）`);
  }

  if (latest.reviewReplyRate < BM.google.replyRate) {
    issues.push(issue('medium', 'content', `口コミ返信率が低い（${fmtPct(latest.reviewReplyRate)}）`,
      `返信率: ${fmtPct(latest.reviewReplyRate)}（目安: 80%以上）`,
      '毎週1回、未返信の口コミを確認して返信してください。良い口コミへの返信も「ありがとうございます。また何かあればお気軽にご連絡ください」と丁寧に行ってください。',
      14, '返信率が80%以上になること'));
  } else if (latest.reviewReplyRate > 0) {
    positives.push(`口コミ返信率${fmtPct(latest.reviewReplyRate)}（目安80%以上クリア）`);
  }

  if (latest.websiteClicks > 0) positives.push(`ウェブサイトクリック${latest.websiteClicks}件`);
  if (latest.phoneClicks > 0) positives.push(`電話クリック${latest.phoneClicks}件`);

  const level: AnalysisLevel = latest.reviewCount >= BM.google.minReviews && latest.reviewRating >= BM.google.minRating ? 4 : latest.reviewCount > 0 ? 3 : 2;

  return {
    channelType: 'googlebiz', channelId: 'googlebiz', channelName, level,
    accuracy: accuracy(level),
    dataSource: [`週次データ${data.length}週分（手入力）`],
    issues, positives,
    summary: `口コミ${latest.reviewCount}件、評価${latest.reviewRating.toFixed(1)}点。電話クリック${latest.phoneClicks}件。`,
    pdcaSuggestions: buildPdca(issues, channelName),
    missingData: [], analyzedAt: new Date().toISOString(),
  };
}

// ── Portal Analysis ───────────────────────────────────────────────
export function analyzePortalData(portals: PortalData[]): ChannelAnalysisResult | null {
  if (portals.length === 0) return null;
  const issues: AnalysisIssue[] = [];
  const positives: string[] = [];
  const missingData: string[] = [];
  const channelName = 'ポータルサイト';

  const allProps = portals.flatMap(p => p.properties);
  const totalViews = allProps.reduce((s, p) => s + p.views, 0);
  const totalInquiries = allProps.reduce((s, p) => s + p.inquiries, 0);
  const totalCost = portals.reduce((s, p) => s + (p.monthlyCost ?? 0), 0);

  if (allProps.length === 0) {
    missingData.push('物件データ');
    return {
      channelType: 'portal', channelId: 'portal', channelName, level: 1,
      accuracy: 'low', dataSource: [`${portals.length}ポータル登録済み`],
      issues: [issue('medium', 'data_missing', '物件データが未入力です',
        '物件: 0件', '各ポータルに物件データを追加してください。', 7, '物件データが1件以上入力されていること')],
      positives: [], summary: '物件データが未入力です。',
      pdcaSuggestions: [], missingData, analyzedAt: new Date().toISOString(),
    };
  }

  const inquiryRate = pct(totalInquiries, totalViews);
  if (totalViews > 0 && inquiryRate < BM.portal.inquiryRate) {
    issues.push(issue('high', 'conversion', `物件の反響率が低い（${fmtPct(inquiryRate, 2)}）`,
      `PV${totalViews.toLocaleString()} / 問い合わせ${totalInquiries}件（${fmtPct(inquiryRate, 2)}）。目安: 2%以上`,
      '写真の枚数を増やし（15枚以上推奨）、物件コメントの冒頭に「月々○万円でこだわりの家」など具体的な訴求を入れてください。間取り図も必ず追加してください。',
      30, '反響率が2%以上になること',
      { name: '反響率', current: inquiryRate, benchmark: BM.portal.inquiryRate, unit: '%' }));
  } else if (totalInquiries > 0) {
    positives.push(`反響率${fmtPct(inquiryRate, 2)}（目安2%以上クリア）`);
  }

  if (totalViews === 0) {
    missingData.push('物件PV数');
    issues.push(issue('medium', 'data_missing', 'PV数が未入力です',
      '物件PV: 0件（未入力）', '各物件のPV数を管理画面から入力してください。', 7, 'PV数が入力されていること'));
  }

  if (totalCost > 0 && totalInquiries > 0) {
    const cpl = totalCost / totalInquiries;
    if (cpl > BM.ad.maxCPL) {
      issues.push(issue('high', 'cost', `ポータルの問い合わせ単価が高い（${cpl.toLocaleString()}円/月）`,
        `月額費用${totalCost.toLocaleString()}円 / 問い合わせ${totalInquiries}件 = 単価${cpl.toLocaleString()}円`,
        '成果の出ていないポータルの掲載をやめ、反響率の高いポータルに集中してください。物件写真・コメントの改善で単価を下げることも可能です。',
        30, '問い合わせ単価が30,000円以下になること',
        { name: '問い合わせ単価', current: cpl, benchmark: BM.ad.maxCPL, unit: '円' }));
    }
  }

  const level: AnalysisLevel = totalInquiries > 0 ? 4 : totalViews > 0 ? 3 : 2;

  return {
    channelType: 'portal', channelId: 'portal', channelName, level,
    accuracy: accuracy(level),
    dataSource: [`${portals.length}ポータル登録（手入力）`],
    issues, positives,
    summary: `${portals.length}ポータル。物件${allProps.length}件、PV${totalViews.toLocaleString()}件、問い合わせ${totalInquiries}件。`,
    pdcaSuggestions: buildPdca(issues, channelName),
    missingData, analyzedAt: new Date().toISOString(),
  };
}

// ── ALL channels ──────────────────────────────────────────────────
export interface AllAnalysisResult {
  results: ChannelAnalysisResult[];
  totalIssues: number;
  criticalCount: number;
  highCount: number;
  worstChannel: ChannelAnalysisResult | null;
  bestChannel: ChannelAnalysisResult | null;
  unanalyzedChannels: { name: string; reason: string }[];
  analyzedAt: string;
}

export function analyzeAllChannels(state: AppState): AllAnalysisResult {
  const results: ChannelAnalysisResult[] = [];
  const unanalyzed: { name: string; reason: string }[] = [];

  // SNS
  for (const acc of state.snsAccounts ?? []) {
    if (!acc.includeInAnalysis) continue;
    results.push(analyzeSNSAccount(acc));
  }
  if ((state.snsAccounts ?? []).length === 0) {
    unanalyzed.push({ name: 'SNS', reason: 'アカウント未登録' });
  }

  // LINE
  for (const acc of state.lineAccounts ?? []) {
    if (!acc.includeInAnalysis) continue;
    results.push(analyzeLINEAccount(acc));
  }
  if ((state.lineAccounts ?? []).length === 0) {
    unanalyzed.push({ name: '公式LINE', reason: 'アカウント未登録' });
  }

  // Ad
  const adResult = analyzeAdEntries(state.adEntries ?? []);
  if (adResult) results.push(adResult);
  else unanalyzed.push({ name: '広告費・ROI', reason: '広告エントリー未登録' });

  // Flyer
  const flyerResult = analyzeFlyerEntries(state.flyerEntries ?? []);
  if (flyerResult) results.push(flyerResult);
  else unanalyzed.push({ name: 'チラシ', reason: 'チラシ未登録' });

  // Homepage
  const hpResult = analyzeHomepageData(state.homepageData ?? []);
  if (hpResult) results.push(hpResult);
  else unanalyzed.push({ name: 'ホームページ', reason: 'データ未入力' });

  // Google Biz
  const googleResult = analyzeGoogleBiz(state.googleBizData ?? []);
  if (googleResult) results.push(googleResult);
  else unanalyzed.push({ name: 'Googleビジネス', reason: 'データ未入力' });

  // Portal
  const portalResult = analyzePortalData(state.portalData ?? []);
  if (portalResult) results.push(portalResult);
  else unanalyzed.push({ name: 'ポータルサイト', reason: '未登録' });

  const totalIssues = results.reduce((s, r) => s + r.issues.length, 0);
  const criticalCount = results.reduce((s, r) => s + r.issues.filter(i => i.severity === 'critical').length, 0);
  const highCount = results.reduce((s, r) => s + r.issues.filter(i => i.severity === 'high').length, 0);

  const withData = results.filter(r => r.accuracy !== 'none');
  const worstChannel = withData.length > 0
    ? withData.reduce((worst, r) => {
        const wIssues = worst.issues.filter(i => i.severity === 'critical' || i.severity === 'high').length;
        const rIssues = r.issues.filter(i => i.severity === 'critical' || i.severity === 'high').length;
        return rIssues > wIssues ? r : worst;
      }, withData[0])
    : null;

  const bestChannel = withData.length > 0
    ? withData.reduce((best, r) => {
        const bPos = best.positives.length;
        const rPos = r.positives.length;
        const bIssues = best.issues.filter(i => i.severity === 'critical' || i.severity === 'high').length;
        const rIssues = r.issues.filter(i => i.severity === 'critical' || i.severity === 'high').length;
        return (rPos - rIssues) > (bPos - bIssues) ? r : best;
      }, withData[0])
    : null;

  return {
    results,
    totalIssues,
    criticalCount,
    highCount,
    worstChannel: worstChannel ?? null,
    bestChannel: bestChannel ?? null,
    unanalyzedChannels: unanalyzed,
    analyzedAt: new Date().toISOString(),
  };
}
