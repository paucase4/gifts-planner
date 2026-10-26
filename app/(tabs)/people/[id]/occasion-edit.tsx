import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { FeedbackState } from '@/components/ui/FeedbackState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import { fromDateKey, toDateKey } from '@/features/occasions/date-utils';
import {
  listPersonOccasions,
  updateOccasion,
} from '@/features/occasions/occasions-service';
import {
  occasionSchema,
  type OccasionInput,
} from '@/features/occasions/occasion-schema';
import { queryKeys } from '@/features/query/query-keys';
import type { OccasionRow } from '@/types/database';

export default function EditOccasionScreen() {
  const { id = '', occasionId = '' } = useLocalSearchParams<{
    id: string;
    occasionId: string;
  }>();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const occasionsQuery = useQuery({
    queryKey: queryKeys.occasions(userId, id),
    queryFn: () => listPersonOccasions(id),
    enabled: Boolean(userId && id),
  });

  if (occasionsQuery.isPending) {
    return (
      <Screen>
        <FeedbackState kind="loading" title="Carregant ocasió…" />
      </Screen>
    );
  }
  const occasion = occasionsQuery.data?.find((item) => item.id === occasionId);
  if (occasionsQuery.isError || !occasion) {
    return (
      <Screen>
        <FeedbackState
          kind="error"
          title="No s’ha pogut trobar l’ocasió"
          message={occasionsQuery.error?.message}
        />
      </Screen>
    );
  }

  return <EditOccasionForm occasion={occasion} personId={id} userId={userId} />;
}

function EditOccasionForm({
  occasion,
  personId,
  userId,
}: {
  occasion: OccasionRow;
  personId: string;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const fallbackDate = new Date();
  const storedDate = occasion.event_date
    ? fromDateKey(occasion.event_date)
    : fallbackDate;
  const initialDate =
    occasion.recurrence === 'once'
      ? storedDate
      : new Date(2028, (occasion.month ?? 1) - 1, occasion.day ?? 1);
  const form = useForm<OccasionInput>({
    resolver: zodResolver(occasionSchema),
    defaultValues: {
      title: occasion.title,
      recurrence: occasion.recurrence,
      event_date: occasion.event_date ?? toDateKey(initialDate),
      month: occasion.month,
      day: occasion.day,
      notes: occasion.notes ?? '',
    },
  });
  const recurrence = useWatch({ control: form.control, name: 'recurrence' });
  const eventDate =
    useWatch({ control: form.control, name: 'event_date' }) ??
    toDateKey(initialDate);
  const month =
    useWatch({ control: form.control, name: 'month' }) ??
    initialDate.getMonth() + 1;
  const day =
    useWatch({ control: form.control, name: 'day' }) ?? initialDate.getDate();
  const dateValue =
    recurrence === 'once'
      ? fromDateKey(eventDate)
      : new Date(
          2028,
          month - 1,
          Math.min(day, new Date(2028, month, 0).getDate()),
        );
  const mutation = useMutation({
    mutationFn: (input: OccasionInput) => updateOccasion(occasion.id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.occasions(userId, personId),
        }),
        queryClient.invalidateQueries({ queryKey: ['upcoming', userId] }),
      ]);
      router.replace(`/(tabs)/people/${personId}`);
    },
  });

  function updateDate(date: Date) {
    form.setValue('event_date', toDateKey(date), { shouldValidate: true });
    form.setValue('month', date.getMonth() + 1, { shouldValidate: true });
    form.setValue('day', date.getDate(), { shouldValidate: true });
  }

  return (
    <Screen contentContainerStyle={styles.content} keyboardAware>
      <Controller
        control={form.control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            autoCapitalize="sentences"
            error={fieldState.error?.message}
            label="Nom de l’ocasió"
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            value={field.value}
          />
        )}
      />
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Repetició</Text>
        <View style={styles.choices}>
          {(['yearly', 'once'] as const).map((value) => (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: recurrence === value }}
              key={value}
              onPress={() =>
                form.setValue('recurrence', value, { shouldValidate: true })
              }
              style={[
                styles.choice,
                recurrence === value && styles.choiceSelected,
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  recurrence === value && styles.choiceTextSelected,
                ]}
              >
                {value === 'yearly' ? 'Cada any' : 'Una vegada'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <DateField
        label="Data"
        value={dateValue}
        onChange={updateDate}
        showYear={recurrence === 'once'}
      />
      {form.formState.errors.event_date ? (
        <Text style={styles.error}>
          {form.formState.errors.event_date.message}
        </Text>
      ) : null}
      {form.formState.errors.day ? (
        <Text style={styles.error}>{form.formState.errors.day.message}</Text>
      ) : null}
      <Controller
        control={form.control}
        name="notes"
        render={({ field }) => (
          <TextField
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
  fieldGroup: { gap: theme.spacing.sm },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  choices: { flexDirection: 'row', gap: theme.spacing.sm },
  choice: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  choiceSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  choiceText: { color: theme.colors.textMuted, fontWeight: '600' },
  choiceTextSelected: { color: '#FFFFFF' },
  error: { color: theme.colors.error, lineHeight: 20 },
});
