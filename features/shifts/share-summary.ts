import { Share } from 'react-native';
import { buildShiftShareText } from '@/lib/shift-share';
import type { ShiftSummary } from '@/lib/shift-summary';

/** Abre el menú de compartir del teléfono (WhatsApp, mensajes...) con el resumen en texto. */
export async function shareShiftSummary(summary: ShiftSummary): Promise<void> {
  await Share.share({ message: buildShiftShareText(summary) });
}