import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { deleteSetting, getSetting, setSetting } from '../repositories/settings';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** ¿Se configuró el servidor (archivo .env)? Sin esto la app funciona igual, sin sincronización automática. */
export const isCloudConfigured = (): boolean => Boolean(url && anonKey);

/** La sesión anónima se guarda en la base local (tabla de ajustes), no en otro almacén. */
const sessionStorage = {
  getItem: (key: string) => getSetting(`auth:${key}`),
  setItem: (key: string, value: string) => setSetting(`auth:${key}`, value),
  removeItem: (key: string) => deleteSetting(`auth:${key}`),
};

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!url || !anonKey) throw new Error('Falta configurar Supabase.');
  client ??= createClient(url, anonKey, {
    auth: {
      storage: sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}