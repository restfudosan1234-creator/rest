import type { AppState, DiagnosisAnswers, DiagnosisScore, MarketingLevel } from '../types';

function clamp(v: number, max = 10): number { return Math.min(max, Math.max(0, Math.round(v))); }

export function calcDiagnosisScore(answers: DiagnosisAnswers): DiagnosisScore {
  const inquiries = parseInt(answers.monthlyInquiries) || 0;
  const contracts = parseInt(answers.monthlyContracts) || 0;
  const reviews = parseInt(answers.googleReviews) || 0;

  // 1. 会社・サービスの分かりやすさ (0-10)
  let clarity = 0;
  if (answers.mainArea) clarity += 1;
  if ((answers.businessTypes?.length ?? 0) > 0) clarity += 2;
  if (answers.targetInquiry) clarity += 2;
  if (answers.biggestChallenge) clarity += 1;
  if (answers.hasWebsite) clarity += 2;
  if (answers.hasGBP) clarity += 2;

  // 2. ターゲット・訴求の明確さ (0-10)
  let targeting = 0;
  if ((answers.businessTypes?.length ?? 0) >= 2) targeting += 2;
  if (answers.targetInquiry) targeting += 2;
  if (answers.monthlyInquiryTarget) targeting += 1;
  if (answers.monthlyContractTarget) targeting += 1;
  if (answers.monthlyProfitTarget) targeting += 1;
  if (answers.hasLP) targeting += 2;
  if (answers.hasFlyer) targeting += 1;

  // 3. 信頼材料・実績・口コミ (0-10)
  let trust = 0;
  if (reviews >= 50) trust = 10;
  else if (reviews >= 20) trust = 8;
  else if (reviews >= 10) trust = 6;
  else if (reviews >= 5) trust = 4;
  else if (reviews >= 1) trust = 2;
  if (answers.hasTestimonials) trust = Math.min(10, trust + 2);
  if (answers.hasReferrals) trust = Math.min(10, trust + 2);
  if (answers.hasReviewSystem) trust = Math.min(10, trust + 1);

  // 4. ホームページ・LP導線 (0-10)
  let hpFunnel = 0;
  if (!answers.hasWebsite) { hpFunnel = 0; }
  else {
    hpFunnel += 2;
    if (answers.hasLP) hpFunnel += 2;
    if (answers.checkHPAccess) hpFunnel += 2;
    if (answers.checkLineClicks) hpFunnel += 1;
    if (answers.checkFormConversion) hpFunnel += 1;
    if (answers.improvedHPCTA) hpFunnel += 2;
  }

  // 5. SNS運用・アカウント設計 (0-10)
  let sns = 0;
  if (answers.hasInstagram || answers.hasSNS) sns += 2;
  if (answers.hasYoutube) sns += 2;
  if (answers.hasTiktok) sns += 1;
  if ((answers.instagramCount && parseInt(answers.instagramCount) > 1)) sns += 1;
  if (answers.checkInstagramReach) sns += 1;
  if (answers.checkInstagramProfileVisits) sns += 1;
  if (answers.checkInstagramLinkClicks) sns += 1;
  if (answers.improvedInstagram) sns += 1;

  // 6. 公式LINE・追客導線 (0-10)
  let line = 0;
  if (!answers.hasLine) { line = 0; }
  else {
    line += 3;
    if ((answers.lineAccountCount && parseInt(answers.lineAccountCount) > 1)) line += 1;
    if (answers.checkLineFriends) line += 1;
    if (answers.checkLineBlockRate) line += 1;
    if (answers.improvedLineMessage) line += 1;
    if (answers.hasFollowUpRule) line += 1;
    if (answers.sendExistingCustomerLine) line += 1;
    if (answers.hasMeetingFlow) line += 1;
  }

  // 7. ポータルサイト・物件ページ運用 (0-10)
  let portal = 0;
  if (answers.hasPortal) {
    portal += 3;
    if (answers.checkPortalPV) portal += 3;
    if (answers.improvedPortalTitle) portal += 2;
    if (answers.trackInquiriesByChannel) portal += 2;
  }

  // 8. 広告費・費用対効果の管理 (0-10)
  let adROI = 0;
  if (answers.hasAds) {
    adROI += 2;
    if ((answers.adChannels?.length ?? 0) > 0) adROI += 1;
    if (answers.trackAdCostByChannel) adROI += 2;
    if (answers.knowsInquiryCPA) adROI += 2;
    if (answers.knowsContractCPA) adROI += 1;
    if (answers.stopsBadAds) adROI += 1;
    if (answers.shiftsBudgetToGoodChannels) adROI += 1;
  }

  // 9. 数字計測・データ管理 (0-10)
  const dataChecks = [
    answers.trackInquiriesByChannel, answers.trackAdCostByChannel,
    answers.knowsInquiryCPA, answers.knowsContractCPA, answers.knowsConversionSource,
    answers.checkHPAccess, answers.checkLineClicks, answers.checkFormConversion,
    answers.checkInstagramReach, answers.checkInstagramProfileVisits,
    answers.checkInstagramLinkClicks, answers.checkLineFriends,
    answers.checkLineBlockRate, answers.checkPortalPV, answers.checkQRScans,
  ];
  const dataTracking = Math.round((dataChecks.filter(Boolean).length / dataChecks.length) * 10);

  // 10. PDCA・改善体制 (0-10)
  const pdcaChecks = [
    answers.weeklyDataCheck, answers.monthlyROICheck, answers.comparesBeforeAfter,
    answers.stopsBadAds, answers.shiftsBudgetToGoodChannels, answers.improvedHPCTA,
    answers.improvedInstagram, answers.improvedLineMessage, answers.improvedPortalTitle,
    answers.improvedFlyerQR, answers.checksInquiryIncrease, answers.checksContractIncrease,
  ];
  const pdca = Math.round((pdcaChecks.filter(Boolean).length / pdcaChecks.length) * 10);

  // Hard penalties: without actual results, cap scores
  const hasResults = inquiries > 0 || contracts > 0;
  const effectiveClarity = clamp(clarity);
  const effectiveTargeting = clamp(targeting);
  const effectiveTrust = clamp(trust);
  const effectiveHpFunnel = clamp(hpFunnel);
  const effectiveSNS = clamp(sns);
  const effectiveLine = clamp(line);
  const effectivePortal = clamp(portal);
  const effectiveAdROI = clamp(adROI);
  const effectiveDataTracking = clamp(dataTracking);
  const effectivePDCA = clamp(pdca);

  let total = effectiveClarity + effectiveTargeting + effectiveTrust + effectiveHpFunnel +
    effectiveSNS + effectiveLine + effectivePortal + effectiveAdROI +
    effectiveDataTracking + effectivePDCA;

  // Strict caps: no PDCA data management = can't score high
  if (effectiveDataTracking <= 2 && effectivePDCA <= 2) total = Math.min(total, 45);
  if (!hasResults) total = Math.min(total, 30);
  if (inquiries < 3) total = Math.min(total, 50);

  total = Math.min(100, Math.max(0, total));

  // Map to level
  let level: MarketingLevel;
  if (total >= 90) level = 10;
  else if (total >= 80) level = 9;
  else if (total >= 70) level = 8;
  else if (total >= 60) level = 7;
  else if (total >= 50) level = 6;
  else if (total >= 40) level = 5;
  else if (total >= 30) level = 4;
  else if (total >= 20) level = 3;
  else if (total >= 10) level = 2;
  else level = 1;

  return {
    total,
    clarity: effectiveClarity,
    targeting: effectiveTargeting,
    trust: effectiveTrust,
    hpFunnel: effectiveHpFunnel,
    sns: effectiveSNS,
    line: effectiveLine,
    portal: effectivePortal,
    adROI: effectiveAdROI,
    dataTracking: effectiveDataTracking,
    pdca: effectivePDCA,
    level,
    scoredAt: new Date().toISOString(),
  };
}

