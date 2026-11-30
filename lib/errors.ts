import { ZodError } from 'zod';

/** Error de negocio con mensaje listo para mostrar en español. */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? 'Hay datos inválidos.';
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}