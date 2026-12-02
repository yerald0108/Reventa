import { useRouter } from 'expo-router';
import { Check, RefreshCw } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { MAX_OWNERS } from '@/constants/config';
import { spacing } from '@/constants/theme';
import { useSessionStore } from '@/stores/session-store';
import { ProfileForm } from './ProfileForm';
import { UserAvatar } from './UserAvatar';

export function ProfilesScreen() {
  const router = useRouter();
  const { users, currentUserId, selectUser, createProfile } = useSessionStore();

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="Perfiles"
          subtitle="Quién usa este teléfono"
          leading={{ kind: 'close', onPress: () => router.back() }}
        />
      }
    >
      <View style={styles.list}>
        {users.map((user) => {
          const isCurrent = user.id === currentUserId;
          return (
            <Card
              key={user.id}
              onPress={isCurrent ? undefined : () => void selectUser(user.id)}
              accessibilityLabel={`Usar el perfil de ${user.name}`}
              tone={isCurrent ? 'primary' : 'default'}
            >
              <View style={styles.row}>
                <UserAvatar name={user.name} size={48} />
                <View style={styles.flex}>
                  <AppText variant="heading">{user.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {isCurrent ? 'Perfil activo en este teléfono' : 'Toca para usar este perfil'}
                  </AppText>
                </View>
                {isCurrent ? <Badge label="Activo" tone="primary" icon={Check} /> : null}
              </View>
            </Card>
          );
        })}
      </View>

      {users.length < MAX_OWNERS ? (
        <Card>
          <View style={styles.form}>
            <AppText variant="heading">Añadir al otro dueño</AppText>
            <AppText tone="muted">
              Crea el perfil de tu socio para poder asignarle movimientos.
            </AppText>
            <ProfileForm
              label="Nombre del otro dueño"
              submitLabel="Añadir perfil"
              onSubmit={async (draft) => {
                await createProfile(draft);
              }}
            />
          </View>
        </Card>
      ) : null}

      <Button
        label="Sincronizar con el otro teléfono"
        icon={RefreshCw}
        variant="secondary"
        onPress={() => router.push('/sync')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  form: { gap: spacing.md },
});