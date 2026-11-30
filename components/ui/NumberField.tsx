import { useEffect, useState } from 'react';
import { TextField, type FieldChromeProps } from './TextField';

interface NumberFieldProps extends FieldChromeProps {
  value: number | null | undefined;
  /** Recibe el número, o `emptyValue` cuando el campo queda vacío. */
  onChange: (value: number | null | undefined) => void;
  decimal?: boolean;
  /** Valor que se informa al vaciar el campo (undefined = obligatorio, null = opcional). */
  emptyValue?: null | undefined;
  placeholder?: string;
}

const toText = (value: number | null | undefined): string =>
  value === null || value === undefined || Number.isNaN(value) ? '' : String(value);

function parse(text: string): number | undefined {
  const normalized = text.trim().replace(',', '.');
  if (normalized === '' || normalized === '.') return undefined;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Input numérico que guarda el texto aparte (para permitir "12," mientras se
 * escribe) y entrega al formulario un número real, listo para Zod.
 */
export function NumberField({
  value,
  onChange,
  decimal = false,
  emptyValue,
  ...chrome
}: NumberFieldProps) {
  const [text, setText] = useState(() => toText(value));

  // Si el valor cambia desde fuera (reset, edición), el texto se alinea.
  useEffect(() => {
    if (parse(text) !== (value ?? undefined)) setText(toText(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const allowed = decimal ? /^\d*[.,]?\d*$/ : /^\d*$/;

  return (
    <TextField
      {...chrome}
      value={text}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      inputMode={decimal ? 'decimal' : 'numeric'}
      onChangeText={(next) => {
        if (!allowed.test(next)) return;
        setText(next);
        const parsed = parse(next);
        onChange(parsed === undefined ? emptyValue : parsed);
      }}
    />
  );
}