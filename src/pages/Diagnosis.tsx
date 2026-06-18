import { useState } from 'react';
import type { DiagnosisAnswers, DiagnosisScore } from '../types';
import { calcDiagnosisScore, getLevelDescription, SCORE_CATEGORY_LABELS } from '../utils/aiAnalysis';
import { ChevronRight, ChevronLeft, CheckCircle, AlertTriangle, TrendingUp, Target, BarChart2 } from 'lucide-react';

interface DiagnosisProps {
  onComplete: (answers: DiagnosisAnswers, level: number, score: DiagnosisScore) => void;
  companyName: string;
  onCompanyNameChange: (name: string) => void;
}

const BUSINESS_TYPES = ['不動産売買仲介', '売却査定・買取', '購入サポート', '相続不動産', '空き家相談', '中古住宅・リノベーション', '賃貸仲介', '賃貸管理', '投資用不動産', '土地活用・買取再販', 'その他'];
const TARGET_INQUIRY_OPTIONS = ['売却・査定の相談', '購入の相談', '相続・空き家の相談', 'リノベーションの相談', '賃貸の相談', '投資物件の相談', 'その他'];
const AD_CHANNELS = ['Google広告', 'Meta広告（Facebook/Instagram）', 'YouTube広告', 'ポータル広告（SUUMO等）', 'チラシ・ポスティング', 'その他'];

const STEPS = [
  { label: '基本情報', icon: '🏢' },
  { label: 'チャネル', icon: '📱' },
  { label: '数字管理', icon: '📊' },
  { label: 'PDCA', icon: '🔄' },
  { label: '仕組み', icon: '⚙️' },
];

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex gap-2">
      {[{ v: true, label: 'はい' }, { v: false, label: 'いいえ' }].map(({ v, label }) => (
        <button key={label} onClick={() => onChange(v)}
          className={`flex-1 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
            value === v ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600 hover:border-blue-300'
          }`}>
          {label}
        </button>
      ))}
    </div>
  );
}

function MultiCheck({ options, selected, onChange }: { options: string[]; selected: string[]; onChange: (v: string[]) => void }) {
  const toggle = (opt: string) => {
    if (selected.includes(opt)) onChange(selected.filter(s => s !== opt));
    else onChange([...selected, opt]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button key={opt} onClick={() => toggle(opt)}
          className={`px-3 py-1.5 rounded-lg text-sm border-2 transition-all ${
            selected.includes(opt) ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold' : 'border-gray-200 text-gray-600 hover:border-blue-300'
          }`}>
          {opt}
        </button>
      ))}
    </div>
  );
}

function SelectBtn({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button key={opt} onClick={() => onChange(opt)}
          className={`px-3 py-2 rounded-lg text-sm border-2 transition-all ${
            value === opt ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold' : 'border-gray-200 text-gray-600 hover:border-blue-300'
          }`}>
          {opt}
        </button>
      ))}
    </div>
  );
}

