import { HealthEventType } from '../types';

// Format value based on category
export const formatValue = (value: number, unit: string): string => {
  if (unit === 'hours') {
    const hours = Math.floor(value);
    const minutes = Math.round((value - hours) * 60);
    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${minutes}m`;
    }
  }
  if (unit === 'km') {
    return value.toFixed(2);
  }
  if (unit === '%') {
    return `${Math.round(value * 100)}`;
  }
  if (unit === 'kcal' || unit === 'steps' || unit === 'count' || unit === 'floors') {
    return Math.round(value).toLocaleString();
  }
  return Math.round(value).toString();
};

// Format date for display
export const formatDate = (date: Date): string => {
  return date.toLocaleDateString();
};

// Format time for display
export const formatTime = (date: Date): string => {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Format date and time
export const formatDateTime = (date: Date): string => {
  return `${formatDate(date)} ${formatTime(date)}`;
};

// Get event icon
export const getEventIcon = (type: HealthEventType): string => {
  switch (type) {
    case 'highHeartRate':
      return '💓';
    case 'lowHeartRate':
      return '💔';
    case 'irregularRhythm':
      return '💗';
    case 'lowBloodOxygen':
      return '🫁';
    case 'walkingSteadiness':
      return '🚶';
    case 'environmentalAudioExposure':
      return '🔊';
    case 'headphoneAudioExposure':
      return '🎧';
    default:
      return '⚠️';
  }
};

// Get event color
export const getEventColor = (type: HealthEventType): string => {
  switch (type) {
    case 'highHeartRate':
    case 'lowHeartRate':
    case 'irregularRhythm':
      return '#FF2D55';
    case 'lowBloodOxygen':
      return '#0A84FF';
    case 'walkingSteadiness':
      return '#FF9500';
    case 'environmentalAudioExposure':
    case 'headphoneAudioExposure':
      return '#AF52DE';
    default:
      return '#FF453A';
  }
};

// Generate a simple user ID
export const generateUserId = (): string => {
  return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};
