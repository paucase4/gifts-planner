import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FeedbackState } from '@/components/ui/FeedbackState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import { listPeople } from '@/features/people/people-service';
import { queryKeys } from '@/features/query/query-keys';

export default function PeopleListScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const [search, setSearch] = useState('');
  const peopleQuery = useQuery({
    queryKey: queryKeys.people(userId),
    queryFn: listPeople,
    enabled: Boolean(userId),
  });
  const filteredPeople = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('ca');
    return (peopleQuery.data ?? []).filter((person) =>
      person.name.toLocaleLowerCase('ca').includes(normalizedSearch),
    );
  }, [peopleQuery.data, search]);

  return (
    <Screen>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>EL TEU CERCLE</Text>
        <Text style={styles.title}>Persones importants</Text>
        <Text style={styles.description}>
          Desa les seves dates i guarda idees de regal per tenir-ho tot a mà.
        </Text>
      </View>

      <Button
        label="Afegeix persona"
        onPress={() => router.push('/(tabs)/people/new')}
      />

      {peopleQuery.data && peopleQuery.data.length > 0 ? (
        <TextField
          label="Cerca una persona"
          onChangeText={setSearch}
          placeholder="Escriu un nom"
          returnKeyType="search"
          value={search}
        />
      ) : null}

      {peopleQuery.isPending ? (
        <FeedbackState kind="loading" title="Carregant persones…" />
      ) : peopleQuery.isError ? (
        <FeedbackState
          kind="error"
          title="No s’han pogut carregar les persones"
          message={peopleQuery.error.message}
        />
      ) : peopleQuery.data.length === 0 ? (
        <FeedbackState
          kind="empty"
          title="Encara no hi ha ningú"
          message="Afegeix la primera persona per començar el teu calendari de regals."
        />
      ) : filteredPeople.length ? (
        <View style={styles.list}>
          {filteredPeople.map((person) => (
            <Pressable
              accessibilityRole="button"
              key={person.id}
              onPress={() => router.push(`/(tabs)/people/${person.id}`)}
            >
              <Card style={styles.personCard}>
                <View style={styles.initial}>
                  <Text style={styles.initialText}>
                    {person.name.trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.personCopy}>
                  <Text style={styles.personName}>{person.name}</Text>
                  {person.notes ? (
                    <Text numberOfLines={1} style={styles.personNotes}>
                      {person.notes}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.chevron}>›</Text>
              </Card>
            </Pressable>
          ))}
        </View>
      ) : (
        <FeedbackState
          kind="empty"
          title="No hi ha coincidències"
          message="Prova amb un altre nom."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
  },
  eyebrow: {
    color: theme.colors.accent,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.heading,
    fontWeight: '700',
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 23,
  },
  list: { gap: theme.spacing.md, marginTop: theme.spacing.xl },
  personCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.md,
    minHeight: 80,
  },
  initial: {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceAccent,
    borderRadius: theme.radius.pill,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  initialText: {
    color: theme.colors.primary,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
  },
  personCopy: { flex: 1, gap: 2 },
  personName: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
  },
  personNotes: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  chevron: { color: theme.colors.textMuted, fontSize: 26 },
});