function Q({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function ScoreBar({ score, max = 10 }: { score: number; max?: number }) {
  const pct = (score / max) * 100;
  const color = pct >= 70 ? 'bg-green-500' : pct >= 40 ? 'bg-yellow-400' : 'bg-red-400';
  return (
    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
}

const emptyAnswers = (): Partial<DiagnosisAnswers> => ({
  businessTypes: [],
  adChannels: [],
  hasWebsite: false, hasLP: false, hasInstagram: false, hasYoutube: false, hasTiktok: false,
  hasLine: false, hasGBP: false, hasPortal: false, hasFlyer: false, hasQRTracking: false, hasAds: false,
  trackInquiriesByChannel: false, trackAdCostByChannel: false, knowsInquiryCPA: false,
  knowsContractCPA: false, knowsConversionSource: false, checkHPAccess: false,
  checkLineClicks: false, checkFormConversion: false, checkInstagramReach: false,
  checkInstagramProfileVisits: false, checkInstagramLinkClicks: false,
  checkLineFriends: false, checkLineBlockRate: false, checkPortalPV: false, checkQRScans: false,
  weeklyDataCheck: false, monthlyROICheck: false, comparesBeforeAfter: false,
  stopsBadAds: false, shiftsBudgetToGoodChannels: false, improvedHPCTA: false,
  improvedInstagram: false, improvedLineMessage: false, improvedPortalTitle: false,
  improvedFlyerQR: false, checksInquiryIncrease: false, checksContractIncrease: false,
  hasFollowUpRule: false, hasMeetingFlow: false, hasContractFlow: false,
  recordsLostReason: false, hasReferralSystem: false, sendExistingCustomerLine: false,
  hasReviewSystem: false, hasPostContractUpsell: false,
  hasTestimonials: false, hasReferrals: false,
});

export default function Diagnosis({ onComplete, companyName, onCompanyNameChange }: DiagnosisProps) {
  const [step, setStep] = useState(0); // 0=name, 1-5=steps, 6=result
  const [answers, setAnswers] = useState<Partial<DiagnosisAnswers>>(emptyAnswers());
  const [score, setScore] = useState<DiagnosisScore | null>(null);

  const set = <K extends keyof DiagnosisAnswers>(key: K, value: DiagnosisAnswers[K]) =>
    setAnswers(prev => ({ ...prev, [key]: value }));

  const handleCalc = () => {
    const full = answers as DiagnosisAnswers;
    const s = calcDiagnosisScore(full);
    setScore(s);
    setStep(6);
  };

  const handleComplete = () => {
    if (!score) return;
    onComplete(answers as DiagnosisAnswers, score.level, score);
  };

  // ── RESULT ───────────────────────────────────────────────────────────────
  if (step === 6 && score) {
    const desc = getLevelDescription(score.level);
    const categories = Object.entries(SCORE_CATEGORY_LABELS) as [keyof typeof SCORE_CATEGORY_LABELS, string][];
    const sorted = [...categories].sort((a, b) => (score[a[0]] as number) - (score[b[0]] as number));
    const weakest = sorted.slice(0, 3);
    const strongest = sorted.slice(-2).reverse();

    const roadmap = weakest.map(([key, label]) => {
      const s = score[key] as number;
      const tips: Record<string, string> = {
        clarity: 'ホームページにサービス内容・エリア・連絡先を分かりやすく掲載する',
        targeting: 'ターゲット別LP（売却・相続・購入）を作成する',
        trust: '成約後にGoogle口コミ依頼の自動メッセージを送る仕組みを作る',
        hpFunnel: 'GA4でLINEクリック・フォーム完了数の計測を始める',
        sns: 'Instagramのプロフィールとリンクをリノベし、問い合わせ導線を整備する',
        line: '公式LINEを開設し、初回メッセージと3択ボタンを設定する',
        portal: 'ポータルの問い合わせ数・PVをチャネル別に記録し始める',
        adROI: 'チャネル別の広告費と問い合わせ数を月次でまとめ始める',
        dataTracking: '週次でどのチャネルから何件問い合わせが来たかを記録する',
        pdca: '月1回、数字を確認して広告費の配分を見直すMTGを設定する',
      };
      return { key, label, current: s, tip: tips[key] || '改善を実施する' };
    });

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Score header */}
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="text-4xl mb-3">📊</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-1">{companyName} の診断結果</h2>
            <p className="text-gray-400 text-sm mb-6">マーケティングスコア 100点満点</p>
            <div className="relative inline-flex items-center justify-center">
              <div className="w-40 h-40 rounded-full flex flex-col items-center justify-center"
                style={{ background: `conic-gradient(${score.total >= 60 ? '#22c55e' : score.total >= 40 ? '#eab308' : '#ef4444'} ${score.total * 3.6}deg, #f3f4f6 0deg)` }}>
                <div className="w-32 h-32 bg-white rounded-full flex flex-col items-center justify-center">
                  <span className="text-4xl font-black text-gray-800">{score.total}</span>
                  <span className="text-sm text-gray-400">/ 100点</span>
                </div>
              </div>
            </div>
            <div className="mt-4">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2 rounded-full text-lg font-bold">
                マーケティングレベル {score.level}
              </div>
              <p className="text-lg font-semibold text-gray-700 mt-3">{desc.title}</p>
              <p className="text-sm text-gray-500 mt-1 leading-relaxed">{desc.desc}</p>
            </div>
          </div>

          {/* Score breakdown */}
          <div className="bg-white rounded-2xl shadow p-6 space-y-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><BarChart2 size={18} className="text-blue-500" />スコア内訳</h3>
            {categories.map(([key, label]) => {
              const s = score[key] as number;
              return (
                <div key={key} className="flex items-center gap-3">
                  <span className="text-xs text-gray-500 w-40 shrink-0">{label}</span>
                  <div className="flex-1"><ScoreBar score={s} /></div>
                  <span className={`text-sm font-bold w-10 text-right ${s >= 7 ? 'text-green-600' : s >= 4 ? 'text-yellow-600' : 'text-red-500'}`}>{s}/10</span>
                </div>
              );
            })}
          </div>

          {/* Strengths & weaknesses */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl shadow p-5 space-y-3">
              <h3 className="font-bold text-green-700 flex items-center gap-1.5"><CheckCircle size={16} />良いところ</h3>
              {strongest.map(([key, label]) => (
                <div key={key} className="flex items-center gap-2 text-sm text-gray-700">
                  <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
                  <span>{label}（{score[key]}/10）</span>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-2xl shadow p-5 space-y-3">
              <h3 className="font-bold text-red-600 flex items-center gap-1.5"><AlertTriangle size={16} />弱いところ</h3>
              {weakest.map(([key, label]) => (
                <div key={key} className="flex items-center gap-2 text-sm text-gray-700">
                  <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
                  <span>{label}（{score[key]}/10）</span>
                </div>
              ))}
            </div>
          </div>

          {/* Roadmap */}
          <div className="bg-white rounded-2xl shadow p-6 space-y-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><TrendingUp size={18} className="text-blue-500" />最優先で改善すること</h3>
            {roadmap.map((item, i) => (
              <div key={item.key} className="flex gap-3 p-4 rounded-xl bg-orange-50 border border-orange-100">
                <span className="w-7 h-7 rounded-full bg-orange-500 text-white text-sm font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{item.label}（現在 {item.current}/10）</p>
                  <p className="text-xs text-gray-600 mt-1">{item.tip}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Next target */}
          <div className="bg-blue-600 rounded-2xl p-6 text-white">
            <h3 className="font-bold mb-2 flex items-center gap-2"><Target size={18} />次の目標スコア</h3>
            <p className="text-3xl font-black">{Math.min(100, score.total + 16)}点</p>
            <p className="text-sm opacity-80 mt-1">→ レベル {Math.min(10, score.level + 1) as 1|2|3|4|5|6|7|8|9|10} を目指す</p>
            <p className="text-xs opacity-70 mt-3">上記3つの改善を実施することで、スコアアップが見込めます</p>
          </div>

          <button onClick={handleComplete}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl text-lg transition-colors">
            分析を始める →
          </button>
        </div>
      </div>
    );
  }

  const progress = step === 0 ? 0 : (step / 5) * 100;

  // ── STEP 0: Company name ─────────────────────────────────────────────────
  if (step === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg max-w-lg w-full p-8">
          <div className="text-center mb-8">
            <div className="text-4xl mb-3">🏠</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">不動産AI集客分析アプリ</h1>
            <p className="text-gray-500 text-sm">
              マーケティングを100点満点で診断します。<br />
              正直に答えるほど、精度の高い改善提案が出ます。
            </p>
          </div>
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">会社名を入力してください</label>
            <input type="text" value={companyName} onChange={e => onCompanyNameChange(e.target.value)}
              placeholder="例：豊橋不動産株式会社"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-5 gap-1 mb-6">
            {STEPS.map((s, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <div className="text-base">{s.icon}</div>
                <div className="text-xs text-gray-500 text-center leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
          <button onClick={() => setStep(1)} disabled={!companyName.trim()}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold py-4 rounded-xl text-lg transition-colors flex items-center justify-center gap-2">
            診断を始める（5ステップ） <ChevronRight size={20} />
          </button>
        </div>
      </div>
    );
  }

  const renderStep = () => {
    switch (step) {
      // ── STEP 1: 基本情報 ───────────────────────────────────────────────
      case 1: return (
        <div className="space-y-6">
          <Q label="1. 主な対応エリアを入力してください">
            <input type="text" value={answers.mainArea || ''} onChange={e => set('mainArea', e.target.value)}
              placeholder="例：愛知県豊橋市・豊川市・蒲郡市"
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </Q>
          <Q label="2. 主な事業内容を選んでください（複数可）">
            <MultiCheck options={BUSINESS_TYPES} selected={answers.businessTypes || []} onChange={v => set('businessTypes', v)} />
          </Q>
          <Q label="3. 今一番増やしたい反響は何ですか？">
            <SelectBtn options={TARGET_INQUIRY_OPTIONS} value={answers.targetInquiry || ''} onChange={v => set('targetInquiry', v)} />
          </Q>
          <div className="grid grid-cols-3 gap-4">
            <Q label="4. 月間目標：問い合わせ数">
              <input type="number" value={answers.monthlyInquiryTarget || ''} onChange={e => set('monthlyInquiryTarget', e.target.value)}
                placeholder="例：20" className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </Q>
            <Q label="5. 月間目標：成約数">
              <input type="number" value={answers.monthlyContractTarget || ''} onChange={e => set('monthlyContractTarget', e.target.value)}
                placeholder="例：3" className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </Q>
            <Q label="6. 月間目標：粗利（万円）">
              <input type="number" value={answers.monthlyProfitTarget || ''} onChange={e => set('monthlyProfitTarget', e.target.value)}
                placeholder="例：300" className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </Q>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Q label="7. 現在の月間問い合わせ数">
              <SelectBtn options={['0〜1件', '2〜4件', '5〜9件', '10〜19件', '20件以上']} value={answers.monthlyInquiries || ''} onChange={v => set('monthlyInquiries', v)} />
            </Q>
            <Q label="8. 現在の月間成約数">
              <SelectBtn options={['0件', '1〜2件', '3〜5件', '6件以上']} value={answers.monthlyContracts || ''} onChange={v => set('monthlyContracts', v)} />
            </Q>
          </div>
          <Q label="9. 現在の一番の悩みを教えてください">
            <textarea value={answers.biggestChallenge || ''} onChange={e => set('biggestChallenge', e.target.value)}
              placeholder="例：SNSに力を入れているが問い合わせにつながらない"
              rows={3} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </Q>
        </div>
      );

      // ── STEP 2: チャネル ───────────────────────────────────────────────
      case 2: return (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5">
            <Q label="10. ホームページがある"><Toggle value={!!answers.hasWebsite} onChange={v => set('hasWebsite', v)} /></Q>
            <Q label="11. LP（専用ページ）がある"><Toggle value={!!answers.hasLP} onChange={v => set('hasLP', v)} /></Q>
            <Q label="12. Instagramを運用している"><Toggle value={!!answers.hasInstagram} onChange={v => set('hasInstagram', v)} /></Q>
            {answers.hasInstagram && (
              <Q label="13. Instagramアカウント数">
                <SelectBtn options={['1つ', '2つ', '3つ以上']} value={answers.instagramCount || ''} onChange={v => set('instagramCount', v)} />
              </Q>
            )}
            <Q label="14. YouTubeを運用している"><Toggle value={!!answers.hasYoutube} onChange={v => set('hasYoutube', v)} /></Q>
            <Q label="15. TikTokを運用している"><Toggle value={!!answers.hasTiktok} onChange={v => set('hasTiktok', v)} /></Q>
            <Q label="16. 公式LINEがある"><Toggle value={!!answers.hasLine} onChange={v => set('hasLine', v)} /></Q>
            {answers.hasLine && (
              <Q label="17. LINEアカウント数">
                <SelectBtn options={['1つ', '2つ', '3つ以上']} value={answers.lineAccountCount || ''} onChange={v => set('lineAccountCount', v)} />
              </Q>
            )}
            <Q label="18. Googleビジネスプロフィールがある"><Toggle value={!!answers.hasGBP} onChange={v => set('hasGBP', v)} /></Q>
            <Q label="19. Google口コミ数">
              <SelectBtn options={['0件', '1〜4件', '5〜9件', '10〜19件', '20〜49件', '50件以上']} value={answers.googleReviews || ''} onChange={v => set('googleReviews', v)} />
            </Q>
            <Q label="20. ポータルサイトを使っている"><Toggle value={!!answers.hasPortal} onChange={v => set('hasPortal', v)} /></Q>
            <Q label="21. チラシを配布している"><Toggle value={!!answers.hasFlyer} onChange={v => set('hasFlyer', v)} /></Q>
            <Q label="22. QRコードで流入を計測している"><Toggle value={!!answers.hasQRTracking} onChange={v => set('hasQRTracking', v)} /></Q>
            <Q label="23. 広告を使っている"><Toggle value={!!answers.hasAds} onChange={v => set('hasAds', v)} /></Q>
          </div>
          {answers.hasAds && (
            <Q label="24. 使っている広告（複数可）">
              <MultiCheck options={AD_CHANNELS} selected={answers.adChannels || []} onChange={v => set('adChannels', v)} />
            </Q>
          )}
          <Q label="25. お客様の声・実績を公開している"><Toggle value={!!answers.hasTestimonials} onChange={v => set('hasTestimonials', v)} /></Q>
        </div>
      );

      // ── STEP 3: 数字管理 ──────────────────────────────────────────────
      case 3: return (
        <div className="space-y-5">
          <p className="text-xs text-gray-500 bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2">
            ⚠ ここが最重要です。数字が取れていない場合は正直に「いいえ」を選んでください。
          </p>
          <div className="grid grid-cols-2 gap-5">
            <Q label="26. チャネル別に問い合わせ数を把握"><Toggle value={!!answers.trackInquiriesByChannel} onChange={v => set('trackInquiriesByChannel', v)} /></Q>
            <Q label="27. チャネル別に広告費を把握"><Toggle value={!!answers.trackAdCostByChannel} onChange={v => set('trackAdCostByChannel', v)} /></Q>
            <Q label="28. 問い合わせ単価（CPA）を把握"><Toggle value={!!answers.knowsInquiryCPA} onChange={v => set('knowsInquiryCPA', v)} /></Q>
            <Q label="29. 成約単価を把握"><Toggle value={!!answers.knowsContractCPA} onChange={v => set('knowsContractCPA', v)} /></Q>
            <Q label="30. 成約客がどこから来たか分かる"><Toggle value={!!answers.knowsConversionSource} onChange={v => set('knowsConversionSource', v)} /></Q>
            <Q label="31. HPのアクセス数を確認している"><Toggle value={!!answers.checkHPAccess} onChange={v => set('checkHPAccess', v)} /></Q>
            <Q label="32. LINEクリック数を確認している"><Toggle value={!!answers.checkLineClicks} onChange={v => set('checkLineClicks', v)} /></Q>
            <Q label="33. フォーム到達・完了数を確認"><Toggle value={!!answers.checkFormConversion} onChange={v => set('checkFormConversion', v)} /></Q>
            <Q label="34. InstagramのリーチやPVを確認"><Toggle value={!!answers.checkInstagramReach} onChange={v => set('checkInstagramReach', v)} /></Q>
            <Q label="35. Instagramプロフィールアクセスを確認"><Toggle value={!!answers.checkInstagramProfileVisits} onChange={v => set('checkInstagramProfileVisits', v)} /></Q>
            <Q label="36. Instagramリンククリック数を確認"><Toggle value={!!answers.checkInstagramLinkClicks} onChange={v => set('checkInstagramLinkClicks', v)} /></Q>
            <Q label="37. LINE友だち追加数を確認している"><Toggle value={!!answers.checkLineFriends} onChange={v => set('checkLineFriends', v)} /></Q>
            <Q label="38. LINEブロック率を確認している"><Toggle value={!!answers.checkLineBlockRate} onChange={v => set('checkLineBlockRate', v)} /></Q>
            <Q label="39. ポータルのPV・問い合わせ数を確認"><Toggle value={!!answers.checkPortalPV} onChange={v => set('checkPortalPV', v)} /></Q>
            <Q label="40. チラシQRの読み取り数を確認"><Toggle value={!!answers.checkQRScans} onChange={v => set('checkQRScans', v)} /></Q>
          </div>
        </div>
      );

      // ── STEP 4: PDCA ──────────────────────────────────────────────────
      case 4: return (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5">
            <Q label="41. 週1回、数字を確認している"><Toggle value={!!answers.weeklyDataCheck} onChange={v => set('weeklyDataCheck', v)} /></Q>
            <Q label="42. 月1回、広告費対効果を確認"><Toggle value={!!answers.monthlyROICheck} onChange={v => set('monthlyROICheck', v)} /></Q>
            <Q label="43. 改善前後の数字を比較している"><Toggle value={!!answers.comparesBeforeAfter} onChange={v => set('comparesBeforeAfter', v)} /></Q>
            <Q label="44. 反応が悪い広告を止める判断をしている"><Toggle value={!!answers.stopsBadAds} onChange={v => set('stopsBadAds', v)} /></Q>
            <Q label="45. 成果が出ているチャネルに予算を寄せている"><Toggle value={!!answers.shiftsBudgetToGoodChannels} onChange={v => set('shiftsBudgetToGoodChannels', v)} /></Q>
            <Q label="46. HPやLPのCTAを改善したことがある"><Toggle value={!!answers.improvedHPCTA} onChange={v => set('improvedHPCTA', v)} /></Q>
            <Q label="47. Instagramの導線を改善したことがある"><Toggle value={!!answers.improvedInstagram} onChange={v => set('improvedInstagram', v)} /></Q>
            <Q label="48. LINEの初回メッセージを改善したことがある"><Toggle value={!!answers.improvedLineMessage} onChange={v => set('improvedLineMessage', v)} /></Q>
            <Q label="49. ポータルのタイトル・写真を改善したことがある"><Toggle value={!!answers.improvedPortalTitle} onChange={v => set('improvedPortalTitle', v)} /></Q>
            <Q label="50. チラシのQR位置・CTAを改善したことがある"><Toggle value={!!answers.improvedFlyerQR} onChange={v => set('improvedFlyerQR', v)} /></Q>
            <Q label="51. 改善後に問い合わせ数が増えたか確認している"><Toggle value={!!answers.checksInquiryIncrease} onChange={v => set('checksInquiryIncrease', v)} /></Q>
            <Q label="52. 改善後に成約数が増えたか確認している"><Toggle value={!!answers.checksContractIncrease} onChange={v => set('checksContractIncrease', v)} /></Q>
          </div>
        </div>
      );

      // ── STEP 5: 仕組み ────────────────────────────────────────────────
      case 5: return (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-5">
            <Q label="53. 問い合わせ後の追客ルールがある"><Toggle value={!!answers.hasFollowUpRule} onChange={v => set('hasFollowUpRule', v)} /></Q>
            <Q label="54. 反響から来店までの流れが決まっている"><Toggle value={!!answers.hasMeetingFlow} onChange={v => set('hasMeetingFlow', v)} /></Q>
            <Q label="55. 来店から成約までの流れが決まっている"><Toggle value={!!answers.hasContractFlow} onChange={v => set('hasContractFlow', v)} /></Q>
            <Q label="56. 失注理由を記録している"><Toggle value={!!answers.recordsLostReason} onChange={v => set('recordsLostReason', v)} /></Q>
            <Q label="57. 紹介をもらう仕組みがある"><Toggle value={!!answers.hasReferralSystem} onChange={v => set('hasReferralSystem', v)} /></Q>
            <Q label="58. 既存顧客へのLINE配信をしている"><Toggle value={!!answers.sendExistingCustomerLine} onChange={v => set('sendExistingCustomerLine', v)} /></Q>
            <Q label="59. 口コミを増やす仕組みがある"><Toggle value={!!answers.hasReviewSystem} onChange={v => set('hasReviewSystem', v)} /></Q>
            <Q label="60. 成約後の再相談・紹介導線がある"><Toggle value={!!answers.hasPostContractUpsell} onChange={v => set('hasPostContractUpsell', v)} /></Q>
          </div>
        </div>
      );

      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Step indicator */}
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-gray-400">ステップ {step}/5</span>
            <span className="text-xs text-gray-400">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
            <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="flex gap-1">
            {STEPS.map((s, i) => (
              <div key={i} className={`flex-1 flex flex-col items-center gap-1 py-1 rounded-lg text-xs transition-all ${
                i + 1 === step ? 'bg-blue-50 text-blue-700 font-semibold' : i + 1 < step ? 'text-green-600' : 'text-gray-400'
              }`}>
                <span>{i + 1 < step ? '✓' : s.icon}</span>
                <span className="text-center leading-tight hidden sm:block">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Content card */}
        <div className="bg-white rounded-2xl shadow p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-1">
            {STEPS[step - 1]?.icon} {STEPS[step - 1]?.label}
          </h2>
          <p className="text-xs text-gray-400 mb-5">
            {step === 1 && '会社の基本情報と現状の数字を教えてください'}
            {step === 2 && '使っているチャネル・媒体をすべて教えてください'}
            {step === 3 && 'どの数字を把握・計測しているかを教えてください（重要）'}
            {step === 4 && '改善を継続して回せているかを教えてください'}
            {step === 5 && '反響から成約・紹介までの仕組みを教えてください'}
          </p>
          {renderStep()}
        </div>

        {/* Nav buttons */}
        <div className="flex gap-3 mt-4">
          <button onClick={() => setStep(s => s - 1)}
            className="flex items-center gap-1.5 px-5 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50">
            <ChevronLeft size={16} /> 戻る
          </button>
          {step < 5 ? (
            <button onClick={() => setStep(s => s + 1)}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2">
              次へ（ステップ {step + 1}/5）<ChevronRight size={16} />
            </button>
          ) : (
            <button onClick={handleCalc}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2">
              診断する（100点満点で採点）<ChevronRight size={16} />
            </button>
          )}
        </div>
        <p className="text-center text-xs text-gray-400 mt-3">
          分からない項目は飛ばしても診断できます（「いいえ」として扱われます）
        </p>
      </div>
    </div>
  );
}
