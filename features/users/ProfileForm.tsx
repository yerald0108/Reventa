import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert, View } from 'react-native';
import { FormTextField } from '@/components/form/FormFields';
import { Button } from '@/components/ui/Button';
import { spacing } from '@/constants/theme';
import { toUserMessage } from '@/lib/errors';
import { userDraftSchema, type UserDraft } from '@/lib/schemas';

interface ProfileFormProps {
  label: string;
  submitLabel: string;
  onSubmit: (draft: UserDraft) => Promise<void>;
}

export function ProfileForm({ label, submitLabel, onSubmit }: ProfileFormProps) {
  const { control, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(userDraftSchema),
    defaultValues: { name: '' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      reset();
    } catch (error) {
      Alert.alert('No se pudo guardar', toUserMessage(error));
    }
  });

  return (
    <View style={{ gap: spacing.lg }}>
      <FormTextField control={control} name="name" label={label} autoCapitalize="words" />
      <Button label={submitLabel} onPress={submit} loading={formState.isSubmitting} />
    </View>
  );
}