import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import { createPerson } from '@/features/people/people-service';
import {
  personSchema,
  type PersonInput,
} from '@/features/people/person-schema';
import { queryKeys } from '@/features/query/query-keys';

export default function NewPersonScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const queryClient = useQueryClient();
  const form = useForm<PersonInput>({
    resolver: zodResolver(personSchema),
    defaultValues: {
      name: '',
      notes: '',
      likes: '',
      dislikes: '',
      needs: '',
      mentioned: '',
    },
  });
  const createMutation = useMutation({
    mutationFn: createPerson,
    onSuccess: async (person) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.people(userId),
      });
      router.replace(`/(tabs)/people/${person.id}`);
    },
  });

  return (
    <Screen contentContainerStyle={styles.content} keyboardAware>
      <Text style={styles.heading}>A qui vols recordar-li les dates?</Text>
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            autoCapitalize="words"
            autoComplete="name"
            error={fieldState.error?.message}
            label="Nom"
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            placeholder="Per exemple, l’Anna"
            returnKeyType="next"
            value={field.value}
          />
        )}
      />
      <Text style={styles.sectionLabel}>Pistes per triar regals</Text>
      {(
        [
          ['likes', 'Li agrada (opcional)', 'Interessos, aficions o marques'],
          [
            'dislikes',
            'Prefereix evitar (opcional)',
            'Coses que no li agraden',
          ],
          ['needs', 'Necessita o desitja (opcional)', 'Idees que ha comentat'],
          [
            'mentioned',
            'Ho ha mencionat (opcional)',
            'Frases o pistes per recordar',
          ],
        ] as const
      ).map(([name, label, placeholder]) => (
        <Controller
          control={form.control}
          key={name}
          name={name}
          render={({ field, fieldState }) => (
            <TextField
              error={fieldState.error?.message}
              label={label}
              multiline
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              placeholder={placeholder}
              textAlignVertical="top"
              value={field.value ?? ''}
            />
          )}
        />
      ))}
      <Controller
        control={form.control}
        name="notes"
        render={({ field, fieldState }) => (
          <TextField
            error={fieldState.error?.message}
            label="Notes (opcional)"
            multiline
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            placeholder="Interessos, talles o detalls que t’ajudin a triar regals"
            textAlignVertical="top"
            value={field.value ?? ''}
          />
        )}
      />
      {createMutation.isError ? (
        <Text style={styles.error}>{createMutation.error.message}</Text>
      ) : null}
      <Button
        label="Desa persona"
        loading={createMutation.isPending}
        onPress={() =>
          void form.handleSubmit((input) => createMutation.mutate(input))()
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing.lg },
  heading: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
  },
  sectionLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
    marginTop: theme.spacing.sm,
  },
  error: { color: theme.colors.error, lineHeight: 20 },
});
