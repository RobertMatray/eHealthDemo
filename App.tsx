import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Platform, Dimensions, SafeAreaView, ActivityIndicator, Alert, Modal, TextInput, KeyboardAvoidingView } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import HealthKit from '@kingstinct/react-native-healthkit';
import Svg, { Rect, Text as SvgText, Line } from 'react-native-svg';
import * as SecureStore from 'expo-secure-store';
import { WebView } from 'react-native-webview';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 40;
const CHART_HEIGHT = 180;
const CHART_PADDING_LEFT = 45;
const CHART_PADDING_BOTTOM = 30;

// 4ka.sk Login Configuration
const LOGIN_CONFIG = {
  // Direct login page URL
  loginPageUrl: 'https://www.4ka.sk/moja-zona/prihlasenie/',
  // Account API URL
  accountApiUrl: 'https://www.4ka.sk/moja-zona/acr-api2/aggregation',
  // Success URL patterns - after login user is redirected here
  successUrlPatterns: ['/moja-zona/acr/', '/moja-zona/ecare/', '/moja-zona/dashboard'],
};

// Account data types from 4ka API
interface PhoneBookEntry {
  id: number;
  name: string;
}

interface TopupEntry {
  type: string;
  status: string;
  id: number;
}

interface UserManagementData {
  msisdn: string;
  businessRole: string;
  topupsList: TopupEntry[] | null;
  phoneBook: PhoneBookEntry;
  login: string | null;
}

interface InvoiceRole {
  businessRole: string;
  variableSymbol: string;
  login: string;
  firstName: string | null;
  lastName: string | null;
}

interface AccountData {
  result: string;
  userManagementDataList: UserManagementData[];
  invoiceRoleList: InvoiceRole[];
  userInboxStats: { unread: number };
}

// Token storage keys
const TOKEN_KEYS = {
  isLoggedIn: 'auth_is_logged_in',
  userInfo: 'auth_user_info',
  loginTimestamp: 'auth_login_timestamp',
  language: 'app_language',
  theme: 'app_theme',
};

// Design themes
type Theme = 'classic' | '4ka' | 'orange' | 'o2';

const THEME_NAMES: Record<Theme, Record<Language, string>> = {
  classic: { en: 'Classic (Dark)', sk: 'Klasický (Tmavý)', zh: '经典（深色）', ru: 'Классика (Тёмная)' },
  '4ka': { en: '4ka Style', sk: '4ka Štýl', zh: '4ka 风格', ru: '4ka Стиль' },
  orange: { en: 'Orange Style', sk: 'Orange Štýl', zh: 'Orange 风格', ru: 'Orange Стиль' },
  o2: { en: 'O2 Style', sk: 'O2 Štýl', zh: 'O2 风格', ru: 'O2 Стиль' },
};

// Supported languages
type Language = 'en' | 'sk' | 'zh' | 'ru';

const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'EN',
  sk: 'SK',
  zh: '中',
  ru: 'RU',
};

