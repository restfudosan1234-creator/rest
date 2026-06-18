import type {
  ChannelCategoryType,
  ChannelUrlAnalysis,
  ChannelUrlContentCheck,
  DataInputMethod,
} from '../types';

// チャネル種別ごとの公開ページ確認チェックリスト
const CHECKLISTS: Record<ChannelCategoryType, ChannelUrlContentCheck[]> = {
  instagram: [
    { category: 'プロフィール', item: 'プロフィール名が会社・役割を示しているか', importance: 'critical' },
    { category: 'プロフィール', item: 'プロフィール文に「誰向け・何ができる」が書かれているか', importance: 'critical' },
    { category: 'プロフィール', item: 'プロフィールにリンク（LINE・HP等）があるか', importance: 'critical' },
    { category: 'プロフィール', item: 'ハイライトで重要情報（売却・相続・実績等）を整理しているか', importance: 'high' },
    { category: '投稿', item: '直近の投稿が7日以内か', importance: 'high' },
    { category: '投稿', item: '投稿内容がお客様の悩みや疑問に答えているか', importance: 'high' },
    { category: '投稿', item: 'リールを週1本以上投稿しているか', importance: 'high' },
    { category: '投稿', item: '固定投稿（ピン止め）で会社概要や相談導線を案内しているか', importance: 'medium' },
    { category: 'CTA', item: '投稿の最後にプロフィールへの誘導（「プロフィールのLINEから」等）があるか', importance: 'critical' },
    { category: 'CTA', item: '「LINE相談」「無料査定」等の行動喚起が明確か', importance: 'critical' },
    { category: '世界観', item: '写真・動画の質が高く、不動産専門家として信頼感があるか', importance: 'medium' },
    { category: '世界観', item: '誰向けのアカウントか（売却・相続・投資等）が一目でわかるか', importance: 'high' },
  ],
  youtube: [
    { category: 'チャンネル', item: 'チャンネル名が会社名・専門分野を示しているか', importance: 'critical' },
    { category: 'チャンネル', item: 'チャンネル説明文に「誰向け・何が学べるか」が書かれているか', importance: 'high' },
    { category: 'チャンネル', item: 'チャンネルアート（バナー）でブランドが伝わるか', importance: 'medium' },
    { category: '動画', item: '動画タイトルに視聴者の悩みやキーワードが含まれているか', importance: 'critical' },
    { category: '動画', item: 'サムネイルが目立ち、クリックしたくなるか', importance: 'critical' },
    { category: '動画', item: '動画の冒頭3秒で結論・メリットを伝えているか', importance: 'high' },
    { category: '動画', item: '動画の最後にチャンネル登録・LINE誘導があるか', importance: 'critical' },
    { category: '概要欄', item: '概要欄にLINE・HP・問い合わせリンクがあるか', importance: 'critical' },
    { category: '概要欄', item: '概要欄の冒頭（折りたたみ前）に相談導線があるか', importance: 'high' },
    { category: '再生リスト', item: 'テーマ別（売却・相続・購入等）の再生リストを作っているか', importance: 'medium' },
  ],
  tiktok: [
    { category: 'プロフィール', item: 'プロフィール文に専門性とLINE誘導があるか', importance: 'critical' },
    { category: '動画', item: '冒頭1秒でターゲット・テーマが伝わるか', importance: 'critical' },
    { category: '動画', item: '字幕・テキストで内容がわかるか', importance: 'high' },
    { category: 'CTA', item: '動画内またはコメントにLINE誘導があるか', importance: 'critical' },
    { category: '投稿頻度', item: '週3本以上投稿しているか', importance: 'high' },
  ],
  x: [
    { category: 'プロフィール', item: 'プロフィールに専門性と連絡先（LINE・HP）があるか', importance: 'critical' },
    { category: '投稿', item: '不動産知識・事例を具体的に発信しているか', importance: 'high' },
    { category: '投稿', item: '固定ポストでLINE・HPへの誘導があるか', importance: 'critical' },
    { category: '投稿頻度', item: '毎日または週3回以上投稿しているか', importance: 'high' },
  ],
  facebook: [
    { category: 'ページ', item: 'Facebookページが個人ではなく会社ページになっているか', importance: 'high' },
    { category: 'プロフィール', item: '会社情報・連絡先・HPリンクが記載されているか', importance: 'critical' },
    { category: '投稿', item: '地域情報や実績事例を定期投稿しているか', importance: 'high' },
    { category: 'CTA', item: '「今すぐ連絡」「詳細を見る」ボタンが設定されているか', importance: 'high' },
  ],
  threads: [
    { category: 'プロフィール', item: 'InstagramとThreadsのリンクが繋がっているか', importance: 'high' },
    { category: '投稿', item: '不動産ノウハウや事例を文章で発信しているか', importance: 'high' },
    { category: 'CTA', item: '定期的にInstagramやLINEへの誘導をしているか', importance: 'critical' },
  ],
  linevoom: [
    { category: '投稿', item: 'LINE VOOMで動画・写真コンテンツを投稿しているか', importance: 'high' },
    { category: 'CTA', item: '投稿内にLINE公式への誘導があるか', importance: 'critical' },
  ],
  note: [
    { category: 'プロフィール', item: 'noteプロフィールに会社・専門分野が書かれているか', importance: 'high' },
    { category: '記事', item: '不動産知識・事例・体験談を詳細に発信しているか', importance: 'high' },
    { category: 'CTA', item: '記事内やプロフィールにLINE・HP誘導があるか', importance: 'critical' },
    { category: '更新頻度', item: '月2本以上記事を更新しているか', importance: 'medium' },
  ],
  blog: [
    { category: 'トップページ', item: '会社名・専門分野がすぐわかるか', importance: 'critical' },
    { category: '記事', item: 'お客様の悩みに答えるSEO記事があるか', importance: 'high' },
    { category: 'CTA', item: '記事内にLINE・問い合わせへの誘導があるか', importance: 'critical' },
    { category: '更新頻度', item: '月2本以上更新しているか', importance: 'high' },
  ],
  homepage: [
    { category: 'ファーストビュー', item: '何の会社か3秒以内に伝わるか', importance: 'critical' },
    { category: 'ファーストビュー', item: '誰向けのサービスか（売却・相続・購入等）が明確か', importance: 'critical' },
    { category: 'ファーストビュー', item: 'LINEボタン・電話ボタンが上部に見えるか', importance: 'critical' },
    { category: '導線', item: '問い合わせフォームへの導線が明確か', importance: 'critical' },
    { category: '導線', item: '売却・相続・購入など目的別のページがあるか', importance: 'high' },
    { category: '信頼', item: '代表者・スタッフの顔写真と自己紹介があるか', importance: 'high' },
    { category: '信頼', item: 'お客様の声・口コミ・実績が掲載されているか', importance: 'high' },
    { category: '信頼', item: '資格・免許・受賞歴が記載されているか', importance: 'medium' },
    { category: 'スマホ', item: 'スマホで見やすい（ボタンが押しやすい）か', importance: 'critical' },
    { category: 'スマホ', item: 'スマホ下部に固定のCTAバー（LINE・電話）があるか', importance: 'high' },
    { category: 'CTA', item: '「無料相談」「今すぐLINEで相談」等のCTAが目立つか', importance: 'critical' },
  ],
  lp: [
    { category: 'ファーストビュー', item: 'LPの目的（査定・相談・資料請求等）が一目でわかるか', importance: 'critical' },
    { category: 'ファーストビュー', item: '訴求内容がチラシ・広告と一致しているか', importance: 'critical' },
    { category: '導線', item: 'フォーム・LINE登録への導線が短く明確か', importance: 'critical' },
    { category: '信頼', item: '実績・口コミ・メディア掲載があるか', importance: 'high' },
    { category: 'スマホ', item: 'スマホで1スクロール以内にCTAが見えるか', importance: 'critical' },
    { category: 'CTA', item: 'CTAのコピーが具体的か（「今すぐ無料査定」等）', importance: 'critical' },
  ],
  inquiry_form: [
    { category: 'フォーム', item: '入力項目が最小限（名前・電話・相談内容だけ）になっているか', importance: 'critical' },
    { category: 'フォーム', item: 'スマホで入力しやすいか', importance: 'critical' },
    { category: 'フォーム', item: '送信後に「いつ連絡が来るか」を明示しているか', importance: 'high' },
    { category: '信頼', item: 'フォーム周辺に「個人情報の取扱い」の案内があるか', importance: 'medium' },
  ],
  appointment: [
    { category: '予約', item: '来店予約・相談予約が簡単にできるか', importance: 'critical' },
    { category: '予約', item: 'オンライン相談（Zoom等）の選択肢があるか', importance: 'high' },
    { category: '信頼', item: '担当者・場所・対応時間が明確か', importance: 'high' },
  ],
  line_official: [
    { category: '友だち追加', item: '友だち追加ページに「何ができるか」が書かれているか', importance: 'critical' },
    { category: '友だち追加', item: '「友だち追加する理由」（特典・情報提供等）が明確か', importance: 'critical' },
    { category: '初回メッセージ', item: '友だち追加直後に自動メッセージが届くか', importance: 'critical' },
    { category: 'リッチメニュー', item: 'リッチメニューに「売却」「相続」「購入」「来店予約」等のボタンがあるか', importance: 'critical' },
    { category: 'リッチメニュー', item: 'リッチメニューのボタンを押したとき、適切なページに飛ぶか', importance: 'high' },
    { category: '信頼', item: 'アカウント名に会社名または役割が含まれているか', importance: 'high' },
  ],
  suumo: [
    { category: '物件', item: '物件タイトルに「エリア・特徴・価格帯」が含まれているか', importance: 'critical' },
    { category: '写真', item: '1枚目の写真が物件の最大の魅力を伝えているか', importance: 'critical' },
    { category: '写真', item: '写真が10枚以上掲載されているか', importance: 'high' },
    { category: 'コメント', item: 'コメント冒頭（折りたたみ前）にお客様の得になる情報があるか', importance: 'critical' },
    { category: '会社', item: '会社・担当者情報が充実しているか', importance: 'high' },
    { category: '問い合わせ', item: '問い合わせボタンが目立つ位置にあるか', importance: 'critical' },
    { category: '差別化', item: '競合他社の物件と比べて選ばれる理由があるか', importance: 'high' },
  ],
  homes: [
    { category: '物件', item: '物件タイトルに検索されやすいキーワードがあるか', importance: 'critical' },
    { category: '写真', item: '写真が高品質で魅力的に見えるか', importance: 'critical' },
    { category: 'コメント', item: 'お客様目線のコメントが書かれているか', importance: 'high' },
    { category: '問い合わせ', item: '問い合わせ導線が明確か', importance: 'critical' },
  ],
  athome: [
    { category: '物件', item: '物件情報が詳細かつ正確に記載されているか', importance: 'critical' },
    { category: '写真', item: '写真が10枚以上あり、間取り図も掲載されているか', importance: 'high' },
    { category: '問い合わせ', item: '問い合わせボタンが目立つか', importance: 'critical' },
  ],
  yahoo_fudosan: [
    { category: '物件', item: 'Yahoo!不動産に最適化したタイトルと説明があるか', importance: 'critical' },
    { category: '写真', item: '高品質な写真が複数枚あるか', importance: 'high' },
  ],
  ouchino: [
    { category: '物件', item: 'オウチーノ向けの物件説明があるか', importance: 'high' },
    { category: '会社', item: '会社情報が充実しているか', importance: 'high' },
  ],
  rakumachi: [
    { category: '物件', item: '利回り・表面利回り・実質利回りが明記されているか', importance: 'critical' },
    { category: '物件', item: '収益シミュレーションがあるか', importance: 'high' },
    { category: '差別化', item: '投資家目線の情報（修繕履歴・入居状況等）があるか', importance: 'high' },
  ],
  kenbiya: [
    { category: '物件', item: '利回りと収益シミュレーションが正確に記載されているか', importance: 'critical' },
    { category: '物件', item: '物件の強み（立地・利便性・入居率等）が明確か', importance: 'high' },
  ],
  fudosan_invest: [
    { category: '物件', item: '投資家向けの詳細情報（利回り・収支計算等）があるか', importance: 'critical' },
    { category: '会社', item: '実績・信頼性が伝わる会社情報があるか', importance: 'high' },
  ],
  google_biz: [
    { category: '基本情報', item: '営業時間・住所・電話番号が正確に登録されているか', importance: 'critical' },
    { category: '基本情報', item: 'ウェブサイトのURLが登録されているか', importance: 'critical' },
    { category: '写真', item: '外観・内観・スタッフ写真が10枚以上登録されているか', importance: 'high' },
    { category: '口コミ', item: '口コミ件数が20件以上あるか', importance: 'critical' },
    { category: '口コミ', item: '平均評価が4.0以上か', importance: 'critical' },
    { category: '口コミ', item: '全ての口コミに返信しているか', importance: 'critical' },
    { category: '口コミ', item: '悪い口コミに誠実な対応ができているか', importance: 'high' },
    { category: 'サービス', item: 'サービス項目（売却・購入・賃貸等）が設定されているか', importance: 'high' },
    { category: 'Q&A', item: 'よくある質問が設定されているか', importance: 'medium' },
  ],
  google_analytics: [
    { category: '計測', item: 'GA4タグがホームページに正しく設置されているか', importance: 'critical' },
    { category: '目標', item: 'コンバージョン（問い合わせ・LINE登録）が計測設定されているか', importance: 'critical' },
    { category: 'レポート', item: '定期的にレポートを確認できる環境があるか', importance: 'high' },
  ],
  google_review: [
    { category: '口コミ数', item: '口コミが20件以上あるか', importance: 'critical' },
    { category: '評価', item: '平均評価が4.0以上か', importance: 'critical' },
    { category: '返信', item: '全口コミに返信しているか', importance: 'critical' },
    { category: '内容', item: '口コミ内容が具体的で信頼性があるか', importance: 'high' },
  ],
  qr_flyer: [
    { category: '一致性', item: 'チラシの訴求内容とQR遷移先の内容が一致しているか', importance: 'critical' },
    { category: '導線', item: 'QRを読んだ人が迷わずLINE登録・問い合わせできるか', importance: 'critical' },
    { category: 'スマホ', item: 'スマホで見やすい遷移先ページになっているか', importance: 'critical' },
    { category: 'CTA', item: 'LINEボタン・問い合わせボタンがわかりやすい場所にあるか', importance: 'critical' },
    { category: '特典', item: 'チラシで約束した特典・情報が遷移先にあるか', importance: 'high' },
  ],
  ad_account: [
    { category: '広告文', item: '広告文がターゲット（売主・買主・投資家等）に刺さるか', importance: 'critical' },
    { category: '遷移先', item: '広告クリック後の遷移先（LP・HP）と広告内容が一致しているか', importance: 'critical' },
    { category: 'CTA', item: '広告にCTAが含まれているか（「今すぐ無料査定」等）', importance: 'high' },
    { category: '予算', item: '予算配分がキャンペーン目的に合っているか', importance: 'high' },
  ],
  other: [
    { category: '基本', item: '何の会社・サービスかすぐ分かるか', importance: 'critical' },
    { category: '基本', item: '問い合わせ・相談の導線があるか', importance: 'critical' },
    { category: 'スマホ', item: 'スマホで問題なく見られるか', importance: 'high' },
  ],
};

