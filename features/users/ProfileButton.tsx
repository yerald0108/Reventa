import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { useSessionStore, selectCurrentUser } from '@/stores/session-store';
import { UserAvatar } from './UserAvatar';

/** Avatar del dueño actual; abre la pantalla de perfiles. */
export function ProfileButton() {
  const router = useRouter();
  const user = useSessionStore(selectCurrentUser);
  if (!user) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Perfil: ${user.name}`}
      onPress={() => router.push('/profiles')}
      hitSlop={6}
    >
      <UserAvatar name={user.name} />
    </Pressable>
  );
}