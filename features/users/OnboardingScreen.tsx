import { useRouter } from 'expo-router';
import { Package, RefreshCw } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { MAX_OWNERS } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useSessionStore } from '@/stores/session-store';
import { ProfileForm } from './ProfileForm';
import { UserAvatar } from './UserAvatar';

export function OnboardingScreen() {
  const router = useRouter();
  const users = useSessionStore((state) => state.users);
  const createProfile = useSessionStore((state) => state.createProfile);
  const selectUser = useSessionStore((state) => state.selectUser);
  const hasProfiles = users.length > 0;

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Package size={36} color={colors.onPrimary} strokeWidth={1.8} />
        </View>
        <AppText variant="display">Bienvenido</AppText>
        <AppText tone="muted">
          {hasProfiles
            ? 'Ya hay perfiles en este teléfono. Elige el tuyo para continuar.'
            : 'Crea tu perfil para empezar. Cada dueño usa su propio teléfono y todo lo que registres quedará con tu nombre.'}
        </AppText>
      </View>

      {users.map((user) => (
        <Card
          key={user.id}
          onPress={() => void selectUser(user.id)}
          accessibilityLabel={`Soy ${user.name}`}
        >
          <View style={styles.row}>
            <UserAvatar name={user.name} size={48} />
            <AppText variant="heading" style={styles.flex}>
              Soy {user.name}
            </AppText>
          </View>
        </Card>
      ))}

      {users.length < MAX_OWNERS ? (
        <ProfileForm
          label={hasProfiles ? 'O crea tu perfil' : 'Tu nombre'}
          submitLabel={hasProfiles ? 'Crear mi perfil' : 'Empezar'}
          onSubmit={async (draft) => {
            await createProfile(draft, { select: true });
          }}
        />
      ) : null}

      <Button
        label="Ya uso Reventa en otro teléfono"
        icon={RefreshCw}
        variant="ghost"
        onPress={() => router.push('/sync')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.md, paddingTop: spacing.xxl, paddingBottom: spacing.md },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
});