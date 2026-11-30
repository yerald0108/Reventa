export const DB_NAME = 'reventa.db';

/** Cantidad de dueños que usan la app (un perfil por dueño). */
export const MAX_OWNERS = 2;

export const CURRENCY = 'CUP';

/** Claves de la tabla local `app_settings` (nunca se sincronizan). */
export const SETTINGS_KEYS = {
  deviceId: 'device_id',
  currentUserId: 'current_user_id',
} as const;