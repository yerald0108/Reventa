import type { z } from 'zod';
import {
  movementSchema,
  productSchema,
  shiftSchema,
  userSchema,
} from '@/lib/schemas';

export interface TableDef<S extends z.ZodType> {
  name: string;
  /** Esquema Zod del registro completo: valida cada lectura y cada escritura. */
  schema: S;
  /** Columnas en snake_case, en el orden de inserción. */
  columns: readonly string[];
  booleanColumns?: readonly string[];
}

const SYNC_COLUMNS = [
  'created_at',
  'updated_at',
  'deleted_at',
  'created_by',
  'updated_by',
  'device_id',
] as const;

export const USERS = {
  name: 'users',
  schema: userSchema,
  columns: ['id', 'name', ...SYNC_COLUMNS],
} satisfies TableDef<typeof userSchema>;

export const PRODUCTS = {
  name: 'products',
  schema: productSchema,
  columns: [
    'id',
    'name',
    'units_per_box',
    'box_cost',
    'box_price',
    'last_loose_price',
    'min_stock_boxes',
    ...SYNC_COLUMNS,
  ],
} satisfies TableDef<typeof productSchema>;

export const SHIFTS = {
  name: 'shifts',
  schema: shiftSchema,
  columns: [
    'id',
    'opened_at',
    'closed_at',
    'opening_cash',
    'counted_cash',
    'edited_after_close',
    'split_owner_id',
    'split_owner_percent',
    ...SYNC_COLUMNS,
  ],
  booleanColumns: ['edited_after_close'],
} satisfies TableDef<typeof shiftSchema>;

export const MOVEMENTS = {
  name: 'movements',
  schema: movementSchema,
  columns: [
    'id',
    'type',
    'shift_id',
    'product_id',
    'occurred_at',
    'note',
    'boxes_delta',
    'loose_delta',
    'quantity',
    'total_cost',
    'presentation',
    'unit_price',
    'unit_cost',
    'payment_method',
    'units_per_box',
    'reason',
    'description',
    'amount',
    'boxes_change',
    'loose_change',
    ...SYNC_COLUMNS,
  ],
} satisfies TableDef<typeof movementSchema>;