export const SCORE_CATEGORY_LABELS: Record<keyof Omit<DiagnosisScore, 'total' | 'level' | 'scoredAt'>, string> = {
  clarity: '会社・サービスの分かりやすさ',
  targeting: 'ターゲット・訴求の明確さ',
  trust: '信頼材料・実績・口コミ',
  hpFunnel: 'ホームページ・LP導線',
  sns: 'SNS運用・アカウント設計',
  line: '公式LINE・追客導線',
  portal: 'ポータルサイト運用',
  adROI: '広告費・費用対効果管理',
  dataTracking: '数字計測・データ管理',
  pdca: 'PDCA・改善体制',
};

export function calcMarketingLevel(answers: DiagnosisAnswers): MarketingLevel {
  const inquiries = parseInt(answers.monthlyInquiries) || 0;
  const contracts = parseInt(answers.monthlyContracts) || 0;
  const reviews = parseInt(answers.googleReviews) || 0;

  // Results are the primary driver (0–6 points)
  let resultScore = 0;
  if (inquiries >= 20) resultScore += 2.5;
  else if (inquiries >= 10) resultScore += 1.5;
  else if (inquiries >= 5) resultScore += 1;
  else if (inquiries >= 2) resultScore += 0.5;

  if (contracts >= 5) resultScore += 2;
  else if (contracts >= 3) resultScore += 1.5;
  else if (contracts >= 1) resultScore += 0.5;

  if (reviews >= 30) resultScore += 1.5;
  else if (reviews >= 15) resultScore += 1;
  else if (reviews >= 5) resultScore += 0.5;

  // Tools only matter if results also exist — hard cap at 3 without results
  const toolCount = [answers.hasWebsite, answers.hasSNS, answers.hasLine, answers.hasAds, answers.hasTestimonials, answers.hasReferrals].filter(Boolean).length;
  const toolBonus = Math.min(toolCount * 0.3, 1.2); // max +1.2 from tools alone

  const rawScore = resultScore + toolBonus;

  // Cap: no results at all → max level 2; few inquiries → cap at 5
  let cap = 10;
  if (inquiries === 0 && contracts === 0) cap = 2;
  else if (inquiries < 5 && contracts === 0) cap = 4;
  else if (inquiries < 10) cap = 6;

  const level = Math.min(cap, Math.max(1, Math.round(rawScore))) as MarketingLevel;
  return level;
}

