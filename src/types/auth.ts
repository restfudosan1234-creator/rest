export type ChannelConnectionStatus = 'connected' | 'manual' | 'disconnected';

export interface ChannelConnections {
  instagram: ChannelConnectionStatus;
  youtube: ChannelConnectionStatus;
  line: ChannelConnectionStatus;
  googleAnalytics: ChannelConnectionStatus;
  googleBusiness: ChannelConnectionStatus;
  suumo: ChannelConnectionStatus;
  homes: ChannelConnectionStatus;
  athome: ChannelConnectionStatus;
  rakumachi: ChannelConnectionStatus;
  kenbiya: ChannelConnectionStatus;
  flyer: ChannelConnectionStatus;
  phone: ChannelConnectionStatus;
  form: ChannelConnectionStatus;
}

export interface Company {
  id: string;
  name: string;
  storeName: string;
  contactName: string;
  email: string;
  password: string;
  logoUrl?: string;
  address: string;
  phone: string;
  websiteUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  lineUrl: string;
  googleBizUrl: string;
  gaPropertyId: string;
  channels: ChannelConnections;
  createdAt: string;
}

export type UserRole = 'admin' | 'staff';

export interface AuthState {
  companies: Company[];
  currentCompanyId: string | null;
}

export const defaultChannels: ChannelConnections = {
  instagram: 'disconnected',
  youtube: 'disconnected',
  line: 'disconnected',
  googleAnalytics: 'disconnected',
  googleBusiness: 'disconnected',
  suumo: 'disconnected',
  homes: 'disconnected',
  athome: 'disconnected',
  rakumachi: 'disconnected',
  kenbiya: 'disconnected',
  flyer: 'disconnected',
  phone: 'disconnected',
  form: 'disconnected',
};
