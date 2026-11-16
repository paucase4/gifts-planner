import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useCallback, useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FeedbackState } from '@/components/ui/FeedbackState';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  listPersonOccasions,
  deleteOccasion,
} from '@/features/occasions/occasions-service';
import {
  listPersonGiftIdeas,
  deleteGiftIdea,
  updateGiftStatus,
} from '@/features/gifts/gifts-service';
import { getPerson, deletePerson } from '@/features/people/people-service';
import { fromDateKey } from '@/features/occasions/date-utils';
import { queryKeys } from '@/features/query/query-keys';
import type { GiftStatus, OccasionRow } from '@/types/database';

const statusLabels: Record<GiftStatus, string> = {
  idea: 'Idea',
  planned: 'Planificat',
  purchased: 'Comprat',
  booked: 'Reservat',
  prepared: 'Preparat',
  given: 'Regalat',
  completed: 'Completat',
  discarded: 'Descartat',
};

function occasionDateLabel(occasion: OccasionRow): string {
  if (occasion.recurrence === 'once' && occasion.event_date) {
    return new Intl.DateTimeFormat('ca-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(fromDateKey(occasion.event_date));
  }

  if (occasion.month && occasion.day) {
    return new Intl.DateTimeFormat('ca-ES', {
      day: 'numeric',
      month: 'long',
    }).format(new Date(2020, occasion.month - 1, occasion.day));
  }
  return 'Data pendent';
}

export default function PersonDetailScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const queryClient = useQueryClient();
  const [giftStatusFilter, setGiftStatusFilter] = useState<GiftStatus | 'all'>(
    'all',
  );
  const [giftOccasionFilter, setGiftOccasionFilter] = useState('all');
  const personQuery = useQuery({
    queryKey: queryKeys.person(userId, id),
    queryFn: () => getPerson(id),
    enabled: Boolean(userId && id),
  });
  const occasionsQuery = useQuery({
    queryKey: queryKeys.occasions(userId, id),
    queryFn: () => listPersonOccasions(id),
    enabled: Boolean(userId && id),
  });
  const giftsQuery = useQuery({
    queryKey: queryKeys.gifts(userId, id),
    queryFn: () => listPersonGiftIdeas(id),
    enabled: Boolean(userId && id),
  });
  useFocusEffect(
    useCallback(() => {
      if (!userId || !id) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.occasions(userId, id),
      });
    }, [id, queryClient, userId]),
  );
  const removePerson = useMutation({
    mutationFn: () => deletePerson(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.people(userId),
      });
      router.replace('/(tabs)/people');
    },
  });
  const removeOccasion = useMutation({
    mutationFn: deleteOccasion,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.occasions(userId, id),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.gifts(userId, id),
        }),
      ]);
    },
  });
  const changeGiftStatus = useMutation({
    mutationFn: ({ giftId, status }: { giftId: string; status: GiftStatus }) =>
      updateGiftStatus(giftId, status),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.gifts(userId, id) }),
  });
  const removeGift = useMutation({
    mutationFn: deleteGiftIdea,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.gifts(userId, id) }),
  });
  const visibleGifts = useMemo(
    () =>
      (giftsQuery.data ?? [])
        .filter(
          (gift) =>
            giftStatusFilter === 'all' || gift.status === giftStatusFilter,
        )
        .filter(
          (gift) =>
            giftOccasionFilter === 'all' ||
            (giftOccasionFilter === 'none'
              ? gift.occasion_id === null
              : gift.occasion_id === giftOccasionFilter),
        )
        .sort(
          (left, right) =>
            ['low', 'normal', 'high'].indexOf(right.priority) -
            ['low', 'normal', 'high'].indexOf(left.priority),
        ),
    [giftsQuery.data, giftOccasionFilter, giftStatusFilter],
  );

  function confirmDeletePerson() {
    Alert.alert(
      'Esborrar persona?',
      'També se suprimiran les seves ocasions i idees de regal. Aquesta acció no es pot desfer.',
      [
        { text: 'Cancel·la', style: 'cancel' },
        {
          text: 'Esborra',
          style: 'destructive',
          onPress: () => removePerson.mutate(),
        },
      ],
    );
  }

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

  const person = personQuery.data;
  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.heading}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {person.name.trim().charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.title}>{person.name}</Text>
        {person.notes ? <Text style={styles.notes}>{person.notes}</Text> : null}
        {person.likes || person.dislikes || person.needs || person.mentioned ? (
          <View style={styles.hints}>
            {person.likes ? (
              <Hint label="Li agrada" value={person.likes} />
            ) : null}
            {person.dislikes ? (
              <Hint label="Prefereix evitar" value={person.dislikes} />
            ) : null}
            {person.needs ? (
              <Hint label="Necessita" value={person.needs} />
            ) : null}
            {person.mentioned ? (
              <Hint label="Ho ha mencionat" value={person.mentioned} />
            ) : null}
          </View>
        ) : null}
        <View style={styles.headingActions}>
          <Button
            label="Edita persona"
            onPress={() => router.push(`/(tabs)/people/${id}/edit`)}
            variant="secondary"
          />
          <Pressable accessibilityRole="button" onPress={confirmDeletePerson}>
            <Text style={styles.deleteLink}>Esborra</Text>
          </Pressable>
        </View>
      </View>

      <SectionHeader
        title="Ocasions"
        actionLabel="+ Afegeix"
        onAction={() => router.push(`/(tabs)/people/${id}/occasion-new`)}
      />
      {occasionsQuery.isPending ? (
        <FeedbackState kind="loading" title="Carregant ocasions…" />
      ) : occasionsQuery.data?.length ? (
        occasionsQuery.data.map((occasion) => (
          <Card key={occasion.id} style={styles.itemCard}>
            <View style={styles.itemCopy}>
              <Text style={styles.itemTitle}>{occasion.title}</Text>
              <Text style={styles.itemSubtext}>
                {occasionDateLabel(occasion)}
                {occasion.recurrence === 'yearly' ? ' · cada any' : ''}
              </Text>
            </View>
            <View style={styles.itemActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    `/(tabs)/people/${id}/gift-new?occasionId=${occasion.id}`,
                  )
                }
              >
                <Text style={styles.actionLink}>+ Regal</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    `/(tabs)/people/${id}/occasion-edit?occasionId=${occasion.id}`,
                  )
                }
              >
                <Text style={styles.editLink}>Edita</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  Alert.alert(
                    'Esborrar ocasió?',
                    'Les idees de regal es conservaran.',
                    [
                      { text: 'Cancel·la', style: 'cancel' },
                      {
                        text: 'Esborra',
                        style: 'destructive',
                        onPress: () => removeOccasion.mutate(occasion.id),
                      },
                    ],
                  )
                }
              >
                <Text style={styles.deleteLink}>Esborra</Text>
              </Pressable>
            </View>
          </Card>
        ))
      ) : (
        <FeedbackState
          kind="empty"
          title="Encara no hi ha ocasions"
          message="Afegeix un aniversari o una altra data especial."
        />
      )}

      <SectionHeader
        title="Idees de regal"
        actionLabel="+ Afegeix"
        onAction={() => router.push(`/(tabs)/people/${id}/gift-new`)}
      />
      <Text style={styles.filterLabel}>Filtra per estat</Text>
      <View style={styles.filters}>
        {(
          [
            'all',
            'idea',
            'planned',
            'purchased',
            'booked',
            'prepared',
            'given',
            'completed',
            'discarded',
          ] as const
        ).map((status) => (
          <FilterChip
            key={status}
            label={status === 'all' ? 'Tots' : statusLabels[status]}
            selected={giftStatusFilter === status}
            onPress={() => setGiftStatusFilter(status)}
          />
        ))}
      </View>
      {occasionsQuery.data && occasionsQuery.data.length > 0 ? (
        <>
          <Text style={styles.filterLabel}>Filtra per ocasió</Text>
          <ScrollView
            horizontal
            contentContainerStyle={styles.filters}
            showsHorizontalScrollIndicator={false}
          >
            <FilterChip
              label="Totes"
              selected={giftOccasionFilter === 'all'}
              onPress={() => setGiftOccasionFilter('all')}
            />
            <FilterChip
              label="Sense ocasió"
              selected={giftOccasionFilter === 'none'}
              onPress={() => setGiftOccasionFilter('none')}
            />
            {occasionsQuery.data.map((occasion) => (
              <FilterChip
                key={occasion.id}
                label={occasion.title}
                selected={giftOccasionFilter === occasion.id}
                onPress={() => setGiftOccasionFilter(occasion.id)}
              />
            ))}
          </ScrollView>
        </>
      ) : null}
      {giftsQuery.isPending ? (
        <FeedbackState kind="loading" title="Carregant idees…" />
      ) : giftsQuery.data?.length ? (
        visibleGifts.length ? (
          visibleGifts.map((gift) => {
            const nextStatus: GiftStatus =
              gift.status === 'idea'
                ? 'planned'
                : gift.status === 'planned'
                  ? 'purchased'
                  : gift.status === 'purchased'
                    ? 'given'
                    : gift.status === 'booked'
                      ? 'completed'
                      : gift.status === 'prepared'
                        ? 'completed'
                        : 'completed';
            const nextStatusLabel =
              gift.status === 'idea'
                ? 'Planifica'
                : gift.status === 'planned'
                  ? 'Marca comprat'
                  : gift.status === 'purchased'
                    ? 'Marca regalat'
                    : gift.status === 'given' || gift.status === 'completed'
                      ? 'Completat ✓'
                      : gift.status === 'discarded'
                        ? 'Recupera idea'
                        : 'Marca completat';

            return (
              <Card key={gift.id} style={styles.giftCard}>
                <View style={styles.sectionHeading}>
                  <Text style={styles.itemTitle}>{gift.title}</Text>
                  <Text style={styles.status}>{statusLabels[gift.status]}</Text>
                </View>
                {gift.notes ? (
                  <Text style={styles.itemSubtext}>{gift.notes}</Text>
                ) : null}
                {gift.category ? (
                  <Text style={styles.category}>
                    {categoryLabels[gift.category]}
                  </Text>
                ) : null}
                {gift.estimated_price != null ? (
                  <Text style={styles.itemSubtext}>
                    {new Intl.NumberFormat('ca-ES', {
                      style: 'currency',
                      currency: gift.currency || 'EUR',
                    }).format(gift.estimated_price)}
                  </Text>
                ) : null}
                <View style={styles.itemActions}>
                  {gift.product_url ? (
                    <Pressable
                      accessibilityRole="link"
                      onPress={() => {
                        const productUrl = gift.product_url;
                        if (productUrl && /^https?:\/\//i.test(productUrl)) {
                          void Linking.openURL(productUrl).catch(() =>
                            Alert.alert('No s’ha pogut obrir l’enllaç.'),
                          );
                        }
                      }}
                    >
                      <Text style={styles.actionLink}>Obre l’enllaç</Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    disabled={gift.status === 'given'}
                    onPress={() =>
                      changeGiftStatus.mutate({
                        giftId: gift.id,
                        status:
                          gift.status === 'discarded' ? 'idea' : nextStatus,
                      })
                    }
                  >
                    <Text
                      style={[
                        styles.editLink,
                        gift.status === 'given' && styles.muted,
                      ]}
                    >
                      {nextStatusLabel}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push(
                        `/(tabs)/people/${id}/gift-edit?giftId=${gift.id}`,
                      )
                    }
                  >
                    <Text style={styles.editLink}>Edita</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      Alert.alert(
                        'Esborrar idea?',
                        'Aquesta acció no es pot desfer.',
                        [
                          { text: 'Cancel·la', style: 'cancel' },
                          {
                            text: 'Esborra',
                            style: 'destructive',
                            onPress: () => removeGift.mutate(gift.id),
                          },
                        ],
                      )
                    }
                  >
                    <Text style={styles.deleteLink}>Esborra</Text>
                  </Pressable>
                </View>
              </Card>
            );
          })
        ) : (
          <FeedbackState
            kind="empty"
            title="No hi ha idees amb aquests filtres"
            message="Canvia els filtres per veure altres idees de regal."
          />
        )
      ) : (
        <FeedbackState
          kind="empty"
          title="Encara no hi ha idees"
          message="Desa una idea de regal ara i la trobaràs aquí quan la necessitis."
        />
      )}
      {personQuery.isError || occasionsQuery.isError || giftsQuery.isError ? (
        <Text style={styles.error}>
          Hi ha dades que no s’han pogut carregar. Torna-ho a provar.
        </Text>
      ) : null}
    </Screen>
  );
}

