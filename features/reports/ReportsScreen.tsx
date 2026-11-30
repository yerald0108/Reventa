import { ChartColumn } from 'lucide-react-native';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState } from '@/components/ui/States';
import { ProfileButton } from '@/features/users/ProfileButton';

export function ReportsScreen() {
  return (
    <Screen
      scroll={false}
      header={<ScreenHeader title="Reportes" right={<ProfileButton />} />}
    >
      <EmptyState
        icon={ChartColumn}
        title="Aún no hay reportes"
        description="Cuando cierres turnos verás aquí tus ventas, ganancias y el reparto entre dueños."
      />
    </Screen>
  );
}