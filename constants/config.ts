export const DB_NAME = 'reventa.db';

/** Cantidad de dueños que usan la app (un perfil por dueño). */
export const MAX_OWNERS = 2;

export const CURRENCY = 'CUP';

/** Claves de la tabla local `app_settings` (nunca se sincronizan). */
export const SETTINGS_KEYS = {
  deviceId: 'device_id',
  currentUserId: 'current_user_id',
  /** Última vez que se exportó un archivo de cambios (para exportar solo lo nuevo). */
  manualExportCursor: 'manual_export_cursor',
  /** Grupo de Supabase al que está unido este teléfono. */
  syncWorkspaceId: 'sync_workspace_id',
  syncWorkspaceCode: 'sync_workspace_code',
  /** Último número de cambio del servidor ya aplicado aquí. */
  syncPullCursor: 'sync_pull_cursor',
  /** Fecha del último cambio local ya enviado al servidor. */
  syncPushCursor: 'sync_push_cursor',
  syncLastAt: 'sync_last_at',
} as const;

/** Versión del formato del archivo de sincronización manual. */
export const SYNC_FILE_FORMAT_VERSION = 1;