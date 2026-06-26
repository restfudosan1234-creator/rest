import { useState, useEffect } from 'react';
import { Users, TrendingUp, Phone, MessageCircle, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

interface ShindanEntry {
  id: string;
  resultType: 'A' | 'B' | 'C';
  answers: {
    rent: string;
    income: string;
    loan: string;
    timing: string;
    concern: string;
  };
  answeredAt: string;
  ua?: string;
}

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

const TYPE_LABELS: Record<string, { label: string; color: string; bg: string; desc: string }> = {
  A: { label: '結果A', color: 'text-green-700', bg: 'bg-green-50 border-green-200', desc: '今の家賃を資産に変えられる可能性あり' },
  B: { label: '結果B', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', desc: 'まずは住宅ローンの整理からがおすすめ' },
  C: { label: '結果C', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200', desc: 'まずは情報収集からでOK' },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  const h = Math.floor(min / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}日前`;
  if (h > 0) return `${h}時間前`;
  if (min > 0) return `${min}分前`;
  return 'たった今';
}

function detectDevice(ua: string = '') {
  if (/iPhone|iPad|iPod/i.test(ua)) return '📱 iOS';
  if (/Android/i.test(ua)) return '📱 Android';
  if (/Macintosh/i.test(ua)) return '💻 Mac';
  if (/Windows/i.test(ua)) return '💻 Windows';
  return '🖥 その他';
}

export default function ShindanResults() {
  const [entries, setEntries] = useState<ShindanEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'A' | 'B' | 'C'>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${SERVER_URL}/api/shindan/results`);
      if (!res.ok) throw new Error('取得失敗');
      const data = await res.json();
      setEntries(data.results || []);
    } catch {
      setError('サーバーに接続できませんでした。サーバーが起動しているか確認してください。');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = filter === 'all' ? entries : entries.filter(e => e.resultType === filter);
  const counts = { A: entries.filter(e => e.resultType === 'A').length, B: entries.filter(e => e.resultType === 'B').length, C: entries.filter(e => e.resultType === 'C').length };

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">LINE診断 結果一覧</h2>
          <p className="text-sm text-gray-500 mt-0.5">独身のための家探し診断ツールの回答データ</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">
          <RefreshCw size={14} /> 更新
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-gray-800">{entries.length}</div>
          <div className="text-xs text-gray-500 mt-0.5">合計回答数</div>
        </div>
        {(['A','B','C'] as const).map(t => (
          <div key={t} className={`rounded-xl border p-4 text-center ${TYPE_LABELS[t].bg}`}>
            <div className={`text-2xl font-bold ${TYPE_LABELS[t].color}`}>{counts[t]}</div>
            <div className={`text-xs mt-0.5 ${TYPE_LABELS[t].color}`}>結果{t}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(['all','A','B','C'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
              filter === f ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
            }`}>
            {f === 'all' ? 'すべて' : `結果${f}（${counts[f]}件）`}
          </button>
        ))}
      </div>

      {/* List */}
      {loading && (
        <div className="text-center py-12 text-gray-400">読み込み中...</div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">{error}</div>
      )}
      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <Users size={32} className="mx-auto mb-2 opacity-40" />
          <p>まだ回答データがありません</p>
          <p className="text-xs mt-1">診断ツールへのアクセスが始まると、ここに結果が表示されます</p>
        </div>
      )}
      {!loading && filtered.map((entry, i) => {
        const t = TYPE_LABELS[entry.resultType];
        const isOpen = expanded === entry.id;
        return (
          <div key={entry.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <button className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50 transition-colors"
              onClick={() => setExpanded(isOpen ? null : entry.id)}>
              <span className={`text-xs font-bold px-2 py-1 rounded-md border ${t.bg} ${t.color}`}>{t.label}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{t.desc}</p>
                <p className="text-xs text-gray-400 mt-0.5">{timeAgo(entry.answeredAt)} · {detectDevice(entry.ua || '')}</p>
              </div>
              <span className="text-gray-400 shrink-0">{isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</span>
            </button>
            {isOpen && (
              <div className="border-t border-gray-100 px-4 pb-4 pt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {[
                    ['家賃', entry.answers.rent],
                    ['年収', entry.answers.income],
                    ['ローン', entry.answers.loan],
                    ['購入時期', entry.answers.timing],
                    ['一番の気になること', entry.answers.concern],
                  ].map(([label, val]) => (
                    <div key={label} className="bg-gray-50 rounded-lg px-3 py-2">
                      <div className="text-xs text-gray-400">{label}</div>
                      <div className="text-sm font-medium text-gray-700 mt-0.5">{val}</div>
                    </div>
                  ))}
                  <div className="bg-gray-50 rounded-lg px-3 py-2">
                    <div className="text-xs text-gray-400">回答日時</div>
                    <div className="text-sm font-medium text-gray-700 mt-0.5">
                      {new Date(entry.answeredAt).toLocaleString('ja-JP', { month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit' })}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <a href="https://lin.ee/z65PNSZ" target="_blank" rel="noopener"
                    className="flex items-center gap-1.5 px-3 py-2 bg-green-500 text-white text-xs font-bold rounded-lg hover:bg-green-600">
                    <MessageCircle size={12} /> LINEで連絡
                  </a>
                  <a href="tel:0532551555"
                    className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 text-white text-xs font-bold rounded-lg hover:bg-orange-600">
                    <Phone size={12} /> 電話する
                  </a>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Shindan link */}
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp size={16} className="text-orange-500" />
          <span className="text-sm font-bold text-gray-700">診断ツールのURL</span>
        </div>
        <p className="text-xs text-gray-500 mb-2">以下のURLをLINEリッチメニューに設定してください</p>
        <code className="block text-xs bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-700 break-all select-all">
          {window.location.origin.replace(':4173', ':3001').replace(':5173', ':3001')}/shindan
        </code>
      </div>
    </div>
  );
}
