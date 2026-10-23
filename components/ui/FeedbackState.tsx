import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { theme } from '@/constants/theme';

type FeedbackStateProps = {
  kind: 'loading' | 'empty' | 'error';
  title: string;
  message?: string;
};

export function FeedbackState({ kind, title, message }: FeedbackStateProps) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.container}>
      {kind === 'loading' ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : null}
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.xl,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
  },
  message: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
});
