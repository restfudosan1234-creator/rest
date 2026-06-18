import type { AuthState, Company, ChannelConnections } from '../types/auth';
import { defaultChannels } from '../types/auth';

const AUTH_KEY = 'realestate_auth_state';

export function loadAuth(): AuthState {
  try {
    const saved = localStorage.getItem(AUTH_KEY);
    if (saved) return JSON.parse(saved) as AuthState;
  } catch {}
  return { companies: [], currentCompanyId: null };
}

export function saveAuth(auth: AuthState) {
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  } catch {}
}

export function registerCompany(auth: AuthState, data: Omit<Company, 'id' | 'channels' | 'createdAt'>): { auth: AuthState; company: Company } {
  const company: Company = {
    ...data,
    id: `co_${Date.now()}`,
    channels: { ...defaultChannels },
    createdAt: new Date().toISOString().slice(0, 10),
  };
  const newAuth: AuthState = {
    companies: [...auth.companies, company],
    currentCompanyId: company.id,
  };
  return { auth: newAuth, company };
}

export function loginCompany(auth: AuthState, email: string, password: string): Company | null {
  return auth.companies.find(c => c.email === email && c.password === password) || null;
}

export function getCurrentCompany(auth: AuthState): Company | null {
  if (!auth.currentCompanyId) return null;
  return auth.companies.find(c => c.id === auth.currentCompanyId) || null;
}

export function updateCompany(auth: AuthState, update: Partial<Company>): AuthState {
  return {
    ...auth,
    companies: auth.companies.map(c =>
      c.id === auth.currentCompanyId ? { ...c, ...update } : c
    ),
  };
}

export function updateChannel(auth: AuthState, channel: keyof ChannelConnections, status: Company['channels'][keyof ChannelConnections]): AuthState {
  const company = getCurrentCompany(auth);
  if (!company) return auth;
  return updateCompany(auth, {
    channels: { ...company.channels, [channel]: status },
  });
}

export function getDataKey(companyId: string) {
  return `realestate_data_${companyId}`;
}

export function getCompanyConnectionScore(channels: ChannelConnections): number {
  const vals = Object.values(channels);
  const connected = vals.filter(v => v === 'connected').length;
  const manual = vals.filter(v => v === 'manual').length;
  return Math.round(((connected * 2 + manual) / (vals.length * 2)) * 100);
}
