import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { FeedbackState } from '@/components/ui/FeedbackState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import { listPersonOccasions } from '@/features/occasions/occasions-service';
import { createGiftIdea, updateGiftIdea } from '@/features/gifts/gifts-service';
import {
  giftIdeaSchema,
  type GiftIdeaInput,
} from '@/features/gifts/gift-schema';
import { queryKeys } from '@/features/query/query-keys';
import type {
  GiftCategory,
  GiftIdeaRow,
  GiftPriority,
  GiftStatus,
} from '@/types/database';

type GiftIdeaFormScreenProps = {
  personId: string;
  initialOccasionId?: string;
  giftIdea?: GiftIdeaRow;
};

const priorities: { value: GiftPriority; label: string }[] = [
  { value: 'low', label: 'Baixa' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'Alta' },
];

const statuses: { value: GiftStatus; label: string }[] = [
  { value: 'idea', label: 'Idea' },
  { value: 'planned', label: 'Planificat' },
  { value: 'purchased', label: 'Comprat' },
  { value: 'booked', label: 'Reservat' },
  { value: 'prepared', label: 'Preparat' },
  { value: 'given', label: 'Regalat' },
  { value: 'completed', label: 'Completat' },
  { value: 'discarded', label: 'Descartat' },
];
const categories: { value: GiftCategory; label: string }[] = [
  { value: 'product', label: 'Producte' },
  { value: 'travel', label: 'Viatge' },
  { value: 'experience', label: 'Experiència' },
  { value: 'meal', label: 'Menjar o sortida' },
  { value: 'service', label: 'Servei' },
  { value: 'handmade', label: 'Fet a mà' },
  { value: 'time', label: 'Temps junts' },
  { value: 'other', label: 'Altre' },
];