export function getLevelDescription(level: MarketingLevel): { title: string; desc: string; color: string } {
  const map: Record<MarketingLevel, { title: string; desc: string; color: string }> = {
    1: { title: '土台構築期', desc: '集客の仕組みがほぼない状態です。まずホームページと口コミの土台から始めましょう。', color: '#ef4444' },
    2: { title: '媒体整備期', desc: '媒体はあるが動いていない状態です。まず既存媒体を整備して問い合わせ導線を作りましょう。', color: '#f97316' },
    3: { title: '発信開始期', desc: '発信は始まっていますが数字管理ができていません。どれが効いているか計測しましょう。', color: '#f97316' },
    4: { title: '認知拡大期', desc: '認知は取れていますが問い合わせに変わっていません。LINE・問い合わせ導線の強化が優先です。', color: '#eab308' },
    5: { title: '問い合わせ安定化期', desc: '問い合わせが出始めていますが不安定です。媒体ごとの成果を数字で管理しましょう。', color: '#eab308' },
    6: { title: '成約率改善期', desc: '問い合わせはありますが成約率や追客に課題があります。LINE追客と来店率改善を進めましょう。', color: '#84cc16' },
    7: { title: '信頼強化期', desc: '実績・口コミが揃い始めています。認知拡大と競合比較で勝てる戦略を取りましょう。', color: '#22c55e' },
    8: { title: '複数媒体運用期', desc: '複数媒体が動いています。広告費対効果と成約率の最適化が次の課題です。', color: '#22c55e' },
    9: { title: 'ブランド化期', desc: 'マーケティングが整っています。地域ブランド化と紹介の最大化を狙いましょう。', color: '#06b6d4' },
    10: { title: '仕組み化完成期', desc: '数字管理・発信・導線・追客・紹介まで整っています。再現性ある組織化が次のステップです。', color: '#6366f1' },
  };
  return map[level];
}

export function getImmediateIssues(state: AppState): { title: string; detail: string; urgency: 'red' | 'yellow' | 'green' }[] {
  const issues: { title: string; detail: string; urgency: 'red' | 'yellow' | 'green' }[] = [];

  const latest = state.homepageData[0];
  if (latest) {
    const lineClickRate = (latest.lineClicks / latest.sessions) * 100;
    if (lineClickRate < 5) {
      issues.push({
        title: 'HPからLINEへの誘導が弱い',
        detail: `HPアクセス${latest.sessions}件に対しLINEクリックが${latest.lineClicks}件（クリック率${lineClickRate.toFixed(1)}%）です。LINEボタンを目立つ場所に追加してください。`,
        urgency: lineClickRate < 3 ? 'red' : 'yellow',
      });
    }
    const formRate = (latest.formComplete / latest.formReach) * 100;
    if (formRate < 30) {
      issues.push({
        title: '問い合わせフォームの完了率が低い',
        detail: `フォーム到達${latest.formReach}件に対し完了が${latest.formComplete}件（${formRate.toFixed(0)}%）です。入力項目を減らすか、電話番号不要にする対応を検討してください。`,
        urgency: 'yellow',
      });
    }
  }

  const latestLine = state.lineData[0];
  if (latestLine) {
    const consultRate = (latestLine.consultMessages / latestLine.friendsAdded) * 100;
    if (consultRate < 30) {
      issues.push({
        title: 'LINE登録後の相談率が低い',
        detail: `LINE登録${latestLine.friendsAdded}件に対し相談メッセージが${latestLine.consultMessages}件（${consultRate.toFixed(0)}%）です。登録直後に3択ボタンを表示しましょう。`,
        urgency: 'red',
      });
    }
  }

  const latestGbp = state.googleBizData[0];
  if (latestGbp) {
    const topComp = latestGbp.competitors[0];
    if (topComp && topComp.reviewCount - latestGbp.reviewCount > 20) {
      issues.push({
        title: `口コミ数が競合より${topComp.reviewCount - latestGbp.reviewCount}件少ない`,
        detail: `${topComp.name}は${topComp.reviewCount}件、自社は${latestGbp.reviewCount}件です。成約後のお客様に口コミ依頼を開始してください。`,
        urgency: 'yellow',
      });
    }
  }

  for (const portal of state.portalData) {
    for (const prop of portal.properties) {
      const rate = (prop.inquiries / prop.views) * 100;
      if (rate < 0.5 && prop.views > 500) {
        issues.push({
          title: `【${portal.portalName}】${prop.name}の問い合わせ率が低い`,
          detail: `PV${prop.views}件に対し問い合わせ${prop.inquiries}件（${rate.toFixed(2)}%）です。写真1枚目と物件コメントを改善してください。`,
          urgency: 'yellow',
        });
      }
    }
  }

  return issues.slice(0, 4);
}

