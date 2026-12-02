import type { RemoteRecordInput } from '@/lib/sync/remote-rows';

/**
 * Lo que la app necesita del servidor. Supabase es una implementación;
 * las pruebas usan otra en memoria con las mismas reglas.
 */
export interface SyncRemote {
  /** Crea un grupo y devuelve su id y el código para que se una el otro dueño. */
  createWorkspace(): Promise<{ id: string; code: string }>;
  /** Une este teléfono a un grupo existente con su código. Devuelve el id del grupo. */
  joinWorkspace(code: string): Promise<string>;
  /** Envía registros; el servidor solo reemplaza si lo enviado es más reciente. */
  push(workspaceId: string, records: RemoteRecordInput[]): Promise<void>;
  /** Filas con número de orden mayor a `afterSeq`, en orden. Sin validar todavía. */
  pull(workspaceId: string, afterSeq: number, limit: number): Promise<unknown[]>;
}