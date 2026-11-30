import { computeLedgerDeltas } from '@/lib/ledger';
import {
  movementDraftSchema,
  purchaseSchema,
  type Movement,
  type Purchase,
} from '@/lib/schemas';
import type { Actor } from '@/types';
import { getDb, type Db } from '../client';
import { insertRecord, listActive, stampCreate } from '../repository';
import { MOVEMENTS } from '../tables';

/**
 * Inserta un movimiento: valida el draft, calcula los deltas de stock y
 * firma con autor, teléfono y fecha. Recibe `db` para poder componerse
 * dentro de una transacción.
 */
export async function insertMovement(
  db: Db,
  input: unknown,
  actor: Actor,
): Promise<Movement> {
  const draft = movementDraftSchema.parse(input);
  return insertRecord(db, MOVEMENTS, {
    ...draft,
    ...computeLedgerDeltas(draft),
    ...stampCreate(actor),
  });
}

/** Compras activas, de la más reciente a la más antigua. */
export async function listPurchases(): Promise<Purchase[]> {
  const db = await getDb();
  const movements = await listActive(
    db,
    MOVEMENTS,
    'occurred_at DESC, created_at DESC',
    "AND type = 'purchase'",
  );
  return movements.map((movement) => purchaseSchema.parse(movement));
}