import { z } from 'zod';
import { AppError } from '@/lib/errors';
import type { RemoteRecordInput } from '@/lib/sync/remote-rows';
import type { SyncRemote } from './remote';
import { getSupabase } from './supabase-client';

const workspaceRowSchema = z.object({ id: z.uuid(), join_code: z.string() });
const uuidSchema = z.uuid();

/** Cada teléfono entra con una sesión anónima (se guarda y se reutiliza). */
async function ensureSession(): Promise<void> {
  const client = getSupabase();
  const { data } = await client.auth.getSession();
  if (data.session) return;
  const { error } = await client.auth.signInAnonymously();
  if (error) throw new AppError(`No se pudo iniciar sesión en el servidor: ${error.message}`);
}

const fail = (action: string, message: string): never => {
  throw new AppError(`${action}: ${message}`);
};

export const supabaseRemote: SyncRemote = {
  async createWorkspace() {
    await ensureSession();
    const { data, error } = await getSupabase().rpc('create_workspace');
    if (error) fail('No se pudo crear el grupo', error.message);
    const rows = z.array(workspaceRowSchema).parse(data);
    const row = rows[0];
    if (!row) throw new AppError('El servidor no devolvió el grupo.');
    return { id: row.id, code: row.join_code };
  },

  async joinWorkspace(code) {
    await ensureSession();
    const { data, error } = await getSupabase().rpc('join_workspace', { p_code: code });
    if (error) fail('No se pudo unir al grupo', error.message);
    return uuidSchema.parse(data);
  },

  async push(workspaceId, records: RemoteRecordInput[]) {
    await ensureSession();
    const { error } = await getSupabase().rpc('push_records', {
      p_workspace: workspaceId,
      p_records: records,
    });
    if (error) fail('No se pudo enviar al servidor', error.message);
  },

  async pull(workspaceId, afterSeq, limit) {
    await ensureSession();
    const { data, error } = await getSupabase()
      .from('sync_records')
      .select('entity, id, data, server_seq')
      .eq('workspace_id', workspaceId)
      .gt('server_seq', afterSeq)
      .order('server_seq', { ascending: true })
      .limit(limit);
    if (error) return fail('No se pudo leer del servidor', error.message);
    return data ?? [];
  },
};