const MISSING_NUMBERS: Record<ChannelCategoryType, string[]> = {
  instagram: ['リーチ数', 'プロフィールアクセス数', 'リンククリック数', '保存数', 'シェア数', 'フォロワー増加数', 'LINE登録数', '問い合わせ数', '広告費'],
  youtube: ['平均視聴時間', '視聴維持率', 'クリック率（CTR）', 'インプレッション数', '概要欄リンククリック数', 'チャンネル登録者増加数', '問い合わせ数'],
  tiktok: ['動画再生数', 'プロフィールアクセス数', 'フォロワー増加数', 'LINE登録数', '問い合わせ数'],
  x: ['ツイートインプレッション', 'プロフィールアクセス数', 'フォロワー増加数', 'リンククリック数'],
  facebook: ['リーチ数', 'エンゲージメント数', 'フォロワー増加数', 'リンククリック数'],
  threads: ['閲覧数', 'フォロワー増加数', 'リンククリック数'],
  linevoom: ['再生数', 'フォロワー増加数', 'LINE友だち追加数'],
  note: ['PV数', 'スキ数', 'フォロワー増加数', 'リンククリック数'],
  blog: ['アクセス数', 'ページビュー', '滞在時間', 'リンククリック数'],
  homepage: ['アクセス数（セッション）', 'ページ別PV', '平均滞在時間', '離脱率', 'LINEクリック数', 'フォーム到達数', 'フォーム完了数', '問い合わせ数'],
  lp: ['アクセス数', 'フォーム到達数', 'フォーム完了率', 'CV数（コンバージョン数）', '広告費', 'CPL（問い合わせ単価）'],
  inquiry_form: ['フォーム到達数', 'フォーム完了数', 'フォーム完了率', '問い合わせ数'],
  appointment: ['予約ページ到達数', '予約完了数', '予約完了率'],
  line_official: ['友だち追加数', 'ブロック数', 'ブロック率', 'リッチメニュークリック数', '配信クリック数', '相談メッセージ数', '問い合わせ数', '来店数', '成約数'],
  suumo: ['物件PV数', 'お気に入り数', '問い合わせ数', '反響率', '広告費', '掲載順位'],
  homes: ['物件PV数', 'お気に入り数', '問い合わせ数', '反響率', '広告費'],
  athome: ['物件PV数', '問い合わせ数', '反響率', '広告費'],
  yahoo_fudosan: ['物件PV数', '問い合わせ数', '反響率', '広告費'],
  ouchino: ['物件PV数', '問い合わせ数', '反響率'],
  rakumachi: ['物件PV数', 'お気に入り数', '問い合わせ数', '反響率', '広告費'],
  kenbiya: ['物件PV数', '問い合わせ数', '反響率', '広告費'],
  fudosan_invest: ['物件PV数', '問い合わせ数', '反響率'],
  google_biz: ['検索表示回数', 'マップ表示回数', '電話クリック数', 'ウェブサイトクリック数', 'ルート検索数', '写真閲覧数', '口コミ増加数'],
  google_analytics: ['アクセス数', 'ページビュー', '離脱率', 'コンバージョン数', 'CVR'],
  google_review: ['口コミ件数', '平均評価', '返信率', '新規口コミ数（月別）'],
  qr_flyer: ['QR読み取り数', '読み取り率', 'LINE登録数', '問い合わせ数', '来店数', '成約数'],
  ad_account: ['広告費', 'インプレッション数', 'クリック数', 'CTR', 'CV数', 'CPL', 'ROI'],
  other: ['アクセス数', 'クリック数', '問い合わせ数'],
};

