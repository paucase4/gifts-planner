import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { FeedbackState } from '@/components/ui/FeedbackState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import { getPerson, updatePerson } from '@/features/people/people-service';
import {
  personSchema,
  type PersonInput,
} from '@/features/people/person-schema';
import { queryKeys } from '@/features/query/query-keys';
import type { PersonRow } from '@/types/database';

export default function EditPersonScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const personQuery = useQuery({
    queryKey: queryKeys.person(userId, id),
    queryFn: () => getPerson(id),
    enabled: Boolean(userId && id),
  });

  if (personQuery.isPending) {
    return (
      <Screen>
        <FeedbackState kind="loading" title="Carregant persona…" />
      </Screen>
    );
  }
  if (personQuery.isError) {
    return (
      <Screen>
        <FeedbackState
          kind="error"
          title="No s’ha pogut carregar la persona"
          message={personQuery.error.message}
        />
      </Screen>
    );
  }

  return <EditPersonForm person={personQuery.data} userId={userId} />;
}

function EditPersonForm({
  person,
  userId,
}: {
  person: PersonRow;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const form = useForm<PersonInput>({
    resolver: zodResolver(personSchema),
    defaultValues: {
      name: person.name,
      notes: person.notes ?? '',
      likes: person.likes ?? '',
      dislikes: person.dislikes ?? '',
      needs: person.needs ?? '',
      mentioned: person.mentioned ?? '',
    },
  });
  const mutation = useMutation({
    mutationFn: (input: PersonInput) => updatePerson(person.id, input),
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.people(userId) }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.person(userId, person.id),
        }),
      ]);
      router.replace(`/(tabs)/people/${updated.id}`);
    },
  });

  return (
    <Screen contentContainerStyle={styles.content} keyboardAware>
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            autoCapitalize="words"
            error={fieldState.error?.message}
            label="Nom"
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            value={field.value}
          />
        )}
      />
      <Text style={styles.sectionLabel}>Pistes per triar regals</Text>
      {(
        [
          ['likes', 'Li agrada (opcional)'],
          ['dislikes', 'Prefereix evitar (opcional)'],
          ['needs', 'Necessita o desitja (opcional)'],
          ['mentioned', 'Ho ha mencionat (opcional)'],
        ] as const
      ).map(([name, label]) => (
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
            textAlignVertical="top"
            value={field.value ?? ''}
          />
        )}
      />
      {mutation.isError ? (
        <Text style={styles.error}>{mutation.error.message}</Text>
      ) : null}
      <Button
        label="Desa canvis"
        loading={mutation.isPending}
        onPress={() =>
          void form.handleSubmit((input) => mutation.mutate(input))()
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing.lg },
  sectionLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
    marginTop: theme.spacing.sm,
  },
  error: { color: theme.colors.error },
});
