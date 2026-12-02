import { MAX_OWNERS } from '@/constants/config';
import { AppError } from '@/lib/errors';
import { userDraftSchema, type User, type UserDraft } from '@/lib/schemas';
import { getDb } from '../client';
import type { Row } from '../mappers';
import { insertRecord, listActive, parseRows, stampCreate } from '../repository';
import { USERS } from '../tables';

export async function listUsers(): Promise<User[]> {
  const db = await getDb();
  return listActive(db, USERS, 'created_at ASC');
}

/** Todos los perfiles, también los unificados/eliminados: solo para mostrar nombres de autores. */
export async function listAllUsers(): Promise<User[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT * FROM users ORDER BY created_at ASC');
  return parseRows(USERS, rows);
}

/**
 * Crea el perfil de un dueño. El primer perfil de un teléfono aún no tiene
 * autor previo, así que se firma a sí mismo (`actorId` ausente).
 */
export async function createUser(
  input: UserDraft,
  context: { deviceId: string; actorId?: string },
): Promise<User> {
  const draft = userDraftSchema.parse(input);
  const db = await getDb();

  const existing = await listActive(db, USERS, 'created_at ASC');
  if (existing.length >= MAX_OWNERS) {
    throw new AppError(`Solo puede haber ${MAX_OWNERS} perfiles de dueño.`);
  }

  const meta = stampCreate({
    userId: context.actorId ?? '',
    deviceId: context.deviceId,
  });
  const authorId = context.actorId ?? meta.id;

  return insertRecord(db, USERS, {
    ...draft,
    ...meta,
    createdBy: authorId,
    updatedBy: authorId,
  });
}