const CHANNEL_SUMMARIES: Record<ChannelCategoryType, string> = {
  instagram: 'Instagramは公開プロフィール・投稿・リールの内容を確認できます。リーチやクリック等の数字はインサイトから補完が必要です。',
  youtube: 'YouTubeは動画タイトル・サムネイル・概要欄・再生リストを確認できます。視聴維持率等の数字はStudioから補完が必要です。',
  tiktok: 'TikTokは公開動画とプロフィールを確認できます。再生数等の数字は管理画面から補完が必要です。',
  x: 'Xはプロフィール・投稿内容を確認できます。インプレッション等の数字はアナリティクスから補完が必要です。',
  facebook: 'Facebookページの公開情報を確認できます。リーチ等の数字はインサイトから補完が必要です。',
  threads: 'Threadsのプロフィールと投稿を確認できます。数字は管理画面から補完が必要です。',
  linevoom: 'LINE VOOMの投稿を確認できます。数字はLINE管理画面から補完が必要です。',
  note: 'noteのプロフィールと記事を確認できます。PV数等の数字はnoteダッシュボードから補完が必要です。',
  blog: 'ブログの記事・導線を確認できます。アクセス数等の数字はGA等から補完が必要です。',
  homepage: 'ホームページの公開ページを確認できます。アクセス数等の数字はGA4から補完が必要です。',
  lp: 'LPの公開ページを確認できます。フォーム完了率等の数字は管理画面から補完が必要です。',
  inquiry_form: '問い合わせフォームのページを確認できます。到達数・完了数はGA4から補完が必要です。',
  appointment: '来店予約ページを確認できます。予約件数は管理ツールから補完が必要です。',
  line_official: 'LINE友だち追加ページを確認できます。友だち数・ブロック数はLINE管理画面から補完が必要です。',
  suumo: 'SUUMO物件ページの公開情報を確認できます。PV数・問い合わせ数はSUUMO管理画面から補完が必要です。',
  homes: "HOME'S物件ページを確認できます。数字はHOME'S管理画面から補完が必要です。",
  athome: 'athome物件ページを確認できます。数字はathome管理画面から補完が必要です。',
  yahoo_fudosan: 'Yahoo!不動産物件ページを確認できます。数字は管理画面から補完が必要です。',
  ouchino: 'オウチーノ物件ページを確認できます。数字は管理画面から補完が必要です。',
  rakumachi: '楽待物件ページを確認できます。PV数・問い合わせ数は楽待管理画面から補完が必要です。',
  kenbiya: '健美家物件ページを確認できます。数字は健美家管理画面から補完が必要です。',
  fudosan_invest: '不動産投資連合隊の物件ページを確認できます。数字は管理画面から補完が必要です。',
  google_biz: 'Googleビジネスプロフィールの公開情報・口コミを確認できます。表示回数等はGBP管理画面から補完が必要です。',
  google_analytics: 'GA4はURLからの公開分析は難しいため、管理画面・CSVから数字を補完してください。',
  google_review: 'Google口コミは件数・評価・内容・返信を確認できます。表示回数等はGBP管理画面から補完が必要です。',
  qr_flyer: 'QRコードの遷移先URLを確認できます。読み取り数・LINE登録数はQR管理ツールから補完が必要です。',
  ad_account: '広告の遷移先ページを確認できます。クリック数・費用はGoogle広告・Meta広告等の管理画面から補完が必要です。',
  other: '公開URLを確認できます。成果数字は各管理画面から補完が必要です。',
};