// Translations
const TRANSLATIONS: Record<Language, Record<string, string>> = {
  en: {
    // Login screen
    appTitle: 'eHealth Demo',
    loginSubtitle: 'Sign in with your 4ka account',
    emailLabel: 'Email or Phone Number',
    emailPlaceholder: 'Enter email or phone',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter password',
    signIn: 'Sign In',
    signingIn: 'Signing in...',
    or: 'or',
    demoUser: 'Continue as Demo User',
    loginFooter: 'By signing in, you agree to our Terms of Service and Privacy Policy',
    cancel: 'Cancel',
    loginTitle: 'Sign In',
    loading: 'Loading...',
    // Validation errors
    enterEmail: 'Please enter your email or phone number',
    enterPassword: 'Please enter your password',
    loginFailed: 'Login failed. Please check your credentials.',
    // Home screen
    health: 'Health',
    welcome: 'Welcome',
    account: 'Account',
    logout: 'Logout',
    healthKitNotAvailable: 'HealthKit not available on this device',
    browseCategories: 'Browse Categories',
    // Detail screen
    back: 'Back',
    today: 'Today',
    weekAverage: '7-Day Average',
    lastDays: 'Last 7 Days',
    dailyBreakdown: 'Daily Breakdown',
    noData: 'No data',
    refreshData: 'Refresh Data',
    loadingData: 'Loading data...',
    failedToFetch: 'Failed to fetch data',
    // Account screen
    unreadMessages: 'Unread Messages',
    phoneNumbers: 'Phone Numbers',
    billingInfo: 'Billing Information',
    variableSymbol: 'Variable Symbol',
    active: 'Active',
    autoTopup: 'auto-topup',
    loadingAccount: 'Loading account data...',
    failedToLoadAccount: 'Failed to load account data',
    retry: 'Retry',
    // Logout
    logoutConfirm: 'Are you sure you want to logout?',
    // Days of week
    mon: 'Mon',
    tue: 'Tue',
    wed: 'Wed',
    thu: 'Thu',
    fri: 'Fri',
    sat: 'Sat',
    sun: 'Sun',
    // Week selector
    week: 'Week',
    prevWeek: 'Previous',
    nextWeek: 'Next',
    // Health categories
    sleep: 'Sleep',
    sleepDesc: 'Track your sleep patterns',
    steps: 'Steps',
    stepsDesc: 'Daily step count',
    heartRate: 'Heart Rate',
    heartRateDesc: 'Heart rate measurements',
    activeEnergy: 'Active Energy',
    activeEnergyDesc: 'Calories burned during activity',
    distance: 'Walking + Running',
    distanceDesc: 'Distance walked and run',
    restingHeartRate: 'Resting Heart Rate',
    restingHeartRateDesc: 'Heart rate while resting',
    bloodOxygen: 'Blood Oxygen',
    bloodOxygenDesc: 'Blood oxygen saturation',
    hrv: 'Heart Rate Variability',
    hrvDesc: 'Variability between heartbeats',
    respiratoryRate: 'Respiratory Rate',
    respiratoryRateDesc: 'Breaths per minute',
    flightsClimbed: 'Flights Climbed',
    flightsClimbedDesc: 'Floors climbed',
    exerciseTime: 'Exercise Time',
    exerciseTimeDesc: 'Time spent exercising',
    standTime: 'Stand Time',
    standTimeDesc: 'Time spent standing',
    // Units
    hours: 'hours',
    bpm: 'BPM',
    kcal: 'kcal',
    km: 'km',
    ms: 'ms',
    min: 'min',
    floors: 'floors',
    // Settings
    settings: 'Settings',
    language: 'Language',
    design: 'Design',
    selectLanguage: 'Select Language',
    selectDesign: 'Select Design',
    english: 'English',
    slovak: 'Slovenčina',
    chinese: '中文',
    russian: 'Русский',
    done: 'Done',
    // Day detail
    dayDetail: 'Day Detail',
    close: 'Close',
    tapChartHint: 'Tap chart bars to view day details',
    // Sleep breakdown
    deepSleep: 'Deep Sleep',
    coreSleep: 'Core Sleep',
    remSleep: 'REM Sleep',
    awake: 'Awake',
    // Burger menu
    menu: 'Menu',
    // Events
    events: 'Events',
    eventsTitle: 'Health Events',
    noEvents: 'No events recorded',
    highHeartRate: 'High Heart Rate',
    lowHeartRate: 'Low Heart Rate',
    irregularRhythm: 'Irregular Heart Rhythm',
    lowBloodOxygen: 'Low Blood Oxygen',
    walkingSteadiness: 'Walking Steadiness Alert',
    environmentalAudioExposure: 'Loud Environment Alert',
    headphoneAudioExposure: 'Loud Headphone Alert',
    eventDetected: 'Event Detected',
    viewEvents: 'View Events',
    ok: 'OK',
    eventTime: 'Time',
    eventValue: 'Value',
  },
  sk: {
    // Login screen
    appTitle: 'eHealth Demo',
    loginSubtitle: 'Prihláste sa pomocou 4ka účtu',
    emailLabel: 'Email alebo telefónne číslo',
    emailPlaceholder: 'Zadajte email alebo telefón',
    passwordLabel: 'Heslo',
    passwordPlaceholder: 'Zadajte heslo',
    signIn: 'Prihlásiť sa',
    signingIn: 'Prihlasovanie...',
    or: 'alebo',
    demoUser: 'Pokračovať ako demo používateľ',
    loginFooter: 'Prihlásením súhlasíte s podmienkami služby a zásadami ochrany osobných údajov',
    cancel: 'Zrušiť',
    loginTitle: 'Prihlásenie',
    loading: 'Načítavam...',
    // Validation errors
    enterEmail: 'Zadajte email alebo telefónne číslo',
    enterPassword: 'Zadajte heslo',
    loginFailed: 'Prihlásenie zlyhalo. Skontrolujte údaje.',
    // Home screen
    health: 'Zdravie',
    welcome: 'Vitajte',
    account: 'Účet',
    logout: 'Odhlásiť',
    healthKitNotAvailable: 'HealthKit nie je dostupný na tomto zariadení',
    browseCategories: 'Prehľadávať kategórie',
    // Detail screen
    back: 'Späť',
    today: 'Dnes',
    weekAverage: '7-dňový priemer',
    lastDays: 'Posledných 7 dní',
    dailyBreakdown: 'Denný prehľad',
    noData: 'Žiadne dáta',
    refreshData: 'Obnoviť dáta',
    loadingData: 'Načítavam dáta...',
    failedToFetch: 'Nepodarilo sa načítať dáta',
    // Account screen
    unreadMessages: 'Neprečítané správy',
    phoneNumbers: 'Telefónne čísla',
    billingInfo: 'Fakturačné údaje',
    variableSymbol: 'Variabilný symbol',
    active: 'Aktívne',
    autoTopup: 'auto-dobíjanie',
    loadingAccount: 'Načítavam údaje účtu...',
    failedToLoadAccount: 'Nepodarilo sa načítať údaje účtu',
    retry: 'Skúsiť znova',
    // Logout
    logoutConfirm: 'Naozaj sa chcete odhlásiť?',
    // Days of week
    mon: 'Po',
    tue: 'Ut',
    wed: 'St',
    thu: 'Št',
    fri: 'Pi',
    sat: 'So',
    sun: 'Ne',
    // Week selector
    week: 'Týždeň',
    prevWeek: 'Predchádzajúci',
    nextWeek: 'Ďalší',
    // Health categories
    sleep: 'Spánok',
    sleepDesc: 'Sledujte svoje spánkové vzorce',
    steps: 'Kroky',
    stepsDesc: 'Denný počet krokov',
    heartRate: 'Srdcový tep',
    heartRateDesc: 'Merania srdcového tepu',
    activeEnergy: 'Aktívna energia',
    activeEnergyDesc: 'Spálené kalórie počas aktivity',
    distance: 'Chôdza + Beh',
    distanceDesc: 'Prejdená vzdialenosť',
    restingHeartRate: 'Kľudový tep',
    restingHeartRateDesc: 'Tep v pokoji',
    bloodOxygen: 'Kyslík v krvi',
    bloodOxygenDesc: 'Saturácia kyslíkom v krvi',
    hrv: 'Variabilita srdcového tepu',
    hrvDesc: 'Variabilita medzi údermi srdca',
    respiratoryRate: 'Frekvencia dýchania',
    respiratoryRateDesc: 'Počet nádychov za minútu',
    flightsClimbed: 'Vystúpané poschodia',
    flightsClimbedDesc: 'Počet vystúpaných poschodí',
    exerciseTime: 'Čas cvičenia',
    exerciseTimeDesc: 'Čas strávený cvičením',
    standTime: 'Čas státia',
    standTimeDesc: 'Čas strávený státím',
    // Units
    hours: 'hodín',
    bpm: 'BPM',
    kcal: 'kcal',
    km: 'km',
    ms: 'ms',
    min: 'min',
    floors: 'poschodí',
    // Settings
    settings: 'Nastavenia',
    language: 'Jazyk',
    design: 'Dizajn',
    selectLanguage: 'Vybrať jazyk',
    selectDesign: 'Vybrať dizajn',
    english: 'English',
    slovak: 'Slovenčina',
    chinese: '中文',
    russian: 'Русский',
    done: 'Hotovo',
    // Day detail
    dayDetail: 'Detail dňa',
    close: 'Zavrieť',
    tapChartHint: 'Kliknutím na stĺpec zobrazíte detail dňa',
    // Sleep breakdown
    deepSleep: 'Hlboký spánok',
    coreSleep: 'Základný spánok',
    remSleep: 'REM spánok',
    awake: 'Bdenie',
    // Burger menu
    menu: 'Menu',
    // Events
    events: 'Udalosti',
    eventsTitle: 'Zdravotné udalosti',
    noEvents: 'Žiadne zaznamenané udalosti',
    highHeartRate: 'Vysoký srdcový tep',
    lowHeartRate: 'Nízky srdcový tep',
    irregularRhythm: 'Nepravidelný srdcový rytmus',
    lowBloodOxygen: 'Nízky kyslík v krvi',
    walkingSteadiness: 'Upozornenie na stabilitu chôdze',
    environmentalAudioExposure: 'Hlasné prostredie',
    headphoneAudioExposure: 'Hlasné slúchadlá',
    eventDetected: 'Zistená udalosť',
    viewEvents: 'Zobraziť udalosti',
    ok: 'OK',
    eventTime: 'Čas',
    eventValue: 'Hodnota',
  },
  zh: {
    // Login screen
    appTitle: 'eHealth 演示',
    loginSubtitle: '使用您的4ka账户登录',
    emailLabel: '电子邮件或电话号码',
    emailPlaceholder: '输入电子邮件或电话',
    passwordLabel: '密码',
    passwordPlaceholder: '输入密码',
    signIn: '登录',
    signingIn: '登录中...',
    or: '或',
    demoUser: '以演示用户继续',
    loginFooter: '登录即表示您同意我们的服务条款和隐私政策',
    cancel: '取消',
    loginTitle: '登录',
    loading: '加载中...',
    // Validation errors
    enterEmail: '请输入电子邮件或电话号码',
    enterPassword: '请输入密码',
    loginFailed: '登录失败。请检查您的凭据。',
    // Home screen
    health: '健康',
    welcome: '欢迎',
    account: '账户',
    logout: '退出',
    healthKitNotAvailable: '此设备不支持HealthKit',
    browseCategories: '浏览类别',
    // Detail screen
    back: '返回',
    today: '今天',
    weekAverage: '7天平均',
    lastDays: '最近7天',
    dailyBreakdown: '每日明细',
    noData: '无数据',
    refreshData: '刷新数据',
    loadingData: '加载数据中...',
    failedToFetch: '获取数据失败',
    // Account screen
    unreadMessages: '未读消息',
    phoneNumbers: '电话号码',
    billingInfo: '账单信息',
    variableSymbol: '可变符号',
    active: '活跃',
    autoTopup: '自动充值',
    loadingAccount: '加载账户数据...',
    failedToLoadAccount: '加载账户数据失败',
    retry: '重试',
    // Logout
    logoutConfirm: '您确定要退出吗？',
    // Days of week
    mon: '周一',
    tue: '周二',
    wed: '周三',
    thu: '周四',
    fri: '周五',
    sat: '周六',
    sun: '周日',
    // Week selector
    week: '周',
    prevWeek: '上一周',
    nextWeek: '下一周',
    // Health categories
    sleep: '睡眠',
    sleepDesc: '跟踪您的睡眠模式',
    steps: '步数',
    stepsDesc: '每日步数',
    heartRate: '心率',
    heartRateDesc: '心率测量',
    activeEnergy: '活动能量',
    activeEnergyDesc: '活动期间燃烧的卡路里',
    distance: '步行+跑步',
    distanceDesc: '步行和跑步的距离',
    restingHeartRate: '静息心率',
    restingHeartRateDesc: '休息时的心率',
    bloodOxygen: '血氧',
    bloodOxygenDesc: '血氧饱和度',
    hrv: '心率变异性',
    hrvDesc: '心跳之间的变异性',
    respiratoryRate: '呼吸频率',
    respiratoryRateDesc: '每分钟呼吸次数',
    flightsClimbed: '爬楼层数',
    flightsClimbedDesc: '爬过的楼层',
    exerciseTime: '锻炼时间',
    exerciseTimeDesc: '锻炼花费的时间',
    standTime: '站立时间',
    standTimeDesc: '站立花费的时间',
    // Units
    hours: '小时',
    bpm: 'BPM',
    kcal: '千卡',
    km: '公里',
    ms: '毫秒',
    min: '分钟',
    floors: '层',
    // Settings
    settings: '设置',
    language: '语言',
    design: '设计',
    selectLanguage: '选择语言',
    selectDesign: '选择设计',
    english: 'English',
    slovak: 'Slovenčina',
    chinese: '中文',
    russian: 'Русский',
    done: '完成',
    // Day detail
    dayDetail: '日详情',
    close: '关闭',
    tapChartHint: '点击图表柱查看日详情',
    // Sleep breakdown
    deepSleep: '深度睡眠',
    coreSleep: '核心睡眠',
    remSleep: 'REM睡眠',
    awake: '清醒',
    // Burger menu
    menu: '菜单',
    // Events
    events: '事件',
    eventsTitle: '健康事件',
    noEvents: '没有记录的事件',
    highHeartRate: '心率过高',
    lowHeartRate: '心率过低',
    irregularRhythm: '心律不齐',
    lowBloodOxygen: '血氧过低',
    walkingSteadiness: '步态稳定性警报',
    environmentalAudioExposure: '环境噪音警报',
    headphoneAudioExposure: '耳机音量警报',
    eventDetected: '检测到事件',
    viewEvents: '查看事件',
    ok: '确定',
    eventTime: '时间',
    eventValue: '值',
  },
  ru: {
    // Login screen
    appTitle: 'eHealth Демо',
    loginSubtitle: 'Войдите с помощью аккаунта 4ka',
    emailLabel: 'Email или номер телефона',
    emailPlaceholder: 'Введите email или телефон',
    passwordLabel: 'Пароль',
    passwordPlaceholder: 'Введите пароль',
    signIn: 'Войти',
    signingIn: 'Вход...',
    or: 'или',
    demoUser: 'Продолжить как демо-пользователь',
    loginFooter: 'Входя в систему, вы соглашаетесь с Условиями обслуживания и Политикой конфиденциальности',
    cancel: 'Отмена',
    loginTitle: 'Вход',
    loading: 'Загрузка...',
    // Validation errors
    enterEmail: 'Пожалуйста, введите email или номер телефона',
    enterPassword: 'Пожалуйста, введите пароль',
    loginFailed: 'Ошибка входа. Проверьте ваши данные.',
    // Home screen
    health: 'Здоровье',
    welcome: 'Добро пожаловать',
    account: 'Аккаунт',
    logout: 'Выйти',
    healthKitNotAvailable: 'HealthKit недоступен на этом устройстве',
    browseCategories: 'Обзор категорий',
    // Detail screen
    back: 'Назад',
    today: 'Сегодня',
    weekAverage: 'Среднее за 7 дней',
    lastDays: 'Последние 7 дней',
    dailyBreakdown: 'Ежедневная статистика',
    noData: 'Нет данных',
    refreshData: 'Обновить данные',
    loadingData: 'Загрузка данных...',
    failedToFetch: 'Не удалось загрузить данные',
    // Account screen
    unreadMessages: 'Непрочитанные сообщения',
    phoneNumbers: 'Номера телефонов',
    billingInfo: 'Платежная информация',
    variableSymbol: 'Переменный символ',
    active: 'Активный',
    autoTopup: 'автопополнение',
    loadingAccount: 'Загрузка данных аккаунта...',
    failedToLoadAccount: 'Не удалось загрузить данные аккаунта',
    retry: 'Повторить',
    // Logout
    logoutConfirm: 'Вы уверены, что хотите выйти?',
    // Days of week
    mon: 'Пн',
    tue: 'Вт',
    wed: 'Ср',
    thu: 'Чт',
    fri: 'Пт',
    sat: 'Сб',
    sun: 'Вс',
    // Week selector
    week: 'Неделя',
    prevWeek: 'Предыдущая',
    nextWeek: 'Следующая',
    // Health categories
    sleep: 'Сон',
    sleepDesc: 'Отслеживайте режим сна',
    steps: 'Шаги',
    stepsDesc: 'Ежедневный подсчет шагов',
    heartRate: 'Пульс',
    heartRateDesc: 'Измерения пульса',
    activeEnergy: 'Активная энергия',
    activeEnergyDesc: 'Калории, сожженные во время активности',
    distance: 'Ходьба + Бег',
    distanceDesc: 'Пройденное расстояние',
    restingHeartRate: 'Пульс в покое',
    restingHeartRateDesc: 'Пульс в состоянии покоя',
    bloodOxygen: 'Кислород в крови',
    bloodOxygenDesc: 'Насыщение крови кислородом',
    hrv: 'Вариабельность пульса',
    hrvDesc: 'Вариабельность между ударами сердца',
    respiratoryRate: 'Частота дыхания',
    respiratoryRateDesc: 'Количество вдохов в минуту',
    flightsClimbed: 'Подъемы по этажам',
    flightsClimbedDesc: 'Пройденные этажи',
    exerciseTime: 'Время тренировки',
    exerciseTimeDesc: 'Время, потраченное на упражнения',
    standTime: 'Время стояния',
    standTimeDesc: 'Время, проведенное стоя',
    // Units
    hours: 'часов',
    bpm: 'уд/мин',
    kcal: 'ккал',
    km: 'км',
    ms: 'мс',
    min: 'мин',
    floors: 'этажей',
    // Settings
    settings: 'Настройки',
    language: 'Язык',
    design: 'Дизайн',
    selectLanguage: 'Выбрать язык',
    selectDesign: 'Выбрать дизайн',
    english: 'English',
    slovak: 'Slovenčina',
    chinese: '中文',
    russian: 'Русский',
    done: 'Готово',
    // Day detail
    dayDetail: 'Детали дня',
    close: 'Закрыть',
    tapChartHint: 'Нажмите на столбец для просмотра деталей',
    // Sleep breakdown
    deepSleep: 'Глубокий сон',
    coreSleep: 'Базовый сон',
    remSleep: 'REM сон',
    awake: 'Бодрствование',
    // Burger menu
    menu: 'Меню',
    // Events
    events: 'События',
    eventsTitle: 'Медицинские события',
    noEvents: 'Нет записанных событий',
    highHeartRate: 'Высокий пульс',
    lowHeartRate: 'Низкий пульс',
    irregularRhythm: 'Нерегулярный ритм сердца',
    lowBloodOxygen: 'Низкий уровень кислорода',
    walkingSteadiness: 'Предупреждение о устойчивости походки',
    environmentalAudioExposure: 'Громкое окружение',
    headphoneAudioExposure: 'Громкие наушники',
    eventDetected: 'Обнаружено событие',
    viewEvents: 'Просмотреть события',
    ok: 'OK',
    eventTime: 'Время',
    eventValue: 'Значение',
  },
};

// User info from JWT
interface UserInfo {
  userId: string;
  firstName: string;
  lastName: string;
  login: string;
  accountType: string;
}

// Health Event types
type HealthEventType = 'highHeartRate' | 'lowHeartRate' | 'irregularRhythm' | 'lowBloodOxygen' | 'walkingSteadiness' | 'environmentalAudioExposure' | 'headphoneAudioExposure';

interface HealthEvent {
  id: string;
  type: HealthEventType;
  timestamp: Date;
  value?: number;
  unit?: string;
}

// Health Categories Configuration
interface HealthCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  unit: string;
  type: 'quantity' | 'category';
  identifier: string;
  description: string;
}

