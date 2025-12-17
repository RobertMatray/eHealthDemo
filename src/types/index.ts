// 4ka.sk Login Configuration
export const LOGIN_CONFIG = {
  loginPageUrl: 'https://www.4ka.sk/moja-zona/prihlasenie/',
  accountApiUrl: 'https://www.4ka.sk/moja-zona/acr-api2/aggregation',
  successUrlPatterns: ['/moja-zona/acr/', '/moja-zona/ecare/', '/moja-zona/dashboard'],
};

// Token storage keys
export const TOKEN_KEYS = {
  isLoggedIn: 'auth_is_logged_in',
  userInfo: 'auth_user_info',
  loginTimestamp: 'auth_login_timestamp',
  language: 'app_language',
  theme: 'app_theme',
};

// Account data types from 4ka API
export interface PhoneBookEntry {
  id: number;
  name: string;
}

export interface TopupEntry {
  type: string;
  status: string;
  id: number;
}

export interface UserManagementData {
  msisdn: string;
  businessRole: string;
  topupsList: TopupEntry[] | null;
  phoneBook: PhoneBookEntry;
  login: string | null;
}

export interface InvoiceRole {
  businessRole: string;
  variableSymbol: string;
  login: string;
  firstName: string | null;
  lastName: string | null;
}

export interface AccountData {
  result: string;
  userManagementDataList: UserManagementData[];
  invoiceRoleList: InvoiceRole[];
  userInboxStats: { unread: number };
}

// User info from JWT
export interface UserInfo {
  userId: string;
  firstName: string;
  lastName: string;
  login: string;
  accountType: string;
}

// Design themes
export type Theme = 'classic' | '4ka' | 'orange' | 'o2';

// Supported languages
export type Language = 'en' | 'sk' | 'zh' | 'ru';

// Health Event types
export type HealthEventType =
  | 'highHeartRate'
  | 'lowHeartRate'
  | 'irregularRhythm'
  | 'lowBloodOxygen'
  | 'walkingSteadiness'
  | 'environmentalAudioExposure'
  | 'headphoneAudioExposure';

export interface HealthEvent {
  id: string;
  type: HealthEventType;
  timestamp: Date;
  value?: number;
  unit?: string;
}

// Health Categories Configuration
export interface HealthCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  unit: string;
  type: 'quantity' | 'category';
  identifier: string;
  description: string;
}

// Theme colors
export interface ThemeColors {
  background: string;
  cardBackground: string;
  text: string;
  textSecondary: string;
  gridLine: string;
  separator: string;
  primary: string;
  secondary: string;
  error: string;
  success: string;
  statusBarStyle: 'light' | 'dark';
}

// Daily data for charts
export interface DailyData {
  date: Date;
  value: number;
  dayName: string;
  dayNameShort: string;
  isToday: boolean;
  sleepBreakdown?: {
    deep: number;
    core: number;
    rem: number;
    awake: number;
  };
}

// Screen types
export type Screen = 'home' | 'detail' | 'account' | 'login';