export function GiftIdeaFormScreen({
  personId,
  initialOccasionId,
  giftIdea,
}: GiftIdeaFormScreenProps) {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const queryClient = useQueryClient();
  const [occasionId, setOccasionId] = useState(
    initialOccasionId ?? giftIdea?.occasion_id ?? '',
  );
  const form = useForm<GiftIdeaInput>({
    resolver: zodResolver(giftIdeaSchema),
    defaultValues: giftIdea
      ? {
          title: giftIdea.title,
          category: giftIdea.category ?? null,
          notes: giftIdea.notes ?? '',
          product_url: giftIdea.product_url ?? '',
          estimated_price: giftIdea.estimated_price,
          currency: giftIdea.currency,
          priority: giftIdea.priority,
          status: giftIdea.status,
        }
      : {
          title: '',
          category: null,
          notes: '',
          product_url: '',
          estimated_price: null,
          currency: null,
          priority: 'normal',
          status: 'idea',
        },
  });
  const occasionsQuery = useQuery({
    queryKey: queryKeys.occasions(userId, personId),
    queryFn: () => listPersonOccasions(personId),
    enabled: Boolean(userId && personId),
  });
  const mutation = useMutation({
    mutationFn: (input: GiftIdeaInput) =>
      giftIdea
        ? updateGiftIdea(giftIdea.id, input, occasionId || undefined)
        : createGiftIdea(personId, input, occasionId || undefined),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.gifts(userId, personId),
      });
      router.replace(`/(tabs)/people/${personId}`);
    },
  });
  const estimate = useWatch({ control: form.control, name: 'estimated_price' });
  const priority = useWatch({
    control: form.control,
    name: 'priority',
    defaultValue: 'normal',
  });
  const category = useWatch({
    control: form.control,
    name: 'category',
    defaultValue: null,
  });
  const status = useWatch({
    control: form.control,
    name: 'status',
    defaultValue: 'idea',
  });

  return (
    <Screen contentContainerStyle={styles.content} keyboardAware>
      <Controller
        control={form.control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            autoCapitalize="sentences"
            error={fieldState.error?.message}
            label="Idea de regal"
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            placeholder="Per exemple, un llibre de receptes"
            value={field.value}
          />
        )}
      />
      <ChoiceGroup
        label="Tipus (opcional)"
        options={categories}
        value={category as GiftCategory}
        onChange={(value) =>
          form.setValue('category', value, { shouldValidate: true })
        }
      />
      <Controller
        control={form.control}
        name="notes"
        render={({ field, fieldState }) => (
          <TextField
            error={fieldState.error?.message}
            label="Detalls (opcional)"
            multiline
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            placeholder="Mida, color, per què li agradaria…"
            textAlignVertical="top"
            value={field.value ?? ''}
          />
        )}
      />
      <Controller
        control={form.control}
        name="product_url"
        render={({ field, fieldState }) => (
          <TextField
            autoCapitalize="none"
            autoComplete="url"
            error={fieldState.error?.message}
            keyboardType="url"
            label="Enllaç a producte o botiga (opcional)"
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            placeholder="https://…"
            value={field.value ?? ''}
          />
        )}
      />
      <Controller
        control={form.control}
        name="estimated_price"
        render={({ field, fieldState }) => (
          <TextField
            error={fieldState.error?.message}
            keyboardType="decimal-pad"
            label="Preu aproximat (opcional)"
            onBlur={field.onBlur}
            onChangeText={(text) => {
              const normalized = text.trim().replace(',', '.');
              const value = normalized ? Number(normalized) : null;
              field.onChange(Number.isFinite(value) ? value : null);
              if (value != null && !form.getValues('currency')) {
                form.setValue('currency', 'EUR');
              }
              if (value == null) form.setValue('currency', null);
            }}
            placeholder="0,00"
            value={field.value == null ? '' : String(field.value)}
          />
        )}
      />
      {estimate != null ? (
        <Controller
          control={form.control}
          name="currency"
          render={({ field, fieldState }) => (
            <TextField
              autoCapitalize="characters"
              error={fieldState.error?.message}
              label="Moneda (codi ISO)"
              maxLength={3}
              onBlur={field.onBlur}
              onChangeText={(value) => field.onChange(value.toUpperCase())}
              placeholder="EUR"
              value={field.value ?? 'EUR'}
            />
          )}
        />
      ) : null}

      <ChoiceGroup
        label="Prioritat"
        options={priorities}
        value={priority}
        onChange={(value) =>
          form.setValue('priority', value, { shouldValidate: true })
        }
      />
      <ChoiceGroup
        label="Estat"
        options={statuses}
        value={status}
        onChange={(value) =>
          form.setValue('status', value, { shouldValidate: true })
        }
      />

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Ocasió associada (opcional)</Text>
        {occasionsQuery.isPending ? (
          <FeedbackState kind="loading" title="Carregant ocasions…" />
        ) : (
          <View style={styles.choices}>
            <Choice
              label="Cap ocasió"
              selected={!occasionId}
              onPress={() => setOccasionId('')}
            />
            {occasionsQuery.data?.map((occasion) => (
              <Choice
                key={occasion.id}
                label={occasion.title}
                selected={occasionId === occasion.id}
                onPress={() => setOccasionId(occasion.id)}
              />
            ))}
          </View>
        )}
      </View>

      {mutation.isError ? (
        <Text style={styles.error}>{mutation.error.message}</Text>
      ) : null}
      <Button
        label={giftIdea ? 'Desa canvis' : 'Desa idea'}
        loading={mutation.isPending}
        onPress={() =>
          void form.handleSubmit((input) => mutation.mutate(input))()
        }
      />
    </Screen>
  );
}

function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((option) => (
          <Choice
            key={option.value}
            label={option.label}
            selected={option.value === value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>
        {label}
      </Text>
    </Pressable>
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
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  choice: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  choiceSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  choiceText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
  choiceTextSelected: { color: '#FFFFFF' },
  error: { color: theme.colors.error, lineHeight: 20 },
});