const HEALTH_CATEGORIES: HealthCategory[] = [
  {
    id: 'sleep',
    name: 'Sleep',
    icon: '😴',
    color: '#5E5CE6',
    unit: 'hours',
    type: 'category',
    identifier: 'HKCategoryTypeIdentifierSleepAnalysis',
    description: 'Track your sleep patterns'
  },
  {
    id: 'steps',
    name: 'Steps',
    icon: '👟',
    color: '#FF9500',
    unit: 'steps',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierStepCount',
    description: 'Daily step count'
  },
  {
    id: 'heartRate',
    name: 'Heart Rate',
    icon: '❤️',
    color: '#FF2D55',
    unit: 'BPM',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierHeartRate',
    description: 'Heart rate measurements'
  },
  {
    id: 'activeEnergy',
    name: 'Active Energy',
    icon: '🔥',
    color: '#FF3B30',
    unit: 'kcal',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierActiveEnergyBurned',
    description: 'Calories burned during activity'
  },
  {
    id: 'distance',
    name: 'Walking + Running',
    icon: '🏃',
    color: '#30D158',
    unit: 'km',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierDistanceWalkingRunning',
    description: 'Distance walked and run'
  },
  {
    id: 'restingHeartRate',
    name: 'Resting Heart Rate',
    icon: '💓',
    color: '#FF2D55',
    unit: 'BPM',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierRestingHeartRate',
    description: 'Heart rate while resting'
  },
  {
    id: 'oxygenSaturation',
    name: 'Blood Oxygen',
    icon: '🫁',
    color: '#0A84FF',
    unit: '%',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierOxygenSaturation',
    description: 'Blood oxygen saturation'
  },
  {
    id: 'hrv',
    name: 'Heart Rate Variability',
    icon: '📈',
    color: '#FF2D55',
    unit: 'ms',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
    description: 'Variability between heartbeats'
  },
  {
    id: 'respiratoryRate',
    name: 'Respiratory Rate',
    icon: '🌬️',
    color: '#5AC8FA',
    unit: 'br/min',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierRespiratoryRate',
    description: 'Breaths per minute'
  },
  {
    id: 'flights',
    name: 'Flights Climbed',
    icon: '🪜',
    color: '#FF9500',
    unit: 'floors',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierFlightsClimbed',
    description: 'Floors climbed'
  },
  {
    id: 'exerciseTime',
    name: 'Exercise Time',
    icon: '⏱️',
    color: '#30D158',
    unit: 'min',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierAppleExerciseTime',
    description: 'Time spent exercising'
  },
  {
    id: 'standTime',
    name: 'Stand Time',
    icon: '🧍',
    color: '#5AC8FA',
    unit: 'min',
    type: 'quantity',
    identifier: 'HKQuantityTypeIdentifierAppleStandTime',
    description: 'Time spent standing'
  },
];

// Theme colors
interface ThemeColors {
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

const THEME_COLORS: Record<Theme, ThemeColors> = {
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
    primary: '#07C4C1',  // 4ka Teal/Cyan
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
    primary: '#FF7900',  // Orange brand color
    secondary: '#000000', // Black accent
    error: '#D32F2F',
    success: '#4CAF50',
    statusBarStyle: 'dark',
  },
  o2: {
    background: '#F2F7FB',  // Light blue background
    cardBackground: '#FFFFFF',
    text: '#022C59',  // Dark blue-gray
    textSecondary: '#496889',  // Muted blue
    gridLine: '#BED9ED',
    separator: '#BED9ED',
    primary: '#0090D0',  // O2 Blue brand color
    secondary: '#00008C', // Dark blue accent
    error: '#D32F2F',
    success: '#4CAF50',
    statusBarStyle: 'dark',
  },
};

// Default colors (will be overridden by theme)
let COLORS = THEME_COLORS.classic;

// Unit mapping for HealthKit
const UNIT_MAP: Record<string, string> = {
  'HKQuantityTypeIdentifierStepCount': 'count',
  'HKQuantityTypeIdentifierHeartRate': 'count/min',
  'HKQuantityTypeIdentifierActiveEnergyBurned': 'kcal',
  'HKQuantityTypeIdentifierDistanceWalkingRunning': 'm',
  'HKQuantityTypeIdentifierRestingHeartRate': 'count/min',
  'HKQuantityTypeIdentifierOxygenSaturation': '%',
  'HKQuantityTypeIdentifierHeartRateVariabilitySDNN': 'ms',
  'HKQuantityTypeIdentifierRespiratoryRate': 'count/min',
  'HKQuantityTypeIdentifierFlightsClimbed': 'count',
  'HKQuantityTypeIdentifierAppleExerciseTime': 'min',
  'HKQuantityTypeIdentifierAppleStandTime': 'min',
};

interface DailyData {
  date: Date;
  dateLabel: string;
  value: number;
}

interface SleepData {
  date: Date;
  dateLabel: string;
  totalHours: number;
  deepHours: number;
  coreHours: number;
  remHours: number;
  awakeHours: number;
}