export function getChannelScore(state: AppState): { channel: string; score: number; label: string }[] {
  const scores = [];
  const hp = state.homepageData[0];
  if (hp) {
    const lineRate = (hp.lineClicks / hp.sessions) * 100;
    const formRate = hp.formReach > 0 ? (hp.formComplete / hp.formReach) * 100 : 0;
    const hpScore = Math.min(100, Math.round((lineRate / 10 * 40) + (formRate / 50 * 40) + 20));
    scores.push({ channel: 'ホームページ', score: hpScore, label: lineRate < 5 ? '導線が弱い' : '改善中' });
  }

  const ig = state.instagramData[0];
  if (ig) {
    const profileRate = ig.reach > 0 ? (ig.profileVisits / ig.reach) * 100 : 0;
    const linkRate = ig.profileVisits > 0 ? (ig.linkClicks / ig.profileVisits) * 100 : 0;
    const igScore = Math.min(100, Math.round((profileRate * 3) + (linkRate * 2)));
    scores.push({ channel: 'Instagram', score: igScore, label: linkRate < 15 ? 'リンク誘導が弱い' : '順調' });
  }

  const yt = state.youtubeData;
  if (yt.videos.length > 0) {
    const avgRetention = yt.videos.reduce((s, v) => s + v.retentionRate, 0) / yt.videos.length;
    const avgDescClick = yt.videos.reduce((s, v) => s + (v.descriptionClicks / Math.max(v.views, 1) * 100), 0) / yt.videos.length;
    const ytScore = Math.min(100, Math.round(avgRetention + avgDescClick * 3));
    scores.push({ channel: 'YouTube', score: ytScore, label: avgRetention < 30 ? '離脱が多い' : '順調' });
  }

  const line = state.lineData[0];
  if (line) {
    const consultRate = line.friendsAdded > 0 ? (line.consultMessages / line.friendsAdded) * 100 : 0;
    const lineScore = Math.min(100, Math.round(consultRate * 2 + (100 - line.blockRate) * 0.5));
    scores.push({ channel: 'LINE', score: lineScore, label: consultRate < 25 ? '相談化率が低い' : '順調' });
  }

  const gbp = state.googleBizData[0];
  if (gbp) {
    const gbpScore = Math.min(100, Math.round(
      (gbp.phoneClicks / 50 * 30) + (gbp.websiteClicks / 100 * 30) + (Math.min(gbp.reviewCount, 50) / 50 * 40)
    ));
    scores.push({ channel: 'Google口コミ', score: gbpScore, label: gbp.reviewCount < 20 ? '口コミが少ない' : '順調' });
  }

  const flyers = state.flyerEntries;
  if (flyers.length > 0) {
    const totalCount = flyers.reduce((s, f) => s + (f.count || 0), 0);
    const totalInquiries = flyers.reduce((s, f) => s + (f.inquiries || 0), 0);
    const respRate = totalCount > 0 ? (totalInquiries / totalCount) * 100 : 0;
    const flyerScore = Math.min(100, Math.round(respRate * 500));
    scores.push({
      channel: 'チラシ',
      score: flyerScore,
      label: totalInquiries === 0 ? '反応数未記録' : respRate >= 0.3 ? '反応率良好' : respRate >= 0.1 ? '平均的' : '反応率が低い',
    });
  }

  return scores;
}