function FilterChip({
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
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.filterChip, selected && styles.filterChipSelected]}
    >
      <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Hint({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.hint}>
      <Text style={styles.hintLabel}>{label}</Text>
      <Text style={styles.hintValue}>{value}</Text>
    </View>
  );
}

const categoryLabels = {
  product: 'Producte',
  travel: 'Viatge',
  experience: 'Experiència',
  meal: 'Menjar o sortida',
  service: 'Servei',
  handmade: 'Fet a mà',
  time: 'Temps junts',
  other: 'Altre',
} as const;

const styles = StyleSheet.create({
  content: { gap: theme.spacing.md },
  heading: {
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surfaceAccent,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.pill,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
  avatarText: { color: theme.colors.primary, fontSize: 30, fontWeight: '700' },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.heading,
    fontWeight: '700',
  },
  notes: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
  hints: {
    alignSelf: 'stretch',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  hint: { gap: 2 },
  hintLabel: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  hintValue: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.bodySmall,
    textAlign: 'center',
  },
  headingActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.lg,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.lg,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
  },
  filterLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
    marginBottom: -theme.spacing.sm,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  filterChip: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    minHeight: 40,
    paddingVertical: theme.spacing.sm,
  },
  filterChipSelected: { backgroundColor: theme.colors.primary },
  filterText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  filterTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  actionLink: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  editLink: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  deleteLink: {
    color: theme.colors.error,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  itemCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  itemCopy: { flex: 1, gap: theme.spacing.xs },
  itemTitle: {
    color: theme.colors.text,
    flexShrink: 1,
    fontSize: theme.typography.body,
    fontWeight: '700',
  },
  itemSubtext: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 18,
  },
  itemActions: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  giftCard: { gap: theme.spacing.md },
  status: {
    color: theme.colors.accent,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  category: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
  muted: { opacity: 0.65 },
  error: { color: theme.colors.error },
});
