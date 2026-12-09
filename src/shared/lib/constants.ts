export const ROUTES = {
  HOME: '/',
  ALL_SKILLS: '/all-skills',
  ABOUT: '/about',
  SKILL: '/skill/:id',
  PROFILE: '/profile',
  FAVORITES: '/favorites',
  CREATE: '/create',
  LOGIN: '/login',
  REGISTER: '/register',
  REGISTRATION_STEP_1: '/register/step-1',
  REGISTRATION_STEP_2: '/register/step-2',
  REGISTRATION_STEP_3: '/register/step-3',
} as const

export const SKILL_CATEGORIES = [
  'Программирование',
  'Дизайн',
  'Языки',
  'Музыка',
  'Спорт',
  'Кулинария',
  'Фото и видео',
  'Бизнес',
  'Другое',
] as const

export const LOCAL_STORAGE_KEYS = {
  AUTH_USER: 'skillswap_auth_user',
  RETURN_URL: 'skillswap_return_url',
  REGISTERED_USER_PREFIX: 'skillswap_registered_user:',
  MOCK_PROFILE_PREFIX: 'skillswap_mock_profile:',
  FAVORITES: 'skillswap_favorites',
  REQUESTS: 'skillswap_requests',
  NOTIFICATIONS: 'skillswap_notifications',
  THEME: 'skillswap_theme',
  SKILLS: 'skillswap_skills',
} as const
