import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FeedbackState } from '@/components/ui/FeedbackState';
import { Screen } from '@/components/ui/Screen';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  daysBetween,
  toDateKey,
  type OccasionOccurrence,
} from '@/features/occasions/date-utils';
import { listOccurrencesInRange } from '@/features/occasions/occasions-service';
import { queryKeys } from '@/features/query/query-keys';

type CalendarMode = 'upcoming' | 'month';

const weekdayLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Diss', 'Diu'];

function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat('ca-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

function formatDaysUntil(date: Date, today: Date): string {
  const remaining = daysBetween(today, date);
  if (remaining === 0) return 'Avui';
  if (remaining === 1) return 'Demà';
  return `D’aquí a ${remaining} dies`;
}

export default function CalendarScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const today = useMemo(() => new Date(), []);
  const todayStart = useMemo(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    [today],
  );
  const rangeStart = useMemo(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
    [today],
  );
  const rangeEnd = useMemo(
    () => new Date(today.getFullYear() + 1, today.getMonth() + 1, 0),
    [today],
  );
  const [mode, setMode] = useState<CalendarMode>('upcoming');
  const [displayedMonth, setDisplayedMonth] = useState(rangeStart);
  const [selectedDate, setSelectedDate] = useState(todayStart);
  const occurrencesQuery = useQuery({
    queryKey: queryKeys.upcoming(
      userId,
      toDateKey(rangeStart),
      toDateKey(rangeEnd),
    ),
    queryFn: () => listOccurrencesInRange(rangeStart, rangeEnd),
    enabled: Boolean(userId),
  });
  const occurrences = occurrencesQuery.data ?? [];
  const upcoming = occurrences
    .filter((item) => item.date >= todayStart)
    .slice(0, 10);
  const selectedKey = toDateKey(selectedDate);
  const selectedOccurrences = occurrences.filter(
    (item) => item.dateKey === selectedKey,
  );
  const monthTitle = new Intl.DateTimeFormat('ca-ES', {
    month: 'long',
    year: 'numeric',
  }).format(displayedMonth);
  const firstWeekday =
    (new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth(),
      1,
    ).getDay() +
      6) %
    7;
  const daysInMonth = new Date(
    displayedMonth.getFullYear(),
    displayedMonth.getMonth() + 1,
    0,
  ).getDate();
  const monthDays = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const currentMonthIndex =
    rangeStart.getFullYear() * 12 + rangeStart.getMonth();
  const displayedMonthIndex =
    displayedMonth.getFullYear() * 12 + displayedMonth.getMonth();
  const maxMonthIndex = rangeEnd.getFullYear() * 12 + rangeEnd.getMonth();

  function shiftMonth(amount: number) {
    const nextMonth = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() + amount,
      1,
    );
    setDisplayedMonth(nextMonth);
    setSelectedDate(nextMonth);
  }

  function openOccurrence(occurrence: OccasionOccurrence) {
    router.push(`/(tabs)/people/${occurrence.personId}`);
  }

  return (
    <Screen contentContainerStyle={styles.screenContent}>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>OCASIONS I REGALS</Text>
        <Text style={styles.title}>Que no se t’escapi cap data</Text>
        <Text style={styles.subtitle}>
          Aniversaris i moments importants, tot en un sol lloc.
        </Text>
      </View>

      <View style={styles.modeSwitch}>
        <ModeButton
          label="Properament"
          selected={mode === 'upcoming'}
          onPress={() => setMode('upcoming')}
        />
        <ModeButton
          label="Calendari"
          selected={mode === 'month'}
          onPress={() => setMode('month')}
        />
      </View>

      {occurrencesQuery.isPending ? (
        <FeedbackState kind="loading" title="Carregant les properes dates…" />
      ) : occurrencesQuery.isError ? (
        <FeedbackState
          kind="error"
          title="No s’han pogut carregar les dates"
          message={occurrencesQuery.error.message}
        />
      ) : mode === 'upcoming' ? (
        upcoming.length ? (
          <View style={styles.eventList}>
            {upcoming.map((occurrence) => (
              <EventCard
                key={occurrence.occurrenceId}
                occurrence={occurrence}
                today={todayStart}
                onPress={openOccurrence}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyBlock}>
            <FeedbackState
              kind="empty"
              title="El teu calendari és buit"
              message="Afegeix una persona i desa una data important per començar."
            />
            <Button
              label="Afegeix persona"
              onPress={() => router.push('/(tabs)/people/new')}
            />
          </View>
        )
      ) : (
        <View style={styles.calendar}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mes anterior"
              disabled={displayedMonthIndex <= currentMonthIndex}
              onPress={() => shiftMonth(-1)}
              style={styles.monthButton}
            >
              <Text
                style={[
                  styles.monthArrow,
                  displayedMonthIndex <= currentMonthIndex && styles.disabled,
                ]}
              >
                ‹
              </Text>
            </Pressable>
            <Text style={styles.monthTitle}>{monthTitle}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mes següent"
              disabled={displayedMonthIndex >= maxMonthIndex}
              onPress={() => shiftMonth(1)}
              style={styles.monthButton}
            >
              <Text
                style={[
                  styles.monthArrow,
                  displayedMonthIndex >= maxMonthIndex && styles.disabled,
                ]}
              >
                ›
              </Text>
            </Pressable>
          </View>
          <View style={styles.grid}>
            {weekdayLabels.map((weekday) => (
              <Text key={weekday} style={styles.weekday}>
                {weekday}
              </Text>
            ))}
            {monthDays.map((day, index) => {
              if (day === null)
                return <View key={`empty-${index}`} style={styles.dayCell} />;
              const date = new Date(
                displayedMonth.getFullYear(),
                displayedMonth.getMonth(),
                day,
              );
              const dateKey = toDateKey(date);
              const hasEvent = occurrences.some(
                (item) => item.dateKey === dateKey,
              );
              const isSelected = dateKey === selectedKey;
              const isToday = dateKey === toDateKey(todayStart);
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${day} ${monthTitle}${hasEvent ? ', té una ocasió' : ''}`}
                  key={dateKey}
                  onPress={() => setSelectedDate(date)}
                  style={[styles.dayCell, isSelected && styles.selectedDay]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isSelected && styles.selectedDayText,
                      isToday && styles.todayText,
                    ]}
                  >
                    {day}
                  </Text>
                  {hasEvent ? (
                    <View
                      style={[
                        styles.eventDot,
                        isSelected && styles.selectedEventDot,
                      ]}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.selectedDateTitle}>
            {formatEventDate(selectedDate)}
          </Text>
          {selectedOccurrences.length ? (
            <View style={styles.eventList}>
              {selectedOccurrences.map((occurrence) => (
                <EventCard
                  key={occurrence.occurrenceId}
                  occurrence={occurrence}
                  today={todayStart}
                  onPress={openOccurrence}
                />
              ))}
            </View>
          ) : (
            <Text style={styles.noEvents}>
              No hi ha cap ocasió en aquesta data.
            </Text>
          )}
        </View>
      )}
    </Screen>
  );
}

function ModeButton({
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
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.modeButton, selected && styles.modeButtonSelected]}
    >
      <Text
        style={[
          styles.modeButtonText,
          selected && styles.modeButtonTextSelected,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function EventCard({
  occurrence,
  today,
  onPress,
}: {
  occurrence: OccasionOccurrence;
  today: Date;
  onPress: (occurrence: OccasionOccurrence) => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={() => onPress(occurrence)}>
      <Card style={styles.eventCard}>
        <View style={styles.dateBadge}>
          <Text style={styles.dateDay}>{occurrence.date.getDate()}</Text>
          <Text style={styles.dateMonth}>
            {new Intl.DateTimeFormat('ca-ES', { month: 'short' }).format(
              occurrence.date,
            )}
          </Text>
        </View>
        <View style={styles.eventCopy}>
          <Text style={styles.eventName}>{occurrence.title}</Text>
          <Text style={styles.eventPerson}>{occurrence.personName}</Text>
          <Text style={styles.daysUntil}>
            {formatDaysUntil(occurrence.date, today)}
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screenContent: { gap: theme.spacing.lg },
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
    lineHeight: 36,
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 23,
  },
  modeSwitch: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.pill,
    flexDirection: 'row',
    padding: 4,
  },
  modeButton: {
    alignItems: 'center',
    borderRadius: theme.radius.pill,
    flex: 1,
    justifyContent: 'center',
    minHeight: 42,
  },
  modeButtonSelected: { backgroundColor: theme.colors.surface },
  modeButtonText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
  modeButtonTextSelected: { color: theme.colors.text, fontWeight: '700' },
  eventList: { gap: theme.spacing.md },
  emptyBlock: { gap: theme.spacing.lg },
  calendar: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: theme.spacing.lg,
    padding: theme.spacing.lg,
  },
  monthHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  monthButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  monthArrow: { color: theme.colors.primary, fontSize: 32, lineHeight: 36 },
  monthTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  disabled: { opacity: 0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    paddingVertical: theme.spacing.sm,
    textAlign: 'center',
    width: '14.2857%',
  },
  dayCell: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: '14.2857%',
  },
  selectedDay: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
  },
  dayText: { color: theme.colors.text, fontSize: theme.typography.caption },
  selectedDayText: { color: '#FFFFFF', fontWeight: '700' },
  todayText: { fontWeight: '700', textDecorationLine: 'underline' },
  eventDot: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.pill,
    height: 4,
    marginTop: 2,
    width: 4,
  },
  selectedEventDot: { backgroundColor: '#FFFFFF' },
  selectedDateTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  noEvents: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  eventCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.md,
    minHeight: 88,
  },
  dateBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceAccent,
    borderRadius: theme.radius.md,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  dateDay: {
    color: theme.colors.primary,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
  },
  dateMonth: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    textTransform: 'capitalize',
  },
  eventCopy: { flex: 1, gap: 2 },
  eventName: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
  },
  eventPerson: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  daysUntil: {
    color: theme.colors.accent,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
  chevron: { color: theme.colors.textMuted, fontSize: 26 },
});
