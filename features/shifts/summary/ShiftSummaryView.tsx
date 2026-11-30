import type { ShiftSummary } from '@/lib/shift-summary';
import { CashCard } from './CashCard';
import { FinanceCard } from './FinanceCard';
import { MerchandiseSection } from './MerchandiseSection';
import { PeopleSection } from './PeopleSection';
import { SeparationCard } from './SeparationCard';

/** Resumen completo de un turno ya cerrado (historial). */
export function ShiftSummaryView({ summary }: { summary: ShiftSummary }) {
  return (
    <>
      <SeparationCard finance={summary.finance} split={summary.split} owners={summary.owners} />
      <FinanceCard finance={summary.finance} />
      <CashCard cash={summary.cash} />
      <MerchandiseSection products={summary.products} />
      <PeopleSection people={summary.people} />
    </>
  );
}