function calcLevel(url: string, method: DataInputMethod): 0 | 1 | 2 | 3 | 4 | 5 {
  if (!url) return 0;
  if (method === 'url_only') return 1;
  if (method === 'manual') return 2;
  if (method === 'screenshot' || method === 'csv') return 3;
  if (method === 'api') return 4;
  return 1;
}

export function runUrlAnalysis(
  type: ChannelCategoryType,
  url: string,
  method: DataInputMethod
): ChannelUrlAnalysis {
  const checklist = CHECKLISTS[type] ?? CHECKLISTS.other;
  const missingNumbers = MISSING_NUMBERS[type] ?? MISSING_NUMBERS.other;
  const summary = CHANNEL_SUMMARIES[type] ?? CHANNEL_SUMMARIES.other;

  const urlDomain = (() => {
    try { return new URL(url).hostname; } catch { return url; }
  })();

  const goodPoints: string[] = [];
  const warnPoints: string[] = [];

  if (url) {
    goodPoints.push(`URLが登録されています（${urlDomain}）`);
  }

  if (method === 'api') {
    goodPoints.push('公式連携済み：データ自動取得が可能です');
  } else if (method === 'manual') {
    goodPoints.push('手入力データで数字分析が可能です');
  } else if (method === 'screenshot' || method === 'csv') {
    goodPoints.push('スクショ・CSVで管理画面数字の補完ができます');
  }

  if (method === 'url_only') {
    warnPoints.push('URLのみ登録されています。管理画面の数字を追加すると、成果の良し悪しを正確に判断できます');
  }

  const criticalItems = checklist.filter(c => c.importance === 'critical');
  if (criticalItems.length > 0) {
    warnPoints.push(`重要確認ポイントが${criticalItems.length}件あります。下記のチェックリストを参照してください`);
  }

  const nextActions: string[] = [];
  if (method === 'url_only') {
    nextActions.push('管理画面の数字をスクショで貼るか、手入力で追加する');
    nextActions.push('数字が揃ったら「全チャネルを分析する」を実行する');
    nextActions.push('課題が見つかった項目をPDCAタスクに登録する');
  } else {
    nextActions.push('入力した数字と業界ベンチマークを自走分析ダッシュボードで比較する');
    nextActions.push('課題が見つかった項目をPDCAタスクに登録する');
    nextActions.push('7日後に数字の変化を確認する');
  }

  return {
    contentChecklist: checklist,
    missingNumbers,
    nextActions,
    warnPoints,
    goodPoints,
    summary,
    analyzedAt: new Date().toISOString(),
  };
}

