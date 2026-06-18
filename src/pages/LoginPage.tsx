import { useState } from 'react';
import type { AuthState, Company } from '../types/auth';
import { defaultChannels } from '../types/auth';
import { registerCompany, loginCompany } from '../utils/auth';
import { Building2, ChevronRight, Eye, EyeOff } from 'lucide-react';

interface Props {
  auth: AuthState;
  onAuth: (auth: AuthState, company: Company) => void;
}

export default function LoginPage({ auth, onAuth }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  // Register fields
  const [reg, setReg] = useState({
    name: '', storeName: '', contactName: '', email: '',
    password: '', password2: '', address: '', phone: '',
    websiteUrl: '', instagramUrl: '', youtubeUrl: '', lineUrl: '',
    googleBizUrl: '', gaPropertyId: '',
  });

  const handleLogin = () => {
    setError('');
    const company = loginCompany(auth, email, password);
    if (!company) { setError('メールアドレスまたはパスワードが正しくありません'); return; }
    onAuth({ ...auth, currentCompanyId: company.id }, company);
  };

  const handleRegister = () => {
    setError('');
    if (!reg.name || !reg.email || !reg.password) { setError('会社名・メールアドレス・パスワードは必須です'); return; }
    if (reg.password !== reg.password2) { setError('パスワードが一致しません'); return; }
    if (auth.companies.find(c => c.email === reg.email)) { setError('このメールアドレスは既に登録されています'); return; }
    const { auth: newAuth, company } = registerCompany(auth, {
      name: reg.name, storeName: reg.storeName, contactName: reg.contactName,
      email: reg.email, password: reg.password, address: reg.address,
      phone: reg.phone, websiteUrl: reg.websiteUrl, instagramUrl: reg.instagramUrl,
      youtubeUrl: reg.youtubeUrl, lineUrl: reg.lineUrl, googleBizUrl: reg.googleBizUrl,
      gaPropertyId: reg.gaPropertyId,
    });
    onAuth(newAuth, company);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <Building2 size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">不動産AI集客分析</h1>
          <p className="text-gray-500 text-sm mt-1">会社ごとに管理できる集客分析プラットフォーム</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          {/* Tab */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
            {(['login', 'register'] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${mode === m ? 'bg-white text-blue-700 shadow' : 'text-gray-500'}`}>
                {m === 'login' ? 'ログイン' : '新規登録'}
              </button>
            ))}
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>}

          {mode === 'login' ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 font-medium">メールアドレス</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="example@company.com"
                  className="w-full mt-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs text-gray-500 font-medium">パスワード</label>
                <div className="relative mt-1">
                  <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="パスワードを入力"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10" />
                  <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-3 text-gray-400">
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <button onClick={handleLogin}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors">
                ログイン <ChevronRight size={16} />
              </button>

              {/* Demo login */}
              {auth.companies.length === 0 && (
                <button onClick={() => {
                  const demoCompany: Company = {
                    id: 'demo', name: 'サンプル不動産株式会社', storeName: '豊橋店',
                    contactName: '田中 太郎', email: 'demo@sample.com', password: 'demo',
                    address: '愛知県豊橋市神明町1-1', phone: '0532-00-0000',
                    websiteUrl: 'https://example.com', instagramUrl: '', youtubeUrl: '',
                    lineUrl: '', googleBizUrl: '', gaPropertyId: '',
                    channels: { ...defaultChannels, instagram: 'manual', line: 'manual', suumo: 'manual', homes: 'manual' },
                    createdAt: new Date().toISOString().slice(0, 10),
                  };
                  const newAuth: AuthState = { companies: [demoCompany], currentCompanyId: 'demo' };
                  onAuth(newAuth, demoCompany);
                }}
                  className="w-full border-2 border-dashed border-blue-200 text-blue-600 py-3 rounded-xl text-sm font-medium hover:bg-blue-50">
                  デモアカウントで試す
                </button>
              )}

              {auth.companies.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-gray-400 mb-2 text-center">登録済みアカウント</p>
                  {auth.companies.map(c => (
                    <button key={c.id} onClick={() => { setEmail(c.email); }}
                      className="w-full text-left text-xs px-3 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg mb-1 flex items-center gap-2">
                      <Building2 size={12} className="text-gray-400" />
                      <span className="font-medium text-gray-700">{c.name}</span>
                      <span className="text-gray-400">{c.email}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {[
                { key: 'name', label: '会社名 *', type: 'text', placeholder: '豊橋不動産株式会社' },
                { key: 'storeName', label: '店舗名', type: 'text', placeholder: '豊橋本店' },
                { key: 'contactName', label: '担当者名', type: 'text', placeholder: '田中 太郎' },
                { key: 'email', label: 'メールアドレス *', type: 'email', placeholder: 'admin@company.com' },
                { key: 'password', label: 'パスワード *', type: 'password', placeholder: '8文字以上' },
                { key: 'password2', label: 'パスワード（確認） *', type: 'password', placeholder: '同じパスワードを入力' },
                { key: 'phone', label: '電話番号', type: 'tel', placeholder: '0532-00-0000' },
                { key: 'address', label: '所在地', type: 'text', placeholder: '愛知県豊橋市...' },
                { key: 'websiteUrl', label: 'ホームページURL', type: 'url', placeholder: 'https://example.com' },
                { key: 'instagramUrl', label: 'Instagram URL', type: 'url', placeholder: 'https://instagram.com/...' },
                { key: 'youtubeUrl', label: 'YouTube URL', type: 'url', placeholder: 'https://youtube.com/...' },
                { key: 'lineUrl', label: '公式LINE URL', type: 'url', placeholder: 'https://lin.ee/...' },
                { key: 'googleBizUrl', label: 'Google口コミURL', type: 'url', placeholder: 'https://maps.google.com/...' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-gray-500">{f.label}</label>
                  <input type={f.type} value={(reg as any)[f.key]} placeholder={f.placeholder}
                    onChange={e => setReg(prev => ({ ...prev, [f.key]: e.target.value }))}
                    className="w-full mt-0.5 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
              <button onClick={handleRegister}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 sticky bottom-0 mt-4">
                アカウントを作成 <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
