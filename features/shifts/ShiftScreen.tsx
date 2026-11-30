import { Clock } from 'lucide-react-native';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState } from '@/components/ui/States';
import { ProfileButton } from '@/features/users/ProfileButton';
import { selectCurrentUser, useSessionStore } from '@/stores/session-store';

export function ShiftScreen() {
  const user = useSessionStore(selectCurrentUser);

  return (
    <Screen
      scroll={false}
      header={
        <ScreenHeader
          title="Turno"
          subtitle={user ? `Hola, ${user.name}` : undefined}
          right={<ProfileButton />}
        />
      }
    >
      <EmptyState
        icon={Clock}
        title="Sin turno abierto"
        description="Aquí abrirás el turno de trabajo y registrarás ventas, mermas y gastos."
      />
    </Screen>
  );
}