export function calcChannelLevel(url: string, method: DataInputMethod): 0 | 1 | 2 | 3 | 4 | 5 {
  return calcLevel(url, method);
}

export const CHANNEL_LABELS: Record<ChannelCategoryType, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  x: 'X（旧Twitter）',
  facebook: 'Facebook',
  threads: 'Threads',
  linevoom: 'LINE VOOM',
  note: 'note',
  blog: 'ブログ',
  homepage: 'ホームページ',
  lp: 'LP（ランディングページ）',
  inquiry_form: '問い合わせフォーム',
  appointment: '来店予約ページ',
  line_official: '公式LINE',
  suumo: 'SUUMO',
  homes: "HOME'S",
  athome: 'athome',
  yahoo_fudosan: 'Yahoo!不動産',
  ouchino: 'オウチーノ',
  rakumachi: '楽待',
  kenbiya: '健美家',
  fudosan_invest: '不動産投資連合隊',
  google_biz: 'Googleビジネスプロフィール',
  google_analytics: 'Googleアナリティクス（GA4）',
  google_review: 'Google口コミ',
  qr_flyer: 'チラシQR遷移先',
  ad_account: '広告アカウント',
  other: 'その他URL',
};

export const CHANNEL_GROUPS: { label: string; types: ChannelCategoryType[] }[] = [
  { label: 'SNS', types: ['instagram', 'youtube', 'tiktok', 'x', 'facebook', 'threads', 'linevoom', 'note', 'blog'] },
  { label: 'ホームページ・LP', types: ['homepage', 'lp', 'inquiry_form', 'appointment'] },
  { label: '公式LINE', types: ['line_official'] },
  { label: 'ポータルサイト', types: ['suumo', 'homes', 'athome', 'yahoo_fudosan', 'ouchino', 'rakumachi', 'kenbiya', 'fudosan_invest'] },
  { label: 'Google', types: ['google_biz', 'google_analytics', 'google_review'] },
  { label: 'チラシ・QR', types: ['qr_flyer'] },
  { label: '広告', types: ['ad_account'] },
  { label: 'その他', types: ['other'] },
];