// Generate a simple user ID
const generateUserId = (): string => {
  return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

export default function App() {
  // Language state
  const [language, setLanguage] = useState<Language>('en');

  // Theme state
  const [theme, setTheme] = useState<Theme>('classic');

  // Settings modal state
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'language' | 'design'>('language');

  // Day detail modal state
  const [showDayDetailModal, setShowDayDetailModal] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);

  // Burger menu state
  const [showBurgerMenu, setShowBurgerMenu] = useState(false);

  // Events state
  const [healthEvents, setHealthEvents] = useState<HealthEvent[]>([]);
  const [showEventsScreen, setShowEventsScreen] = useState(false);
  const [showEventAlert, setShowEventAlert] = useState(false);
  const [currentEvent, setCurrentEvent] = useState<HealthEvent | null>(null);

  // Get current theme colors
  const getColors = () => THEME_COLORS[theme];

  // Check if current theme is a light theme (not classic dark)
  const isLightTheme = () => theme !== 'classic';

  // Translation function
  const t = (key: string): string => {
    return TRANSLATIONS[language][key] || key;
  };

  // Get translated day names (Monday to Sunday)
  const getDayNames = (): string[] => {
    return [t('mon'), t('tue'), t('wed'), t('thu'), t('fri'), t('sat'), t('sun')];
  };

  // Get day name for a date (0=Monday, 6=Sunday for our week display)
  const getDayNameForDate = (date: Date): string => {
    const dayNames = getDayNames();
    const jsDay = date.getDay(); // 0=Sunday, 1=Monday...
    // Convert: Sunday(0)->6, Monday(1)->0, Tuesday(2)->1, etc.
    const ourIndex = jsDay === 0 ? 6 : jsDay - 1;
    return dayNames[ourIndex];
  };

  // Week offset for navigation (0 = current week, -1 = last week, etc.)
  const [weekOffset, setWeekOffset] = useState(0);

  // Get week date range based on offset (Monday to Sunday)
  const getWeekDates = (offset: number) => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon...
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset + (offset * 7));
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    return { startDate: monday, endDate: sunday };
  };

  // Format week range for display
  const formatWeekRange = (offset: number): string => {
    const { startDate, endDate } = getWeekDates(offset);
    const formatDate = (d: Date) => `${d.getDate()}.${d.getMonth() + 1}.`;
    return `${formatDate(startDate)} - ${formatDate(endDate)}${endDate.getFullYear()}`;
  };

  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [showWebView, setShowWebView] = useState(false);
  const [webViewUrl, setWebViewUrl] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const webViewRef = useRef<WebView>(null);

  // Native login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // App state
  const [currentScreen, setCurrentScreen] = useState<'login' | 'home' | 'detail' | 'account'>('login');
  const [accountData, setAccountData] = useState<AccountData | null>(null);
  const [isLoadingAccount, setIsLoadingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<HealthCategory | null>(null);
  const [isAvailable, setIsAvailable] = useState(false);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [quantityData, setQuantityData] = useState<DailyData[]>([]);
  const [sleepData, setSleepData] = useState<SleepData[]>([]);
  const [avgValue, setAvgValue] = useState(0);
  const [todayValue, setTodayValue] = useState(0);

  useEffect(() => {
    checkAuthState();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      checkAvailability();
    }
  }, [isAuthenticated]);

  // Re-fetch data when week changes
  useEffect(() => {
    if (selectedCategory && currentScreen === 'detail') {
      fetchCategoryData(selectedCategory, weekOffset);
    }
  }, [weekOffset]);

  // Load health events when authenticated
  useEffect(() => {
    if (isAuthenticated && Platform.OS === 'ios') {
      loadHealthEvents();
    }
  }, [isAuthenticated]);

  // Load health events from HealthKit
  const loadHealthEvents = async () => {
    if (Platform.OS !== 'ios') return;

    try {
      // First, request authorization for all event types we want to read
      try {
        await HealthKit.requestAuthorization({
          toRead: [
            'HKCategoryTypeIdentifierHighHeartRateEvent' as any,
            'HKCategoryTypeIdentifierLowHeartRateEvent' as any,
            'HKCategoryTypeIdentifierIrregularHeartRhythmEvent' as any,
            'HKCategoryTypeIdentifierAppleWalkingSteadinessEvent' as any,
            'HKCategoryTypeIdentifierAudioExposureEvent' as any,
            'HKCategoryTypeIdentifierHeadphoneAudioExposureEvent' as any,
            'HKQuantityTypeIdentifierEnvironmentalAudioExposure' as any,
            'HKQuantityTypeIdentifierHeadphoneAudioExposure' as any,
          ],
        });
        console.log('HealthKit authorization for events granted');
      } catch (authError) {
        console.log('HealthKit authorization error:', authError);
      }

      const events: HealthEvent[] = [];
      const now = new Date();
      const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

      // Query High Heart Rate Events
      try {
        const highHREvents = await HealthKit.queryCategorySamples('HKCategoryTypeIdentifierHighHeartRateEvent', {
          limit: 0,
          ascending: false,
          filter: {
            date: {
              startDate: oneYearAgo,
              endDate: now,
            }
          }
        });
        highHREvents.forEach((sample: any) => {
          events.push({
            id: `high_hr_${sample.startDate}`,
            type: 'highHeartRate',
            timestamp: new Date(sample.startDate),
            value: undefined,
            unit: 'BPM',
          });
        });
      } catch (e) {
        console.log('High heart rate events not available');
      }

      // Query Low Heart Rate Events
      try {
        const lowHREvents = await HealthKit.queryCategorySamples('HKCategoryTypeIdentifierLowHeartRateEvent', {
          limit: 0,
          ascending: false,
          filter: {
            date: {
              startDate: oneYearAgo,
              endDate: now,
            }
          }
        });
        lowHREvents.forEach((sample: any) => {
          events.push({
            id: `low_hr_${sample.startDate}`,
            type: 'lowHeartRate',
            timestamp: new Date(sample.startDate),
            value: undefined,
            unit: 'BPM',
          });
        });
      } catch (e) {
        console.log('Low heart rate events not available');
      }

      // Query Irregular Rhythm Events
      try {
        const irregularEvents = await HealthKit.queryCategorySamples('HKCategoryTypeIdentifierIrregularHeartRhythmEvent', {
          limit: 0,
          ascending: false,
          filter: {
            date: {
              startDate: oneYearAgo,
              endDate: now,
            }
          }
        });
        irregularEvents.forEach((sample: any) => {
          events.push({
            id: `irregular_${sample.startDate}`,
            type: 'irregularRhythm',
            timestamp: new Date(sample.startDate),
          });
        });
      } catch (e) {
        console.log('Irregular rhythm events not available');
      }

      // Query Walking Steadiness Events
      try {
        const walkingEvents = await HealthKit.queryCategorySamples('HKCategoryTypeIdentifierAppleWalkingSteadinessEvent', {
          limit: 0,
          ascending: false,
          filter: {
            date: {
              startDate: oneYearAgo,
              endDate: now,
            }
          }
        });
        walkingEvents.forEach((sample: any) => {
          events.push({
            id: `walking_${sample.startDate}`,
            type: 'walkingSteadiness',
            timestamp: new Date(sample.startDate),
          });
        });
      } catch (e) {
        console.log('Walking steadiness events not available');
      }

      // Query Audio Exposure Events (Hlásenia) - try multiple identifiers
      const audioEventIdentifiers = [
        'HKCategoryTypeIdentifierAudioExposureEvent',
        'HKCategoryTypeIdentifierEnvironmentalAudioExposureEvent',
        'HKCategoryTypeIdentifierHeadphoneAudioExposureEvent',
      ];

      for (const identifier of audioEventIdentifiers) {
        try {
          const audioEvents = await HealthKit.queryCategorySamples(identifier as any, {
            limit: 0,
            ascending: false,
            filter: {
              date: {
                startDate: oneYearAgo,
                endDate: now,
              }
            }
          });
          console.log(`Found ${audioEvents.length} events for ${identifier}`);
          audioEvents.forEach((sample: any) => {
            const eventType = identifier.includes('Headphone') ? 'headphoneAudioExposure' : 'environmentalAudioExposure';
            events.push({
              id: `audio_${identifier}_${sample.startDate}`,
              type: eventType,
              timestamp: new Date(sample.startDate),
              unit: 'dB',
            });
          });
        } catch (e) {
          console.log(`${identifier} not available`);
        }
      }

      // Also try to get quantity samples for environmental sound levels
      try {
        const envSoundLevels = await HealthKit.queryQuantitySamples(
          'HKQuantityTypeIdentifierEnvironmentalSoundReduction' as any,
          {
            limit: 500,
            ascending: false,
            unit: 'dBASPL',
            filter: {
              date: {
                startDate: oneYearAgo,
                endDate: now,
              }
            }
          }
        );
        console.log(`Found ${envSoundLevels.length} environmental sound samples`);
        envSoundLevels.forEach((sample: any) => {
          if (sample.quantity >= 80) {
            events.push({
              id: `env_sound_${sample.startDate}`,
              type: 'environmentalAudioExposure',
              timestamp: new Date(sample.startDate),
              value: Math.round(sample.quantity),
              unit: 'dB',
            });
          }
        });
      } catch (e) {
        console.log('Environmental sound reduction not available');
      }

      // Try Environmental Audio Exposure quantity type
      try {
        const envAudioLevels = await HealthKit.queryQuantitySamples(
          'HKQuantityTypeIdentifierEnvironmentalAudioExposure' as any,
          {
            limit: 500,
            ascending: false,
            unit: 'dBASPL',
            filter: {
              date: {
                startDate: oneYearAgo,
                endDate: now,
              }
            }
          }
        );
        console.log(`Found ${envAudioLevels.length} environmental audio samples`);
        envAudioLevels.forEach((sample: any) => {
          if (sample.quantity >= 80) {
            events.push({
              id: `env_audio_${sample.startDate}`,
              type: 'environmentalAudioExposure',
              timestamp: new Date(sample.startDate),
              value: Math.round(sample.quantity),
              unit: 'dB',
            });
          }
        });
      } catch (e) {
        console.log('Environmental audio exposure not available');
      }

      // Try Headphone Audio Exposure quantity type
      try {
        const headphoneLevels = await HealthKit.queryQuantitySamples(
          'HKQuantityTypeIdentifierHeadphoneAudioExposure' as any,
          {
            limit: 500,
            ascending: false,
            unit: 'dBASPL',
            filter: {
              date: {
                startDate: oneYearAgo,
                endDate: now,
              }
            }
          }
        );
        console.log(`Found ${headphoneLevels.length} headphone audio samples`);
        headphoneLevels.forEach((sample: any) => {
          if (sample.quantity >= 80) {
            events.push({
              id: `headphone_${sample.startDate}`,
              type: 'headphoneAudioExposure',
              timestamp: new Date(sample.startDate),
              value: Math.round(sample.quantity),
              unit: 'dB',
            });
          }
        });
      } catch (e) {
        console.log('Headphone audio exposure not available');
      }

      // Sort events by timestamp (newest first)
      events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setHealthEvents(events);

      // Check for new events (events in the last 5 minutes that we haven't shown yet)
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
      const recentEvents = events.filter(e => e.timestamp > fiveMinutesAgo);
      if (recentEvents.length > 0) {
        // Show alert for the most recent event
        const latestEvent = recentEvents[0];
        setCurrentEvent(latestEvent);
        setShowEventAlert(true);
      }
    } catch (e) {
      console.log('Failed to load health events:', e);
    }
  };

  // Function to manually trigger event (for testing)
  const triggerTestEvent = (type: HealthEventType) => {
    const testEvent: HealthEvent = {
      id: `test_${Date.now()}`,
      type,
      timestamp: new Date(),
      value: type === 'highHeartRate' ? 145 : type === 'lowHeartRate' ? 42 : undefined,
      unit: type.includes('HeartRate') ? 'BPM' : undefined,
    };
    setHealthEvents(prev => [testEvent, ...prev]);
    setCurrentEvent(testEvent);
    setShowEventAlert(true);
  };

  // Check if user is already authenticated
  const checkAuthState = async () => {
    try {
      // Load saved language
      const savedLanguage = await SecureStore.getItemAsync(TOKEN_KEYS.language);
      if (savedLanguage && ['en', 'sk', 'zh', 'ru'].includes(savedLanguage)) {
        setLanguage(savedLanguage as Language);
      }

      // Load saved theme
      const savedTheme = await SecureStore.getItemAsync(TOKEN_KEYS.theme);
      if (savedTheme && ['classic', '4ka', 'orange', 'o2'].includes(savedTheme)) {
        setTheme(savedTheme as Theme);
      }

      const isLoggedIn = await SecureStore.getItemAsync(TOKEN_KEYS.isLoggedIn);
      const userInfoStr = await SecureStore.getItemAsync(TOKEN_KEYS.userInfo);

      if (isLoggedIn === 'true' && userInfoStr) {
        setUserInfo(JSON.parse(userInfoStr));
        setIsAuthenticated(true);
        setCurrentScreen('home');
      }
    } catch (e) {
      console.log('Auth check failed:', e);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  // Change language and save to storage
  const changeLanguage = async (newLang: Language) => {
    setLanguage(newLang);
    await SecureStore.setItemAsync(TOKEN_KEYS.language, newLang);
  };

  // Change theme and save to storage
  const changeTheme = async (newTheme: Theme) => {
    setTheme(newTheme);
    await SecureStore.setItemAsync(TOKEN_KEYS.theme, newTheme);
  };

  // Open settings modal
  const openSettings = () => {
    setSettingsTab('language');
    setShowSettingsModal(true);
  };

  // Store login state
  const storeLoginState = async (user: UserInfo) => {
    await SecureStore.setItemAsync(TOKEN_KEYS.isLoggedIn, 'true');
    await SecureStore.setItemAsync(TOKEN_KEYS.userInfo, JSON.stringify(user));
    await SecureStore.setItemAsync(TOKEN_KEYS.loginTimestamp, Date.now().toString());
    setUserInfo(user);
  };

  // Start login - now validates native form and uses hidden WebView
  const handleLogin = async () => {
    // Validate inputs
    if (!loginEmail.trim()) {
      setLoginError(t('enterEmail'));
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError(t('enterPassword'));
      return;
    }

    setIsLoggingIn(true);
    setLoginError('');
    setWebViewUrl(LOGIN_CONFIG.loginPageUrl);
    setShowWebView(true);
  };

  // Inject credentials into WebView login form
  const injectLoginCredentials = () => {
    if (!webViewRef.current || !loginEmail || !loginPassword) return;

    // JavaScript to fill the login form and submit
    const injectScript = `
      (function() {
        try {
          // Find email/username field
          var emailField = document.querySelector('input[name="userName"]') ||
                          document.querySelector('input[type="email"]') ||
                          document.querySelector('input[name="email"]') ||
                          document.querySelector('input[name="login"]');

          // Find password field
          var passwordField = document.querySelector('input[name="password"]') ||
                             document.querySelector('input[type="password"]');

          if (emailField && passwordField) {
            // Fill in the credentials
            emailField.value = ${JSON.stringify(loginEmail)};
            passwordField.value = ${JSON.stringify(loginPassword)};

            // Trigger input events for React/Vue forms
            emailField.dispatchEvent(new Event('input', { bubbles: true }));
            passwordField.dispatchEvent(new Event('input', { bubbles: true }));
            emailField.dispatchEvent(new Event('change', { bubbles: true }));
            passwordField.dispatchEvent(new Event('change', { bubbles: true }));

            // Find and click submit button after a short delay
            setTimeout(function() {
              var submitBtn = document.querySelector('button[type="submit"]') ||
                             document.querySelector('input[type="submit"]') ||
                             document.querySelector('form button') ||
                             document.querySelector('.btn-primary');

              if (submitBtn) {
                submitBtn.click();
              } else {
                // Try submitting the form directly
                var form = emailField.closest('form');
                if (form) {
                  form.submit();
                }
              }
            }, 300);

            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'credentials_injected' }));
          } else {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'error',
              message: 'Login form not found',
              hasEmail: !!emailField,
              hasPassword: !!passwordField
            }));
          }
        } catch (e) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: e.message }));
        }
      })();
      true;
    `;

    webViewRef.current.injectJavaScript(injectScript);
  };

  // Track if user went through login page
  const [wentThroughLogin, setWentThroughLogin] = useState(false);

  // Handle WebView navigation state change
  const handleWebViewNavigationChange = async (navState: any) => {
    const { url, title, loading } = navState;
    console.log('WebView URL:', url, 'Title:', title, 'Loading:', loading);

    // Detect if user is on the login/OAuth page and inject credentials
    if ((url.includes('prihlasenie') || url.includes('oauth') || url.includes('login')) && !loading) {
      setWentThroughLogin(true);
      console.log('User is on login page - injecting credentials');

      // Inject credentials after page loads
      setTimeout(() => {
        injectLoginCredentials();
      }, 500);
      return;
    }

    // Check if we've been redirected to a success page (dashboard/acr/ecare)
    const isSuccessUrl = LOGIN_CONFIG.successUrlPatterns.some(pattern => url.includes(pattern));

    if (isSuccessUrl && !loading && wentThroughLogin) {
      // User successfully logged in - they reached the dashboard after login
      console.log('Login successful - reached dashboard after login');

      // Create user info from the successful login
      const user: UserInfo = {
        userId: generateUserId(),
        firstName: '4ka',
        lastName: 'User',
        login: loginEmail || 'user@4ka.sk',
        accountType: '4KA',
      };

      await storeLoginState(user);
      setWentThroughLogin(false);
      setShowWebView(false);
      setIsLoggingIn(false);
      setLoginEmail('');
      setLoginPassword('');
      setIsAuthenticated(true);
      setCurrentScreen('home');
    }
  };

  // Handle messages from WebView
  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      console.log('WebView message:', message);

      if (message.type === 'error') {
        console.log('WebView error:', message.message);
        // Don't show error to user, just log it
      } else if (message.type === 'credentials_injected') {
        console.log('Credentials injected successfully');
      } else if (message.type === 'login_error') {
        setLoginError(message.message || 'Login failed. Please check your credentials.');
        setShowWebView(false);
        setIsLoggingIn(false);
      }
    } catch (e) {
      console.log('WebView message parse error:', e);
    }
  };

  // Close WebView
  const closeWebView = () => {
    setShowWebView(false);
    setIsLoggingIn(false);
    setWentThroughLogin(false);
  };

  // WebView ref for account API calls
  const accountWebViewRef = useRef<WebView>(null);
  const [showAccountWebView, setShowAccountWebView] = useState(false);

  // Open account settings - use WebView to fetch data with proper cookies
  const openAccountSettings = async () => {
    setCurrentScreen('account');
    setIsLoadingAccount(true);
    setAccountError('');
    setAccountData(null);
    setShowAccountWebView(true);
  };

  // Handle account WebView message with API data
  const handleAccountWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      console.log('Account API response:', message);

      if (message.type === 'account_data') {
        setAccountData(message.data);
        setIsLoadingAccount(false);
        setShowAccountWebView(false);
      } else if (message.type === 'error') {
        setAccountError(message.message || 'Failed to load account data');
        setIsLoadingAccount(false);
        setShowAccountWebView(false);
      }
    } catch (e) {
      console.log('Account message parse error:', e);
    }
  };

  // JavaScript to inject into WebView to fetch API
  const accountFetchScript = `
    (function() {
      fetch('${LOGIN_CONFIG.accountApiUrl}', {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Accept-Language': 'sk',
          'Cache-Control': 'no-cache',
        },
        credentials: 'include',
      })
      .then(response => {
        if (response.ok) {
          return response.json();
        } else {
          throw new Error('Failed to load account data (HTTP ' + response.status + ')');
        }
      })
      .then(data => {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'account_data',
          data: data
        }));
      })
      .catch(error => {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'error',
          message: error.message
        }));
      });
    })();
    true;
  `;

  // Go back from account screen
  const closeAccountScreen = () => {
    setCurrentScreen('home');
  };

  // Logout
  const handleLogout = async () => {
    Alert.alert(
      t('logout'),
      t('logoutConfirm'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('logout'),
          style: 'destructive',
          onPress: async () => {
            await SecureStore.deleteItemAsync(TOKEN_KEYS.isLoggedIn);
            await SecureStore.deleteItemAsync(TOKEN_KEYS.userInfo);
            await SecureStore.deleteItemAsync(TOKEN_KEYS.loginTimestamp);
            setIsAuthenticated(false);
            setUserInfo(null);
            setCurrentScreen('login');
          },
        },
      ]
    );
  };

  const checkAvailability = async () => {
    if (Platform.OS !== 'ios') {
      setError('HealthKit is only available on iOS');
      return;
    }
    const available = await HealthKit.isHealthDataAvailable();
    setIsAvailable(available);
  };

  const openCategory = async (category: HealthCategory) => {
    setSelectedCategory(category);
    setCurrentScreen('detail');
    setError('');
    setQuantityData([]);
    setSleepData([]);
    setWeekOffset(0); // Reset to current week
    await fetchCategoryData(category, 0);
  };

  const goBack = () => {
    setCurrentScreen('home');
    setSelectedCategory(null);
    setError('');
  };

  const fetchCategoryData = async (category: HealthCategory, offset: number = weekOffset) => {
    try {
      setIsLoading(true);
      setError('');

      await HealthKit.requestAuthorization({
        toRead: [category.identifier as any],
      });

      // Use week dates based on offset (Monday to Sunday)
      const { startDate, endDate } = getWeekDates(offset);

      if (category.id === 'sleep') {
        await fetchSleepData(startDate, endDate, offset);
      } else {
        await fetchQuantityData(category, startDate, endDate, offset);
      }

      setIsLoading(false);
    } catch (err) {
      setError(t('failedToFetch') + ': ' + err);
      setIsLoading(false);
    }
  };

  const fetchSleepData = async (startDate: Date, endDate: Date, offset: number) => {
    const samples = await HealthKit.queryCategorySamples(
      'HKCategoryTypeIdentifierSleepAnalysis',
      {
        limit: 0,
        ascending: true,
        filter: {
          date: {
            startDate: startDate,
            endDate: endDate,
          }
        }
      }
    );

    // Generate days for the selected week (Monday to Sunday)
    const dailyMap = new Map<string, any[]>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      dailyMap.set(d.toISOString().split('T')[0], []);
    }

    samples.forEach(sample => {
      const end = new Date(sample.endDate);
      const dayKey = end.toISOString().split('T')[0];
      if (dailyMap.has(dayKey)) {
        const start = new Date(sample.startDate);
        const duration = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
        dailyMap.get(dayKey)!.push({ value: sample.value, duration });
      }
    });

    const dailyArray: SleepData[] = [];
    let totalSleep = 0;
    let daysWithData = 0;
    const dayNames = getDayNames();

    dailyMap.forEach((segments, dateStr) => {
      const date = new Date(dateStr);
      let deepHours = 0, coreHours = 0, remHours = 0, awakeHours = 0, asleepHours = 0;

      segments.forEach((seg: any) => {
        switch (seg.value) {
          case 0: break;
          case 1: asleepHours += seg.duration; break;
          case 2: awakeHours += seg.duration; break;
          case 3: coreHours += seg.duration; break;
          case 4: deepHours += seg.duration; break;
          case 5: remHours += seg.duration; break;
        }
      });

      const totalHours = asleepHours + coreHours + deepHours + remHours;
      if (totalHours > 0) {
        totalSleep += totalHours;
        daysWithData++;
      }

      dailyArray.push({
        date,
        dateLabel: getDayNameForDate(date),
        totalHours,
        deepHours,
        coreHours,
        remHours,
        awakeHours,
      });
    });

    setSleepData(dailyArray);
    setAvgValue(daysWithData > 0 ? totalSleep / daysWithData : 0);
    const today = dailyArray[dailyArray.length - 1];
    setTodayValue(today?.totalHours || 0);
  };

  const fetchQuantityData = async (category: HealthCategory, startDate: Date, endDate: Date, offset: number) => {
    const unit = UNIT_MAP[category.identifier] || 'count';

    const samples = await HealthKit.queryQuantitySamples(
      category.identifier as any,
      {
        limit: 0,
        ascending: true,
        unit,
        filter: {
          date: {
            startDate: startDate,
            endDate: endDate,
          }
        }
      }
    );

    // Generate days for the selected week (Monday to Sunday)
    const dailyMap = new Map<string, number>();
    const dayNames = getDayNames();

    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      dailyMap.set(d.toISOString().split('T')[0], 0);
    }

    samples.forEach(sample => {
      const date = new Date(sample.startDate);
      const dayKey = date.toISOString().split('T')[0];
      if (dailyMap.has(dayKey)) {
        if (category.id === 'heartRate' || category.id === 'restingHeartRate' ||
            category.id === 'oxygenSaturation' || category.id === 'hrv' ||
            category.id === 'respiratoryRate') {
          const current = dailyMap.get(dayKey)!;
          dailyMap.set(dayKey, current === 0 ? sample.quantity : (current + sample.quantity) / 2);
        } else {
          dailyMap.set(dayKey, dailyMap.get(dayKey)! + sample.quantity);
        }
      }
    });

    const dailyArray: DailyData[] = [];
    let total = 0;
    let daysWithData = 0;

    dailyMap.forEach((value, dateStr) => {
      const date = new Date(dateStr);
      let displayValue = value;

      if (category.id === 'distance') {
        displayValue = value / 1000;
      }
      if (category.id === 'oxygenSaturation') {
        displayValue = value * 100;
      }

      if (value > 0) {
        total += displayValue;
        daysWithData++;
      }

      dailyArray.push({
        date,
        dateLabel: getDayNameForDate(date),
        value: displayValue,
      });
    });

    setQuantityData(dailyArray);
    setAvgValue(daysWithData > 0 ? total / daysWithData : 0);
    const lastDay = dailyArray[dailyArray.length - 1];
    setTodayValue(lastDay?.value || 0);
  };

  const formatValue = (value: number, unit: string): string => {
    if (unit === 'hours') {
      const h = Math.floor(value);
      const m = Math.round((value - h) * 60);
      if (h === 0) return `${m}min`;
      if (m === 0) return `${h}h`;
      return `${h}h ${m}m`;
    }
    if (unit === 'km') {
      return value.toFixed(2) + ' km';
    }
    if (unit === '%') {
      return value.toFixed(0) + '%';
    }
    if (unit === 'ms') {
      return value.toFixed(0) + ' ms';
    }
    return Math.round(value).toLocaleString() + (unit !== 'steps' && unit !== 'floors' ? ' ' + unit : '');
  };

  // Render Login Screen
  const renderLoginScreen = () => (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.loginScrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.loginHeaderRow}>
            <View style={styles.loginHeaderSpacer} />
            <TouchableOpacity style={[styles.settingsButton, { backgroundColor: getColors().cardBackground, borderColor: getColors().separator }]} onPress={openSettings}>
              <Text style={styles.settingsButtonText}>⚙️</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.loginHeader}>
            <Text style={styles.loginLogo}>🏥</Text>
            <Text style={styles.loginTitle}>{t('appTitle')}</Text>
            <Text style={styles.loginSubtitle}>{t('loginSubtitle')}</Text>
          </View>

          <View style={styles.loginForm}>
            {loginError !== '' && (
              <View style={styles.loginErrorContainer}>
                <Text style={styles.loginErrorText}>{loginError}</Text>
              </View>
            )}

            {/* Email/Phone Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>{t('emailLabel')}</Text>
              <TextInput
                style={styles.textInput}
                placeholder={t('emailPlaceholder')}
                placeholderTextColor={COLORS.textSecondary}
                value={loginEmail}
                onChangeText={setLoginEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoggingIn}
              />
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>{t('passwordLabel')}</Text>
              <TextInput
                style={styles.textInput}
                placeholder={t('passwordPlaceholder')}
                placeholderTextColor={COLORS.textSecondary}
                value={loginPassword}
                onChangeText={setLoginPassword}
                secureTextEntry={true}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoggingIn}
              />
            </View>

            <TouchableOpacity
              style={[styles.loginButton, isLoggingIn && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={isLoggingIn}
            >
              {isLoggingIn ? (
                <View style={styles.loginButtonLoading}>
                  <ActivityIndicator color={COLORS.text} />
                  <Text style={styles.loginButtonText}>  {t('signingIn')}</Text>
                </View>
              ) : (
                <Text style={styles.loginButtonText}>{t('signIn')}</Text>
              )}
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{t('or')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => {
                setIsAuthenticated(true);
                setCurrentScreen('home');
                setUserInfo({
                  userId: 'demo',
                  firstName: 'Demo',
                  lastName: 'User',
                  login: 'demo@example.com',
                  accountType: 'DEMO',
                });
              }}
            >
              <Text style={styles.secondaryButtonText}>{t('demoUser')}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.loginFooter}>
            {t('loginFooter')}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* WebView Modal for Login Authentication */}
      <Modal
        visible={showWebView}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeWebView}
      >
        <SafeAreaView style={styles.webViewContainer}>
          <View style={styles.webViewHeader}>
            <TouchableOpacity onPress={closeWebView} style={styles.webViewCloseButton}>
              <Text style={styles.webViewCloseText}>{t('cancel')}</Text>
            </TouchableOpacity>
            <Text style={styles.webViewTitle}>{t('loginTitle')}</Text>
            <View style={styles.webViewSpacer} />
          </View>
          <View style={styles.webViewBorder}>
            <WebView
              ref={webViewRef}
              source={{ uri: webViewUrl }}
              style={styles.webView}
              onNavigationStateChange={handleWebViewNavigationChange}
              onMessage={handleWebViewMessage}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              sharedCookiesEnabled={true}
              thirdPartyCookiesEnabled={true}
              startInLoadingState={true}
              renderLoading={() => (
                <View style={styles.webViewLoading}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.loadingText}>{t('loading')}</Text>
                </View>
              )}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );

  // Get translated category name
  const getCategoryName = (category: HealthCategory): string => {
    const nameKeys: Record<string, string> = {
      sleep: 'sleep',
      steps: 'steps',
      heartRate: 'heartRate',
      activeEnergy: 'activeEnergy',
      distance: 'distance',
      restingHeartRate: 'restingHeartRate',
      oxygenSaturation: 'bloodOxygen',
      hrv: 'hrv',
      respiratoryRate: 'respiratoryRate',
      flights: 'flightsClimbed',
      exerciseTime: 'exerciseTime',
      standTime: 'standTime',
    };
    return t(nameKeys[category.id] || category.name);
  };

  // Get translated category description
  const getCategoryDescription = (category: HealthCategory): string => {
    const descKeys: Record<string, string> = {
      sleep: 'sleepDesc',
      steps: 'stepsDesc',
      heartRate: 'heartRateDesc',
      activeEnergy: 'activeEnergyDesc',
      distance: 'distanceDesc',
      restingHeartRate: 'restingHeartRateDesc',
      oxygenSaturation: 'bloodOxygenDesc',
      hrv: 'hrvDesc',
      respiratoryRate: 'respiratoryRateDesc',
      flights: 'flightsClimbedDesc',
      exerciseTime: 'exerciseTimeDesc',
      standTime: 'standTimeDesc',
    };
    return t(descKeys[category.id] || category.description);
  };

  // Render Day Detail Modal
  const renderDayDetailModal = () => {
    if (selectedDayIndex === null || !selectedCategory) return null;

    const colors = getColors();
    const accentColor = isLightTheme() ? colors.primary : selectedCategory.color;

    const data = selectedCategory.id === 'sleep' ? sleepData : quantityData;
    if (data.length === 0 || selectedDayIndex >= data.length) return null;

    const dayData = data[selectedDayIndex];
    const isSleep = selectedCategory.id === 'sleep';
    const sleepDay = isSleep ? (dayData as SleepData) : null;
    const quantityDay = !isSleep ? (dayData as DailyData) : null;

    const getDateLocale = () => {
      switch (language) {
        case 'sk': return 'sk-SK';
        case 'zh': return 'zh-CN';
        case 'ru': return 'ru-RU';
        default: return 'en-US';
      }
    };

    const formattedDate = dayData.date.toLocaleDateString(getDateLocale(), {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return (
      <Modal
        visible={showDayDetailModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowDayDetailModal(false)}
      >
        <SafeAreaView style={[styles.settingsContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.settingsHeader, { borderBottomColor: colors.separator }]}>
            <Text style={[styles.settingsTitle, { color: colors.text }]}>{t('dayDetail')}</Text>
            <TouchableOpacity onPress={() => setShowDayDetailModal(false)} style={styles.settingsDoneButton}>
              <Text style={[styles.settingsDoneText, { color: colors.primary }]}>{t('close')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.settingsContent}>
            {/* Date Header */}
            <View style={[styles.dayDetailHeader, { backgroundColor: colors.cardBackground }, isLightTheme() && styles.card4ka]}>
              <Text style={styles.dayDetailIcon}>{selectedCategory.icon}</Text>
              <Text style={[styles.dayDetailCategory, { color: colors.text }]}>{getCategoryName(selectedCategory)}</Text>
              <Text style={[styles.dayDetailDate, { color: colors.textSecondary }]}>{formattedDate}</Text>
            </View>

            {/* Main Value Card */}
            <View style={[
              styles.summaryCard,
              { backgroundColor: colors.cardBackground, borderLeftColor: accentColor },
              isLightTheme() && styles.card4ka
            ]}>
              <Text style={[styles.dayDetailValueLabel, { color: colors.textSecondary }]}>
                {isSleep ? t('sleep') : getCategoryName(selectedCategory)}
              </Text>
              <Text style={[styles.dayDetailValue, { color: accentColor }]}>
                {isSleep
                  ? formatValue(sleepDay!.totalHours, 'hours')
                  : formatValue(quantityDay!.value, selectedCategory.unit)
                }
              </Text>
            </View>

            {/* Sleep breakdown */}
            {isSleep && sleepDay && sleepDay.totalHours > 0 && (
              <View style={[
                styles.breakdownCard,
                { backgroundColor: colors.cardBackground },
                isLightTheme() && styles.card4ka
              ]}>
                <Text style={[styles.breakdownTitle, { color: colors.text }]}>{t('dailyBreakdown')}</Text>

                {sleepDay.deepHours > 0 && (
                  <View style={[styles.dayRow, { borderBottomColor: colors.separator }]}>
                    <Text style={[styles.dayDate, { color: colors.text }]}>🌙 {t('deepSleep')}</Text>
                    <Text style={[styles.dayValue, { color: '#5E5CE6' }]}>{formatValue(sleepDay.deepHours, 'hours')}</Text>
                  </View>
                )}
                {sleepDay.coreHours > 0 && (
                  <View style={[styles.dayRow, { borderBottomColor: colors.separator }]}>
                    <Text style={[styles.dayDate, { color: colors.text }]}>😴 {t('coreSleep')}</Text>
                    <Text style={[styles.dayValue, { color: '#34C759' }]}>{formatValue(sleepDay.coreHours, 'hours')}</Text>
                  </View>
                )}
                {sleepDay.remHours > 0 && (
                  <View style={[styles.dayRow, { borderBottomColor: colors.separator }]}>
                    <Text style={[styles.dayDate, { color: colors.text }]}>💭 {t('remSleep')}</Text>
                    <Text style={[styles.dayValue, { color: '#AF52DE' }]}>{formatValue(sleepDay.remHours, 'hours')}</Text>
                  </View>
                )}
                {sleepDay.awakeHours > 0 && (
                  <View style={[styles.dayRow, { borderBottomColor: colors.separator }]}>
                    <Text style={[styles.dayDate, { color: colors.text }]}>👀 {t('awake')}</Text>
                    <Text style={[styles.dayValue, { color: colors.textSecondary }]}>{formatValue(sleepDay.awakeHours, 'hours')}</Text>
                  </View>
                )}
              </View>
            )}

            {/* No data message */}
            {((isSleep && sleepDay && sleepDay.totalHours === 0) || (!isSleep && quantityDay && quantityDay.value === 0)) && (
              <View style={[styles.dayDetailNoData, { backgroundColor: colors.cardBackground }, isLightTheme() && styles.card4ka]}>
                <Text style={[styles.dayDetailNoDataText, { color: colors.textSecondary }]}>{t('noData')}</Text>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  // Render Settings Modal
  const renderSettingsModal = () => (
    <Modal
      visible={showSettingsModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowSettingsModal(false)}
    >
      <SafeAreaView style={[styles.settingsContainer, { backgroundColor: getColors().background }]}>
        <View style={[styles.settingsHeader, { borderBottomColor: getColors().separator }]}>
          <Text style={[styles.settingsTitle, { color: getColors().text }]}>{t('settings')}</Text>
          <TouchableOpacity onPress={() => setShowSettingsModal(false)} style={styles.settingsDoneButton}>
            <Text style={[styles.settingsDoneText, { color: getColors().primary }]}>{t('done')}</Text>
          </TouchableOpacity>
        </View>

        {/* Tab Selector */}
        <View style={[styles.settingsTabs, { backgroundColor: getColors().cardBackground }]}>
          <TouchableOpacity
            style={[styles.settingsTab, settingsTab === 'language' && { backgroundColor: getColors().primary }]}
            onPress={() => setSettingsTab('language')}
          >
            <Text style={[styles.settingsTabText, { color: settingsTab === 'language' ? '#FFFFFF' : getColors().text }]}>
              {t('language')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.settingsTab, settingsTab === 'design' && { backgroundColor: getColors().primary }]}
            onPress={() => setSettingsTab('design')}
          >
            <Text style={[styles.settingsTabText, { color: settingsTab === 'design' ? '#FFFFFF' : getColors().text }]}>
              {t('design')}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.settingsContent}>
          {settingsTab === 'language' ? (
            <View style={[styles.settingsSection, { backgroundColor: getColors().cardBackground }]}>
              <Text style={[styles.settingsSectionTitle, { color: getColors().textSecondary }]}>{t('selectLanguage')}</Text>
              {(['en', 'sk', 'zh', 'ru'] as Language[]).map((lang) => (
                <TouchableOpacity
                  key={lang}
                  style={[styles.settingsOption, { borderBottomColor: getColors().separator }]}
                  onPress={() => changeLanguage(lang)}
                >
                  <Text style={[styles.settingsOptionText, { color: getColors().text }]}>
                    {t(lang === 'en' ? 'english' : lang === 'sk' ? 'slovak' : lang === 'zh' ? 'chinese' : 'russian')}
                  </Text>
                  {language === lang && (
                    <Text style={[styles.settingsCheckmark, { color: getColors().primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={[styles.settingsSection, { backgroundColor: getColors().cardBackground }]}>
              <Text style={[styles.settingsSectionTitle, { color: getColors().textSecondary }]}>{t('selectDesign')}</Text>
              {(['classic', '4ka', 'orange', 'o2'] as Theme[]).map((th) => (
                <TouchableOpacity
                  key={th}
                  style={[styles.settingsOption, { borderBottomColor: getColors().separator }]}
                  onPress={() => changeTheme(th)}
                >
                  <View style={styles.settingsOptionRow}>
                    <View style={[styles.themePreview, { backgroundColor: THEME_COLORS[th].background, borderColor: THEME_COLORS[th].separator }]}>
                      <View style={[styles.themePreviewCard, { backgroundColor: THEME_COLORS[th].cardBackground }]}>
                        <View style={[styles.themePreviewAccent, { backgroundColor: THEME_COLORS[th].primary }]} />
                      </View>
                    </View>
                    <Text style={[styles.settingsOptionText, { color: getColors().text }]}>
                      {THEME_NAMES[th][language]}
                    </Text>
                  </View>
                  {theme === th && (
                    <Text style={[styles.settingsCheckmark, { color: getColors().primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  // Get event icon and color based on type
  const getEventIcon = (type: HealthEventType): string => {
    switch (type) {
      case 'highHeartRate': return '💓';
      case 'lowHeartRate': return '💔';
      case 'irregularRhythm': return '💗';
      case 'lowBloodOxygen': return '🫁';
      case 'walkingSteadiness': return '🚶';
      case 'environmentalAudioExposure': return '🔊';
      case 'headphoneAudioExposure': return '🎧';
      default: return '⚠️';
    }
  };

  const getEventColor = (type: HealthEventType): string => {
    switch (type) {
      case 'highHeartRate': return '#FF3B30';
      case 'lowHeartRate': return '#FF9500';
      case 'irregularRhythm': return '#FF2D55';
      case 'lowBloodOxygen': return '#5856D6';
      case 'walkingSteadiness': return '#FF9500';
      case 'environmentalAudioExposure': return '#30B0C7';
      case 'headphoneAudioExposure': return '#30B0C7';
      default: return '#FF3B30';
    }
  };

  // Format date for event display
  const formatEventDate = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return language === 'sk' ? 'Práve teraz' : language === 'zh' ? '刚刚' : language === 'ru' ? 'Только что' : 'Just now';
    if (diffMins < 60) return `${diffMins} ${language === 'sk' ? 'min' : language === 'zh' ? '分钟前' : language === 'ru' ? 'мин назад' : 'min ago'}`;
    if (diffHours < 24) return `${diffHours} ${language === 'sk' ? 'hod' : language === 'zh' ? '小时前' : language === 'ru' ? 'ч назад' : 'h ago'}`;
    if (diffDays < 7) return `${diffDays} ${language === 'sk' ? 'dní' : language === 'zh' ? '天前' : language === 'ru' ? 'дн назад' : 'd ago'}`;

    return date.toLocaleDateString(language === 'sk' ? 'sk-SK' : language === 'zh' ? 'zh-CN' : language === 'ru' ? 'ru-RU' : 'en-US', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Render Events Screen Modal
  const renderEventsScreen = () => {
    const colors = getColors();
    return (
      <Modal
        visible={showEventsScreen}
        animationType="slide"
        onRequestClose={() => setShowEventsScreen(false)}
      >
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={[styles.header, { borderBottomColor: colors.separator }]}>
            <TouchableOpacity onPress={() => setShowEventsScreen(false)} style={styles.backButton}>
              <Text style={[styles.backButtonText, { color: colors.primary }]}>← {t('back')}</Text>
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{t('eventsTitle')}</Text>
            <View style={styles.headerRight} />
          </View>

          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
            {healthEvents.length === 0 ? (
              <View style={styles.emptyEventsContainer}>
                <Text style={styles.emptyEventsIcon}>🔔</Text>
                <Text style={[styles.emptyEventsText, { color: colors.textSecondary }]}>{t('noEvents')}</Text>
              </View>
            ) : (
              healthEvents.map((event) => (
                <View
                  key={event.id}
                  style={[styles.eventCard, { backgroundColor: colors.cardBackground, borderLeftColor: getEventColor(event.type) }]}
                >
                  <View style={styles.eventIconContainer}>
                    <Text style={styles.eventIcon}>{getEventIcon(event.type)}</Text>
                  </View>
                  <View style={styles.eventContent}>
                    <Text style={[styles.eventTitle, { color: colors.text }]}>{t(event.type)}</Text>
                    <Text style={[styles.eventTime, { color: colors.textSecondary }]}>
                      {formatEventDate(event.timestamp)}
                    </Text>
                    {event.value !== undefined && (
                      <Text style={[styles.eventValue, { color: getEventColor(event.type) }]}>
                        {event.value} {event.unit}
                      </Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  // Render Event Alert Modal
  const renderEventAlert = () => {
    if (!currentEvent) return null;
    const colors = getColors();
    return (
      <Modal
        visible={showEventAlert}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowEventAlert(false)}
      >
        <View style={styles.eventAlertOverlay}>
          <View style={[styles.eventAlertContainer, { backgroundColor: colors.cardBackground }]}>
            <Text style={styles.eventAlertIcon}>{getEventIcon(currentEvent.type)}</Text>
            <Text style={[styles.eventAlertTitle, { color: colors.text }]}>{t('eventDetected')}</Text>
            <Text style={[styles.eventAlertMessage, { color: colors.textSecondary }]}>{t(currentEvent.type)}</Text>
            {currentEvent.value !== undefined && (
              <Text style={[styles.eventAlertValue, { color: getEventColor(currentEvent.type) }]}>
                {currentEvent.value} {currentEvent.unit}
              </Text>
            )}
            <View style={styles.eventAlertButtons}>
              <TouchableOpacity
                style={[styles.eventAlertButton, { backgroundColor: colors.separator }]}
                onPress={() => setShowEventAlert(false)}
              >
                <Text style={[styles.eventAlertButtonText, { color: colors.text }]}>{t('ok')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.eventAlertButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setShowEventAlert(false);
                  setShowEventsScreen(true);
                }}
              >
                <Text style={[styles.eventAlertButtonText, { color: '#FFFFFF' }]}>{t('viewEvents')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // Render Burger Menu Modal
  const renderBurgerMenu = () => {
    const colors = getColors();
    return (
      <Modal
        visible={showBurgerMenu}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowBurgerMenu(false)}
      >
        <TouchableOpacity
          style={styles.burgerMenuOverlay}
          activeOpacity={1}
          onPress={() => setShowBurgerMenu(false)}
        >
          <View style={[styles.burgerMenuContainer, { backgroundColor: colors.cardBackground }]}>
            <TouchableOpacity
              style={[styles.burgerMenuItem, { borderBottomColor: colors.separator }]}
              onPress={() => {
                setShowBurgerMenu(false);
                openAccountSettings();
              }}
            >
              <Text style={[styles.burgerMenuItemText, { color: colors.text }]}>👤 {t('account')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.burgerMenuItem, { borderBottomColor: colors.separator }]}
              onPress={() => {
                setShowBurgerMenu(false);
                setShowEventsScreen(true);
              }}
            >
              <Text style={[styles.burgerMenuItemText, { color: colors.text }]}>🔔 {t('events')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.burgerMenuItem}
              onPress={() => {
                setShowBurgerMenu(false);
                handleLogout();
              }}
            >
              <Text style={[styles.burgerMenuItemText, { color: colors.error }]}>🚪 {t('logout')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    );
  };

  // Render Home Screen
  const renderHomeScreen = () => {
    const colors = getColors();
    return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={colors.statusBarStyle} />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.userHeader}>
          <View>
            <Text style={[styles.mainTitle, { color: colors.text }]}>{t('health')}</Text>
            {userInfo && (
              <Text style={[styles.welcomeText, { color: colors.textSecondary }]}>
                {t('welcome')}, {userInfo.firstName || userInfo.login}
              </Text>
            )}
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity style={[styles.settingsButton, { backgroundColor: colors.cardBackground, borderColor: colors.separator }]} onPress={openSettings}>
              <Text style={styles.settingsButtonText}>⚙️</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.burgerButton, { backgroundColor: colors.cardBackground, borderColor: colors.separator }]} onPress={() => setShowBurgerMenu(true)}>
              <Text style={styles.burgerButtonText}>☰</Text>
            </TouchableOpacity>
          </View>
        </View>

        {!isAvailable && (
          <View style={styles.errorContainer}>
            <Text style={styles.error}>{t('healthKitNotAvailable')}</Text>
          </View>
        )}

        <Text style={[styles.sectionHeader, { color: colors.text }]}>{t('browseCategories')}</Text>

        <View style={styles.categoriesGrid}>
          {HEALTH_CATEGORIES.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryCard,
                { backgroundColor: colors.cardBackground },
                isLightTheme() && styles.categoryCard4ka
              ]}
              onPress={() => openCategory(category)}
              activeOpacity={0.7}
            >
              <View style={[
                styles.categoryIcon,
                { backgroundColor: isLightTheme() ? colors.primary + '20' : category.color + '20' },
                isLightTheme() && styles.categoryIcon4ka
              ]}>
                <Text style={styles.categoryEmoji}>{category.icon}</Text>
              </View>
              <Text style={[styles.categoryName, { color: colors.text }]}>{getCategoryName(category)}</Text>
              <Text style={[styles.categoryDescription, { color: colors.textSecondary }]}>{getCategoryDescription(category)}</Text>
              {isLightTheme() && (
                <View style={[styles.categoryAccent, { backgroundColor: colors.primary }]} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

    </SafeAreaView>
  );
  };

  // Render Detail Screen
  const renderDetailScreen = () => {
    if (!selectedCategory) return null;

    const maxValue = selectedCategory.id === 'sleep'
      ? Math.max(10, ...sleepData.map(d => d.totalHours))
      : Math.max(1, ...quantityData.map(d => d.value));
    const chartMaxValue = Math.ceil(maxValue * 1.2);

    // Handle bar tap to show day detail
    const handleBarTap = (index: number) => {
      setSelectedDayIndex(index);
      setShowDayDetailModal(true);
    };

    const renderChart = () => {
      const chartInnerHeight = CHART_HEIGHT - CHART_PADDING_BOTTOM;
      const barCount = 7;
      const barWidth = (CHART_WIDTH - CHART_PADDING_LEFT - 20) / barCount * 0.6;
      const barSpacing = (CHART_WIDTH - CHART_PADDING_LEFT - 20) / barCount;

      const data = selectedCategory.id === 'sleep' ? sleepData : quantityData;
      const valueScale = chartInnerHeight / chartMaxValue;
      const colors = getColors();
      const barColor = isLightTheme() ? colors.primary : selectedCategory.color;

      const gridLines: number[] = [];
      const step = chartMaxValue > 100 ? Math.ceil(chartMaxValue / 5 / 1000) * 1000 :
                   chartMaxValue > 10 ? Math.ceil(chartMaxValue / 5) : 2;
      for (let i = 0; i <= chartMaxValue; i += step) {
        gridLines.push(i);
      }

      return (
        <View style={styles.chartContainer}>
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            {gridLines.map(val => (
              <Line
                key={val}
                x1={CHART_PADDING_LEFT}
                y1={chartInnerHeight - val * valueScale}
                x2={CHART_WIDTH - 10}
                y2={chartInnerHeight - val * valueScale}
                stroke={colors.gridLine}
                strokeWidth={1}
              />
            ))}

            {gridLines.map(val => (
              <SvgText
                key={`label-${val}`}
                x={CHART_PADDING_LEFT - 5}
                y={chartInnerHeight - val * valueScale + 4}
                fill={colors.textSecondary}
                fontSize={10}
                textAnchor="end"
              >
                {val > 1000 ? (val / 1000).toFixed(0) + 'k' : val}
              </SvgText>
            ))}

            {data.map((day, index) => {
              const x = CHART_PADDING_LEFT + index * barSpacing + (barSpacing - barWidth) / 2;
              const value = selectedCategory.id === 'sleep' ? (day as SleepData).totalHours : (day as DailyData).value;
              const height = Math.max(0, value * valueScale);

              return (
                <View key={index}>
                  <Rect
                    x={x}
                    y={chartInnerHeight - height}
                    width={barWidth}
                    height={height}
                    fill={barColor}
                    rx={4}
                  />
                  <SvgText
                    x={x + barWidth / 2}
                    y={CHART_HEIGHT - 8}
                    fill={colors.textSecondary}
                    fontSize={10}
                    textAnchor="middle"
                  >
                    {day.dateLabel}
                  </SvgText>
                </View>
              );
            })}
          </Svg>
          {/* Invisible touch targets for bars */}
          <View style={styles.chartTouchLayer}>
            {data.map((_, index) => {
              const x = CHART_PADDING_LEFT + index * barSpacing;
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.chartBarTouch, { left: x, width: barSpacing }]}
                  onPress={() => handleBarTap(index)}
                  activeOpacity={0.7}
                />
              );
            })}
          </View>
        </View>
      );
    };

    // Get locale for date formatting based on language
    const getDateLocale = () => {
      switch (language) {
        case 'sk': return 'sk-SK';
        case 'zh': return 'zh-CN';
        case 'ru': return 'ru-RU';
        default: return 'en-US';
      }
    };

    const colors = getColors();
    const accentColor = theme === '4ka' ? colors.primary : selectedCategory.color;

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar style={colors.statusBarStyle} />

        <View style={[styles.header, { borderBottomColor: colors.separator, backgroundColor: colors.background }]}>
          <TouchableOpacity style={styles.backButton} onPress={goBack}>
            <Text style={[styles.backButtonText, { color: colors.primary }]}>← {t('back')}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{getCategoryName(selectedCategory)}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.detailScrollContent}>
          {/* Week Selector */}
          <View style={[
            styles.weekSelector,
            { backgroundColor: colors.cardBackground },
            isLightTheme() && styles.card4ka
          ]}>
            <TouchableOpacity
              style={[styles.weekNavButton, { backgroundColor: colors.primary }]}
              onPress={() => setWeekOffset(weekOffset - 1)}
            >
              <Text style={styles.weekNavButtonText}>←</Text>
            </TouchableOpacity>
            <Text style={[styles.weekRangeText, { color: colors.text }]}>{formatWeekRange(weekOffset)}</Text>
            <TouchableOpacity
              style={[styles.weekNavButton, { backgroundColor: colors.primary }, weekOffset >= 0 && { backgroundColor: colors.separator }]}
              onPress={() => weekOffset < 0 && setWeekOffset(weekOffset + 1)}
              disabled={weekOffset >= 0}
            >
              <Text style={[styles.weekNavButtonText, weekOffset >= 0 && { color: colors.textSecondary }]}>→</Text>
            </TouchableOpacity>
          </View>

          {error !== '' && (
            <View style={styles.errorContainer}>
              <Text style={styles.error}>{error}</Text>
            </View>
          )}

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loadingData')}</Text>
            </View>
          ) : (
            <>
              <View style={[
                styles.summaryCard,
                { backgroundColor: colors.cardBackground, borderLeftColor: accentColor },
                isLightTheme() && styles.card4ka
              ]}>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('today')}</Text>
                    <Text style={[styles.summaryValue, { color: accentColor }]}>
                      {formatValue(todayValue, selectedCategory.unit)}
                    </Text>
                  </View>
                  <View style={[styles.summaryDivider, { backgroundColor: colors.separator }]} />
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('weekAverage')}</Text>
                    <Text style={[styles.summaryValue, { color: colors.text }]}>
                      {formatValue(avgValue, selectedCategory.unit)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={[
                styles.chartCard,
                { backgroundColor: colors.cardBackground },
                isLightTheme() && styles.card4ka
              ]}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>{t('lastDays')}</Text>
                {renderChart()}
              </View>

              <View style={[
                styles.breakdownCard,
                { backgroundColor: colors.cardBackground },
                isLightTheme() && styles.card4ka
              ]}>
                <Text style={[styles.breakdownTitle, { color: colors.text }]}>{t('dailyBreakdown')}</Text>
                {(selectedCategory.id === 'sleep' ? sleepData : quantityData).slice().reverse().map((day, index) => {
                  const value = selectedCategory.id === 'sleep'
                    ? (day as SleepData).totalHours
                    : (day as DailyData).value;

                  return (
                    <View key={index} style={[styles.dayRow, { borderBottomColor: colors.separator }]}>
                      <Text style={[styles.dayDate, { color: colors.text }]}>
                        {day.date.toLocaleDateString(getDateLocale(), { weekday: 'short', month: 'short', day: 'numeric' })}
                      </Text>
                      <Text style={[styles.dayValue, { color: value > 0 ? accentColor : colors.textSecondary }]}>
                        {value > 0 ? formatValue(value, selectedCategory.unit) : t('noData')}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[
                  styles.refreshButton,
                  { backgroundColor: accentColor },
                  isLightTheme() && styles.button4ka
                ]}
                onPress={() => fetchCategoryData(selectedCategory)}
              >
                <Text style={styles.refreshButtonText}>{t('refreshData')}</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  };

  // Format phone number for display
  const formatPhoneNumber = (msisdn: string): string => {
    if (msisdn.startsWith('421')) {
      return '+421 ' + msisdn.slice(3, 6) + ' ' + msisdn.slice(6, 9) + ' ' + msisdn.slice(9);
    }
    return msisdn;
  };

  // Render Account Screen
  const renderAccountScreen = () => {
    const colors = getColors();
    return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={colors.statusBarStyle} />

      <View style={[styles.header, { borderBottomColor: colors.separator, backgroundColor: colors.background }]}>
        <TouchableOpacity style={styles.backButton} onPress={closeAccountScreen}>
          <Text style={[styles.backButtonText, { color: colors.primary }]}>← {t('back')}</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('account')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.detailScrollContent}>
        {accountError !== '' && (
          <View style={styles.errorContainer}>
            <Text style={styles.error}>{accountError}</Text>
            <TouchableOpacity
              style={[styles.refreshButton, { backgroundColor: colors.primary, marginTop: 12 }, isLightTheme() && styles.button4ka]}
              onPress={openAccountSettings}
            >
              <Text style={styles.refreshButtonText}>{t('retry')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {isLoadingAccount ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loadingAccount')}</Text>
          </View>
        ) : accountData ? (
          <>
            {/* Inbox Stats */}
            <View style={[
              styles.summaryCard,
              { backgroundColor: colors.cardBackground, borderLeftColor: colors.primary },
              isLightTheme() && styles.card4ka
            ]}>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('unreadMessages')}</Text>
                  <Text style={[styles.summaryValue, { color: colors.primary }]}>
                    {accountData.userInboxStats?.unread || 0}
                  </Text>
                </View>
                <View style={[styles.summaryDivider, { backgroundColor: colors.separator }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('phoneNumbers')}</Text>
                  <Text style={[styles.summaryValue, { color: colors.text }]}>
                    {accountData.userManagementDataList?.length || 0}
                  </Text>
                </View>
              </View>
            </View>

            {/* Invoice Info */}
            {accountData.invoiceRoleList && accountData.invoiceRoleList.length > 0 && (
              <View style={[
                styles.chartCard,
                { backgroundColor: colors.cardBackground },
                isLightTheme() && styles.card4ka
              ]}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>{t('billingInfo')}</Text>
                {accountData.invoiceRoleList.map((invoice, index) => (
                  <View key={index} style={[styles.accountInfoRow, { borderBottomColor: colors.separator }]}>
                    <Text style={[styles.accountInfoLabel, { color: colors.textSecondary }]}>{t('variableSymbol')}</Text>
                    <Text style={[styles.accountInfoValue, { color: colors.text }]}>{invoice.variableSymbol}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Phone Numbers */}
            <View style={[
              styles.breakdownCard,
              { backgroundColor: colors.cardBackground },
              isLightTheme() && styles.card4ka
            ]}>
              <Text style={[styles.breakdownTitle, { color: colors.text }]}>{t('phoneNumbers')}</Text>
              {accountData.userManagementDataList?.map((user, index) => (
                <View key={index} style={[styles.dayRow, { borderBottomColor: colors.separator }]}>
                  <View>
                    <Text style={[styles.phoneNumberName, { color: colors.text }]}>{user.phoneBook?.name || 'Unknown'}</Text>
                    <Text style={[styles.phoneNumber, { color: colors.textSecondary }]}>{formatPhoneNumber(user.msisdn)}</Text>
                  </View>
                  <View style={styles.phoneStatusContainer}>
                    <Text style={[styles.phoneStatus, { color: colors.success }]}>
                      {user.businessRole === 'SP' ? t('active') : user.businessRole}
                    </Text>
                    {user.topupsList && user.topupsList.length > 0 && (
                      <Text style={[styles.phoneTopups, { color: colors.textSecondary }]}>
                        {user.topupsList.length} {t('autoTopup')}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.refreshButton, { backgroundColor: colors.primary }, isLightTheme() && styles.button4ka]}
              onPress={openAccountSettings}
            >
              <Text style={styles.refreshButtonText}>{t('refreshData')}</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </ScrollView>

      {/* Hidden WebView for Account API calls */}
      {showAccountWebView && (
        <View style={styles.hiddenWebView}>
          <WebView
            ref={accountWebViewRef}
            source={{ uri: 'https://www.4ka.sk/moja-zona/acr/' }}
            style={styles.webView}
            onMessage={handleAccountWebViewMessage}
            onLoadEnd={() => {
              // Inject fetch script after page loads
              accountWebViewRef.current?.injectJavaScript(accountFetchScript);
            }}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            sharedCookiesEnabled={true}
            thirdPartyCookiesEnabled={true}
          />
        </View>
      )}
    </SafeAreaView>
  );
  };

  // Show loading screen while checking auth
  if (isCheckingAuth) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>{t('loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Render appropriate screen
  const renderCurrentScreen = () => {
    if (currentScreen === 'login') {
      return renderLoginScreen();
    } else if (currentScreen === 'home') {
      return renderHomeScreen();
    } else if (currentScreen === 'account') {
      return renderAccountScreen();
    } else {
      return renderDetailScreen();
    }
  };

  return (
    <>
      {renderCurrentScreen()}
      {renderSettingsModal()}
      {renderDayDetailModal()}
      {renderBurgerMenu()}
      {renderEventsScreen()}
      {renderEventAlert()}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  detailScrollContent: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  // Week selector styles
  weekSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cardBackground,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  weekNavButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekNavButtonDisabled: {
    backgroundColor: COLORS.separator,
  },
  weekNavButtonText: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '600',
  },
  weekNavButtonTextDisabled: {
    color: COLORS.textSecondary,
  },
  weekRangeText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  loginScrollContent: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
    flexGrow: 1,
  },
  // Login styles
  loginHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 20,
  },
  loginHeaderSpacer: {
    flex: 1,
  },
  loginHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  loginLogo: {
    fontSize: 64,
    marginBottom: 16,
  },
  loginTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  loginSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  loginForm: {
    marginBottom: 40,
  },
  keyboardAvoid: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 12,
    padding: 16,
    fontSize: 17,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.separator,
  },
  loginButtonLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenWebView: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: -1000,
  },
  loginErrorContainer: {
    backgroundColor: 'rgba(255, 69, 58, 0.2)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  loginErrorText: {
    color: COLORS.error,
    textAlign: 'center',
    fontSize: 14,
  },
  loginButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.separator,
  },
  dividerText: {
    color: COLORS.textSecondary,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: COLORS.separator,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.textSecondary,
    fontSize: 17,
    fontWeight: '500',
  },
  loginFooter: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 'auto',
  },
  // WebView styles
  webViewContainer: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  webViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLORS.primary,
  },
  webViewCloseButton: {
    padding: 8,
    minWidth: 70,
  },
  webViewCloseText: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '500',
  },
  webViewTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '600',
  },
  webViewSpacer: {
    width: 70,
  },
  webViewBorder: {
    flex: 1,
    margin: 8,
    marginTop: 0,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.text,
  },
  webView: {
    flex: 1,
  },
  webViewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.text,
  },
  webViewFooter: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  webViewFooterText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '500',
  },
  // User header
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    marginTop: 10,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  langButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1,
    borderColor: COLORS.separator,
  },
  langButtonText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  accountButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
  },
  accountButtonText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '500',
  },
  // Account screen styles
  accountInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.separator,
  },
  accountInfoLabel: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  accountInfoValue: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '600',
  },
  phoneNumberName: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '600',
    marginBottom: 2,
  },
  phoneNumber: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  phoneStatusContainer: {
    alignItems: 'flex-end',
  },
  phoneStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  phoneTopups: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  welcomeText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  logoutButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: COLORS.cardBackground,
  },
  logoutButtonText: {
    color: COLORS.error,
    fontSize: 15,
    fontWeight: '500',
  },
  // Original styles
  mainTitle: {
    fontSize: 34,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  sectionHeader: {
    fontSize: 22,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 15,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: (SCREEN_WIDTH - 50) / 2,
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  categoryCard4ka: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
    overflow: 'hidden',
  },
  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  categoryIcon4ka: {
    width: 52,
    height: 52,
    borderRadius: 16,
    marginBottom: 14,
  },
  categoryEmoji: {
    fontSize: 24,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  categoryAccent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.separator,
  },
  backButton: {
    paddingVertical: 8,
    paddingRight: 16,
  },
  backButtonText: {
    fontSize: 17,
    color: '#0A84FF',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
  },
  headerSpacer: {
    width: 80,
  },
  headerRight: {
    width: 80,
  },
  errorContainer: {
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  error: {
    color: '#FF453A',
    textAlign: 'center',
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    marginTop: 16,
  },
  summaryCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderLeftWidth: 4,
  },
  // 4ka theme card style
  card4ka: {
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  button4ka: {
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.separator,
  },
  summaryLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  chartCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  chartContainer: {
    alignItems: 'center',
    position: 'relative',
  },
  chartTouchLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  chartBarTouch: {
    position: 'absolute',
    top: 0,
    bottom: 30,
  },
  breakdownCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  breakdownTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.separator,
  },
  dayDate: {
    fontSize: 15,
    color: COLORS.text,
  },
  dayValue: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  refreshButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  refreshButtonText: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '600',
  },
  // Settings button
  settingsButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  settingsButtonText: {
    fontSize: 18,
  },
  // Burger menu button
  burgerButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 8,
  },
  burgerButtonText: {
    fontSize: 18,
  },
  // Burger menu modal styles
  burgerMenuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 100,
    paddingRight: 20,
  },
  burgerMenuContainer: {
    borderRadius: 12,
    minWidth: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  burgerMenuItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  burgerMenuItemText: {
    fontSize: 16,
    fontWeight: '500',
  },
  // Events screen styles
  emptyEventsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyEventsIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyEventsText: {
    fontSize: 16,
    textAlign: 'center',
  },
  eventCard: {
    flexDirection: 'row',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  eventIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  eventIcon: {
    fontSize: 24,
  },
  eventContent: {
    flex: 1,
    justifyContent: 'center',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  eventTime: {
    fontSize: 13,
    marginBottom: 2,
  },
  eventValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Event alert modal styles
  eventAlertOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  eventAlertContainer: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  eventAlertIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  eventAlertTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  eventAlertMessage: {
    fontSize: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  eventAlertValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 20,
  },
  eventAlertButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  eventAlertButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  eventAlertButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  // Settings modal styles
  settingsContainer: {
    flex: 1,
  },
  settingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  settingsTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  settingsDoneButton: {
    padding: 4,
  },
  settingsDoneText: {
    fontSize: 17,
    fontWeight: '600',
  },
  settingsTabs: {
    flexDirection: 'row',
    margin: 16,
    borderRadius: 10,
    padding: 4,
  },
  settingsTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  settingsTabText: {
    fontSize: 15,
    fontWeight: '600',
  },
  settingsContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  settingsSection: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
  },
  settingsSectionTitle: {
    fontSize: 13,
    fontWeight: '500',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    textTransform: 'uppercase',
  },
  settingsOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  settingsOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsOptionText: {
    fontSize: 17,
  },
  settingsCheckmark: {
    fontSize: 18,
    fontWeight: '600',
  },
  themePreview: {
    width: 44,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    marginRight: 12,
    padding: 4,
    justifyContent: 'center',
  },
  themePreviewCard: {
    flex: 1,
    borderRadius: 3,
    padding: 3,
  },
  themePreviewAccent: {
    width: 12,
    height: 4,
    borderRadius: 2,
  },
  // Day detail modal styles
  dayDetailHeader: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    marginBottom: 16,
  },
  dayDetailIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  dayDetailCategory: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 4,
  },
  dayDetailDate: {
    fontSize: 15,
  },
  dayDetailValueLabel: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  dayDetailValue: {
    fontSize: 42,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  dayDetailNoData: {
    padding: 40,
    borderRadius: 16,
    alignItems: 'center',
  },
  dayDetailNoDataText: {
    fontSize: 17,
  },
});
