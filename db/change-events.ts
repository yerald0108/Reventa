/**
 * Aviso de "hubo un cambio local" para la sincronización automática.
 * Los repositorios lo llaman al escribir; la sincronización se suscribe.
 * Mientras se aplican cambios que vienen de fuera no se avisa (evita bucles).
 */
type Listener = () => void;

const listeners = new Set<Listener>();
let suppressed = 0;

export function onLocalChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyLocalChange(): void {
  if (suppressed > 0) return;
  for (const listener of listeners) listener();
}

export async function withoutChangeEvents<T>(fn: () => Promise<T>): Promise<T> {
  suppressed += 1;
  try {
    return await fn();
  } finally {
    suppressed -= 1;
  }
}