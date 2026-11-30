import { Package } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Screen } from '@/components/ui/Screen';
import { colors, radius, spacing } from '@/constants/theme';
import { useSessionStore } from '@/stores/session-store';
import { ProfileForm } from './ProfileForm';

export function OnboardingScreen() {
  const createProfile = useSessionStore((state) => state.createProfile);

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Package size={36} color={colors.onPrimary} strokeWidth={1.8} />
        </View>
        <AppText variant="display">Bienvenido</AppText>
        <AppText tone="muted">
          Crea tu perfil para empezar. Cada dueño usa su propio teléfono y todo lo que
          registres quedará con tu nombre.
        </AppText>
      </View>
      <ProfileForm
        label="Tu nombre"
        submitLabel="Empezar"
        onSubmit={async (draft) => {
          await createProfile(draft, { select: true });
        }}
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
});