import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '@/constants/theme';

type DateFieldProps = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  showYear?: boolean;
};

export function DateField({
  label,
  value,
  onChange,
  showYear = true,
}: DateFieldProps) {
  const [isPickerVisible, setIsPickerVisible] = useState(false);

  function handleChange(_event: DateTimePickerEvent, selectedDate?: Date) {
    if (selectedDate) onChange(selectedDate);
    if (Platform.OS !== 'ios') setIsPickerVisible(false);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setIsPickerVisible(true)}
        style={styles.valueButton}
      >
        <Text style={styles.valueText}>
          {new Intl.DateTimeFormat('ca-ES', {
            day: 'numeric',
            month: 'long',
            ...(showYear ? { year: 'numeric' as const } : {}),
          }).format(value)}
        </Text>
        <Text style={styles.changeText}>Canvia</Text>
      </Pressable>
      {isPickerVisible && Platform.OS === 'ios' ? (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            display="spinner"
            locale="ca-ES"
            mode="date"
            onChange={handleChange}
            value={value}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsPickerVisible(false)}
            style={styles.doneButton}
          >
            <Text style={styles.doneText}>Fet</Text>
          </Pressable>
        </View>
      ) : null}
      {isPickerVisible && Platform.OS === 'android' ? (
        <DateTimePicker mode="date" onChange={handleChange} value={value} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: theme.spacing.sm },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  valueButton: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: theme.spacing.lg,
  },
  valueText: { color: theme.colors.text, fontSize: theme.typography.body },
  changeText: { color: theme.colors.primary, fontWeight: '700' },
  pickerContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    padding: theme.spacing.sm,
  },
  doneButton: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    minHeight: 44,
    padding: theme.spacing.md,
  },
  doneText: { color: theme.colors.primary, fontWeight: '700' },
});
