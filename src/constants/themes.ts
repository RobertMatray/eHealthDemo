import { Theme, ThemeColors, Language } from '../types';

export const THEME_NAMES: Record<Theme, Record<Language, string>> = {
  classic: {
    en: 'Classic (Dark)',
    sk: 'Klasický (Tmavý)',
    zh: '经典（深色）',
    ru: 'Классика (Тёмная)',
  },
  '4ka': {
    en: '4ka Style',
    sk: '4ka Štýl',
    zh: '4ka 风格',
    ru: '4ka Стиль',
  },
  orange: {
    en: 'Orange Style',
    sk: 'Orange Štýl',
    zh: 'Orange 风格',
    ru: 'Orange Стиль',
  },
  o2: {
    en: 'O2 Style',
    sk: 'O2 Štýl',
    zh: 'O2 风格',
    ru: 'O2 Стиль',
  },
};

export const THEME_COLORS: Record<Theme, ThemeColors> = {
  classic: {
    background: '#000000',
    cardBackground: '#1C1C1E',
    text: '#FFFFFF',
    textSecondary: '#8E8E93',
    gridLine: '#38383A',
    separator: '#38383A',
    primary: '#0A84FF',
    secondary: '#5856D6',
    error: '#FF453A',
    success: '#30D158',
    statusBarStyle: 'light',
  },
  '4ka': {
    background: '#F0F4F8',
    cardBackground: '#FFFFFF',
    text: '#000000',
    textSecondary: '#5A6578',
    gridLine: '#E2E8F0',
    separator: '#E2E8F0',
    primary: '#07C4C1', // 4ka Teal/Cyan
    secondary: '#FFD000', // 4ka Yellow
    error: '#E53935',
    success: '#07C4C1',
    statusBarStyle: 'dark',
  },
  orange: {
    background: '#FFFFFF',
    cardBackground: '#F5F5F5',
    text: '#000000',
    textSecondary: '#666666',
    gridLine: '#E0E0E0',
    separator: '#E0E0E0',
    primary: '#FF7900', // Orange brand color
    secondary: '#000000', // Black accent
    error: '#D32F2F',
    success: '#4CAF50',
    statusBarStyle: 'dark',
  },
  o2: {
    background: '#F2F7FB', // Light blue background
    cardBackground: '#FFFFFF',
    text: '#022C59', // Dark blue-gray
    textSecondary: '#496889', // Muted blue
    gridLine: '#BED9ED',
    separator: '#BED9ED',
    primary: '#0090D0', // O2 Blue brand color
    secondary: '#00008C', // Dark blue accent
    error: '#D32F2F',
    success: '#4CAF50',
    statusBarStyle: 'dark',
  },
};

// Helper function to get colors for a theme
export const getThemeColors = (theme: Theme): ThemeColors => {
  return THEME_COLORS[theme];
};
