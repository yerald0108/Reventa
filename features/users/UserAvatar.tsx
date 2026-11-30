import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { colors, radius, sizes } from '@/constants/theme';

interface UserAvatarProps {
  name: string;
  size?: number;
}

export function UserAvatar({ name, size = sizes.avatar }: UserAvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <View style={[styles.circle, { width: size, height: size }]} accessibilityLabel={name}>
      <AppText variant="label" tone="onPrimary">
        {initials}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});