export const URL_PLACEHOLDERS: Partial<Record<ChannelCategoryType, string>> = {
  instagram: 'https://instagram.com/your_account',
  youtube: 'https://youtube.com/@your_channel',
  tiktok: 'https://tiktok.com/@your_account',
  x: 'https://x.com/your_account',
  facebook: 'https://facebook.com/your_page',
  threads: 'https://threads.net/@your_account',
  linevoom: 'https://line.me/R/ti/p/@your_id',
  note: 'https://note.com/your_account',
  blog: 'https://your-blog.com',
  homepage: 'https://your-company.com',
  lp: 'https://your-lp.com',
  inquiry_form: 'https://your-company.com/contact',
  appointment: 'https://your-company.com/reserve',
  line_official: 'https://line.me/R/ti/p/@your_id',
  suumo: 'https://suumo.jp/...',
  homes: 'https://www.homes.co.jp/...',
  athome: 'https://www.athome.co.jp/...',
  yahoo_fudosan: 'https://realestate.yahoo.co.jp/...',
  rakumachi: 'https://www.rakumachi.jp/...',
  kenbiya: 'https://www.kenbiya.com/...',
  google_biz: 'https://maps.google.com/?cid=...',
  google_review: 'https://maps.google.com/?cid=...',
  qr_flyer: 'https://your-qr-destination.com',
  other: 'https://example.com',
};

// チャネル別の手入力数字フィールド定義
export interface NumberField {
  key: string;
  label: string;
  unit: string;
  helpText: string;
  benchmark?: string;
}

