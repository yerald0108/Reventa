/** Conversión entre filas SQLite (snake_case) y objetos de dominio (camelCase). */

const toCamel = (key: string): string =>
  key.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());

export type Row = Record<string, unknown>;

export function rowToRecord(row: Row, booleanColumns: readonly string[] = []): Row {
  const record: Row = {};
  for (const [column, value] of Object.entries(row)) {
    record[toCamel(column)] =
      booleanColumns.includes(column) && typeof value === 'number' ? value === 1 : value;
  }
  return record;
}

/** Valores en el orden de `columns`; lo que no aplica al tipo se guarda como NULL. */
export function recordToValues(
  record: Row,
  columns: readonly string[],
  booleanColumns: readonly string[] = [],
): (string | number | null)[] {
  return columns.map((column) => {
    const value = record[toCamel(column)];
    if (value === undefined || value === null) return null;
    if (booleanColumns.includes(column)) return value ? 1 : 0;
    return value as string | number;
  });
}