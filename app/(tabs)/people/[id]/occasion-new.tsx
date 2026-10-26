import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import { createOccasion } from '@/features/occasions/occasions-service';
import {
  occasionSchema,
  type OccasionInput,
} from '@/features/occasions/occasion-schema';
import { toDateKey } from '@/features/occasions/date-utils';
import { queryKeys } from '@/features/query/query-keys';

export default function NewOccasionScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const queryClient = useQueryClient();
  const today = new Date();
  const form = useForm<OccasionInput>({
    resolver: zodResolver(occasionSchema),
    defaultValues: {
      title: '',
      recurrence: 'yearly',
      month: today.getMonth() + 1,
      day: today.getDate(),
      event_date: toDateKey(today),
      notes: '',
    },
  });
  const recurrence = useWatch({ control: form.control, name: 'recurrence' });
  const month =
    useWatch({ control: form.control, name: 'month' }) ?? today.getMonth() + 1;
  const day =
    useWatch({ control: form.control, name: 'day' }) ?? today.getDate();
  const eventDate =
    useWatch({ control: form.control, name: 'event_date' }) ?? toDateKey(today);
  const dateValue =
    recurrence === 'once'
      ? new Date(
          Number(eventDate.slice(0, 4)),
          Number(eventDate.slice(5, 7)) - 1,
          Number(eventDate.slice(8, 10)),
        )
      : new Date(
          2028,
          month - 1,
          Math.min(day, new Date(2028, month, 0).getDate()),
        );
  const mutation = useMutation({
    mutationFn: (input: OccasionInput) => createOccasion(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.occasions(userId, id),
        }),
        queryClient.invalidateQueries({ queryKey: ['upcoming', userId] }),
      ]);
      router.replace(`/(tabs)/people/${id}`);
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
            label="Quina ocasió?"
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            placeholder="Aniversari, festa, graduació…"
            returnKeyType="next"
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
        render={({ field, fieldState }) => (
          <TextField
            error={fieldState.error?.message}
            label="Notes (opcional)"
            multiline
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            placeholder="Detalls per recordar"
            textAlignVertical="top"
            value={field.value ?? ''}
          />
        )}
      />
      {mutation.isError ? (
        <Text style={styles.error}>{mutation.error.message}</Text>
      ) : null}
      <Button
        label="Desa ocasió"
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
