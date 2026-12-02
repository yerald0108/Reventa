import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { CloudSyncSection } from './CloudSyncSection';
import { ManualSyncSection } from './ManualSyncSection';

export function SyncScreen() {
  const router = useRouter();
  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="Sincronizar"
          subtitle="Mantén los dos teléfonos al día"
          leading={{ kind: 'back', onPress: () => router.back() }}
        />
      }
    >
      <CloudSyncSection />
      <ManualSyncSection />
    </Screen>
  );
}