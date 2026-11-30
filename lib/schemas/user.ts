import { z } from 'zod';
import { syncMetaShape } from './common';

/** Datos que escribe la persona (perfil de un dueño). */
export const userDraftSchema = z.object({
  name: z
    .string({ error: 'Escribe tu nombre' })
    .trim()
    .min(2, 'Escribe al menos 2 letras')
    .max(40, 'Máximo 40 caracteres'),
});

export const userSchema = userDraftSchema.extend(syncMetaShape);

export type UserDraft = z.infer<typeof userDraftSchema>;
export type User = z.infer<typeof userSchema>;