export const MANUAL_NUMBER_FIELDS: Record<ChannelCategoryType, NumberField[]> = {
  instagram: [
    { key: 'reach', label: 'リーチ数', unit: '件', helpText: 'インサイト→リーチ', benchmark: '業界目安：フォロワーの30%以上' },
    { key: 'profileVisits', label: 'プロフィールアクセス数', unit: '件', helpText: 'インサイト→プロフィールへのアクセス', benchmark: '目安：リーチの3%以上' },
    { key: 'linkClicks', label: 'リンククリック数', unit: '件', helpText: 'インサイト→外部リンクのタップ', benchmark: '目安：プロフィールアクセスの15%以上' },
    { key: 'saves', label: '保存数', unit: '件', helpText: 'インサイト→保存' },
    { key: 'followersGained', label: 'フォロワー増加数', unit: '人', helpText: 'インサイト→フォロワー（増減）' },
    { key: 'lineRegistrations', label: 'LINE登録数', unit: '件', helpText: 'InstagramからのLINE登録数' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'Instagramから来た問い合わせ数' },
    { key: 'adCost', label: '広告費', unit: '円', helpText: 'Meta広告の費用（ある場合）' },
  ],
  youtube: [
    { key: 'views', label: '総再生数', unit: '回', helpText: 'YouTube Studio→アナリティクス' },
    { key: 'watchTimeMinutes', label: '総視聴時間', unit: '分', helpText: 'YouTube Studio→視聴時間' },
    { key: 'avgViewDuration', label: '平均視聴時間', unit: '秒', helpText: 'YouTube Studio→平均視聴時間', benchmark: '目安：動画長の50%以上' },
    { key: 'impressions', label: 'インプレッション数', unit: '回', helpText: 'YouTube Studio→インプレッション' },
    { key: 'thumbnailCTR', label: 'サムネイルCTR', unit: '%', helpText: 'YouTube Studio→クリック率', benchmark: '目安：4%以上' },
    { key: 'subscribersGained', label: 'チャンネル登録者増加', unit: '人', helpText: 'YouTube Studio→登録者' },
    { key: 'descriptionClicks', label: '概要欄クリック数', unit: '件', helpText: 'YouTube Studio→エンドカード→クリック' },
    { key: 'lineRegistrations', label: 'LINE登録数', unit: '件', helpText: 'YouTubeから来たLINE登録数' },
  ],
  tiktok: [
    { key: 'views', label: '再生数', unit: '回', helpText: 'TikTok Analytics→再生回数' },
    { key: 'reach', label: 'リーチ数', unit: '件', helpText: 'TikTok Analytics→リーチ' },
    { key: 'profileVisits', label: 'プロフィールアクセス数', unit: '件', helpText: 'TikTok Analytics' },
    { key: 'followersGained', label: 'フォロワー増加数', unit: '人', helpText: 'TikTok Analytics→フォロワー' },
    { key: 'lineRegistrations', label: 'LINE登録数', unit: '件', helpText: 'TikTokから来たLINE登録数' },
  ],
  x: [
    { key: 'impressions', label: 'インプレッション', unit: '回', helpText: 'X Analytics→インプレッション' },
    { key: 'profileVisits', label: 'プロフィールアクセス数', unit: '件', helpText: 'X Analytics' },
    { key: 'linkClicks', label: 'リンククリック数', unit: '件', helpText: 'X Analytics→リンクのクリック数' },
    { key: 'followersGained', label: 'フォロワー増加数', unit: '人', helpText: 'X Analytics→フォロワー増加' },
  ],
  facebook: [
    { key: 'reach', label: 'リーチ数', unit: '件', helpText: 'Facebookインサイト→リーチ' },
    { key: 'engagement', label: 'エンゲージメント数', unit: '件', helpText: 'Facebookインサイト' },
    { key: 'linkClicks', label: 'リンククリック数', unit: '件', helpText: 'Facebookインサイト→クリック' },
    { key: 'followersGained', label: 'ページいいね増加', unit: '件', helpText: 'Facebookインサイト→いいね！' },
  ],
  threads: [
    { key: 'views', label: '閲覧数', unit: '回', helpText: 'Threadsインサイト→閲覧' },
    { key: 'followersGained', label: 'フォロワー増加数', unit: '人', helpText: 'Threadsインサイト' },
  ],
  linevoom: [
    { key: 'plays', label: '再生数', unit: '回', helpText: 'LINE VOOM Analytics' },
    { key: 'followersGained', label: 'フォロワー増加数', unit: '人', helpText: 'LINE VOOM Analytics' },
    { key: 'lineRegistrations', label: 'LINE友だち追加数', unit: '件', helpText: 'LINE VOOMからの友だち追加' },
  ],
  note: [
    { key: 'views', label: 'PV数', unit: 'PV', helpText: 'noteダッシュボード→ビュー数' },
    { key: 'likes', label: 'スキ数', unit: '件', helpText: 'noteダッシュボード→スキ' },
    { key: 'followersGained', label: 'フォロワー増加数', unit: '人', helpText: 'noteダッシュボード' },
  ],
  blog: [
    { key: 'sessions', label: 'アクセス数', unit: 'セッション', helpText: 'GA4→概要→セッション数' },
    { key: 'pageViews', label: 'ページビュー数', unit: 'PV', helpText: 'GA4→ページとスクリーン' },
    { key: 'avgDuration', label: '平均滞在時間', unit: '秒', helpText: 'GA4→エンゲージメント→平均エンゲージメント時間' },
    { key: 'linkClicks', label: 'リンククリック数', unit: '件', helpText: 'GA4→イベント→click' },
  ],
  homepage: [
    { key: 'sessions', label: 'アクセス数（セッション）', unit: 'セッション', helpText: 'GA4→概要→セッション数', benchmark: '目安：月500以上' },
    { key: 'lineClicks', label: 'LINEクリック数', unit: '件', helpText: 'GA4→イベント→LINEのクリック', benchmark: '目安：アクセスの5%以上' },
    { key: 'phoneClicks', label: '電話クリック数', unit: '件', helpText: 'GA4→イベント→電話番号クリック' },
    { key: 'formReach', label: 'フォーム到達数', unit: '件', helpText: 'GA4→フォームページのセッション' },
    { key: 'formComplete', label: 'フォーム送信数', unit: '件', helpText: 'GA4→コンバージョン→フォーム送信', benchmark: '目安：フォーム到達の30%以上' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'フォーム送信数＋電話問い合わせ数' },
  ],
  lp: [
    { key: 'sessions', label: 'アクセス数', unit: 'セッション', helpText: 'GA4またはヒートマップのアクセス数' },
    { key: 'formReach', label: 'フォーム到達数', unit: '件', helpText: 'フォームを開いた人数' },
    { key: 'formComplete', label: 'フォーム送信数（CV数）', unit: '件', helpText: '実際に送信した人数', benchmark: '目安：アクセスの3%以上' },
    { key: 'adCost', label: '広告費', unit: '円', helpText: 'このLPへの広告費（ある場合）' },
    { key: 'cpl', label: '問い合わせ単価（CPL）', unit: '円', helpText: '広告費÷CV数' },
  ],
  inquiry_form: [
    { key: 'formReach', label: 'フォーム到達数', unit: '件', helpText: 'フォームページを開いた人数' },
    { key: 'formComplete', label: 'フォーム送信数', unit: '件', helpText: '実際に送信完了した人数', benchmark: '目安：到達の30%以上' },
    { key: 'inquiries', label: '問い合わせ数（合計）', unit: '件', helpText: 'フォーム＋電話＋LINE等の合計' },
  ],
  appointment: [
    { key: 'pageViews', label: '予約ページPV数', unit: 'PV', helpText: '予約ページのページビュー' },
    { key: 'reservations', label: '予約完了数', unit: '件', helpText: '実際に予約が完了した件数', benchmark: '目安：PVの10%以上' },
  ],
  line_official: [
    { key: 'friendsTotal', label: '友だち総数', unit: '人', helpText: 'LINE公式管理画面→友だち' },
    { key: 'friendsAdded', label: '友だち追加数（今月）', unit: '人', helpText: '今月の友だち追加数', benchmark: '目安：月20人以上' },
    { key: 'blocked', label: 'ブロック数（今月）', unit: '人', helpText: '今月のブロック数', benchmark: '目安：追加数の5%未満' },
    { key: 'richMenuClicks', label: 'リッチメニュークリック数', unit: '件', helpText: 'LINE公式管理画面→リッチメニュー', benchmark: '目安：友だちの15%以上' },
    { key: 'broadcastClicks', label: '配信クリック数', unit: '件', helpText: '配信メッセージのクリック数', benchmark: '目安：配信数の10%以上' },
    { key: 'consultMessages', label: '相談メッセージ数', unit: '件', helpText: '実際に相談が来たメッセージ数' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'LINEから来た問い合わせ数' },
    { key: 'contracts', label: '成約数', unit: '件', helpText: 'LINEがきっかけの成約数' },
  ],
  suumo: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: 'SUUMO管理画面→アクセス数', benchmark: '目安：月200PV以上' },
    { key: 'favorites', label: 'お気に入り数', unit: '件', helpText: 'SUUMO管理画面→お気に入り' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'SUUMO管理画面→反響数', benchmark: '目安：PVの2%以上' },
    { key: 'adCost', label: '広告費（月）', unit: '円', helpText: 'SUUMO掲載費用' },
  ],
  homes: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: "HOME'S管理画面→アクセス数" },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: "HOME'S管理画面→反響数" },
    { key: 'adCost', label: '広告費（月）', unit: '円', helpText: "HOME'S掲載費用" },
  ],
  athome: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: 'athome管理画面→アクセス数' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'athome管理画面→反響数' },
    { key: 'adCost', label: '広告費（月）', unit: '円', helpText: 'athome掲載費用' },
  ],
  yahoo_fudosan: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: 'Yahoo!不動産管理画面' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'Yahoo!不動産管理画面' },
    { key: 'adCost', label: '広告費（月）', unit: '円', helpText: 'Yahoo!不動産掲載費用' },
  ],
  ouchino: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: 'オウチーノ管理画面' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'オウチーノ管理画面' },
  ],
  rakumachi: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: '楽待管理画面→アクセス数', benchmark: '目安：月100PV以上' },
    { key: 'favorites', label: 'お気に入り数', unit: '件', helpText: '楽待管理画面' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: '楽待管理画面→反響数' },
    { key: 'adCost', label: '広告費（月）', unit: '円', helpText: '楽待掲載費用' },
  ],
  kenbiya: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: '健美家管理画面' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: '健美家管理画面' },
    { key: 'adCost', label: '広告費（月）', unit: '円', helpText: '健美家掲載費用' },
  ],
  fudosan_invest: [
    { key: 'pageViews', label: '物件PV数', unit: 'PV', helpText: '不動産投資連合隊管理画面' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: '不動産投資連合隊管理画面' },
  ],
  google_biz: [
    { key: 'searchViews', label: '検索表示回数', unit: '回', helpText: 'Googleビジネスプロフィール管理→インサイト' },
    { key: 'mapViews', label: 'マップ表示回数', unit: '回', helpText: 'GBP管理→インサイト' },
    { key: 'phoneClicks', label: '電話クリック数', unit: '件', helpText: 'GBP管理→電話をかける', benchmark: '目安：表示回数の0.5%以上' },
    { key: 'websiteClicks', label: 'HPクリック数', unit: '件', helpText: 'GBP管理→ウェブサイト' },
    { key: 'routeSearches', label: 'ルート検索数', unit: '件', helpText: 'GBP管理→ルートを表示' },
    { key: 'reviewCount', label: '口コミ件数', unit: '件', helpText: '現在の口コミ総数', benchmark: '目安：20件以上' },
    { key: 'reviewRating', label: '平均評価', unit: '点', helpText: '現在の平均星評価', benchmark: '目安：4.0以上' },
  ],
  google_analytics: [
    { key: 'sessions', label: 'セッション数', unit: 'セッション', helpText: 'GA4→概要→セッション' },
    { key: 'users', label: 'ユーザー数', unit: 'ユーザー', helpText: 'GA4→概要→ユーザー' },
    { key: 'conversions', label: 'CV数（コンバージョン）', unit: '件', helpText: 'GA4→コンバージョン' },
    { key: 'cvr', label: 'CVR（コンバージョン率）', unit: '%', helpText: 'GA4→コンバージョン率' },
  ],
  google_review: [
    { key: 'reviewCount', label: '口コミ件数', unit: '件', helpText: '現在の口コミ総数', benchmark: '目安：20件以上' },
    { key: 'reviewRating', label: '平均評価', unit: '点', helpText: '現在の平均星評価', benchmark: '目安：4.0以上' },
    { key: 'replyRate', label: '返信率', unit: '%', helpText: '返信済み口コミ÷全口コミ×100', benchmark: '目安：100%' },
    { key: 'newReviews', label: '新規口コミ数（今月）', unit: '件', helpText: '今月追加された口コミ数' },
  ],
  qr_flyer: [
    { key: 'distributed', label: 'チラシ配布枚数', unit: '枚', helpText: '配布したチラシの枚数' },
    { key: 'qrScans', label: 'QR読み取り数', unit: '件', helpText: 'QRコード管理ツールで確認', benchmark: '目安：配布数の0.3%以上' },
    { key: 'lineRegistrations', label: 'LINE登録数', unit: '件', helpText: 'チラシQRからのLINE登録数' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: 'チラシきっかけの問い合わせ数' },
    { key: 'contracts', label: '成約数', unit: '件', helpText: 'チラシきっかけの成約数' },
    { key: 'cost', label: 'チラシ総費用', unit: '円', helpText: '印刷費＋配布費用' },
  ],
  ad_account: [
    { key: 'adCost', label: '広告費', unit: '円', helpText: 'Google広告・Meta広告等の費用', benchmark: '目安：ROI3倍以上' },
    { key: 'impressions', label: 'インプレッション数', unit: '回', helpText: '広告が表示された回数' },
    { key: 'clicks', label: 'クリック数', unit: '件', helpText: '広告がクリックされた回数' },
    { key: 'ctr', label: 'クリック率（CTR）', unit: '%', helpText: 'クリック数÷インプレッション×100', benchmark: '目安：1%以上' },
    { key: 'cv', label: 'CV数（問い合わせ数）', unit: '件', helpText: '広告からの問い合わせ数' },
    { key: 'cpl', label: '問い合わせ単価（CPL）', unit: '円', helpText: '広告費÷CV数', benchmark: '目安：30,000円未満' },
    { key: 'revenue', label: '売上', unit: '円', helpText: '広告経由の売上合計' },
    { key: 'roi', label: 'ROI', unit: '倍', helpText: '売上÷広告費', benchmark: '目安：3倍以上' },
  ],
  other: [
    { key: 'sessions', label: 'アクセス数', unit: '件', helpText: 'アクセス数・閲覧数' },
    { key: 'clicks', label: 'クリック数', unit: '件', helpText: 'リンクやボタンのクリック数' },
    { key: 'inquiries', label: '問い合わせ数', unit: '件', helpText: '問い合わせ数' },
    { key: 'contracts', label: '成約数', unit: '件', helpText: '成約数' },
  ],
};
