import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { theme } from '@/constants/theme';
import { useAuth } from '@/features/auth/AuthProvider';
import { auth } from '@/lib/firebase';

export default function AccountScreen() {
  const { session } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setIsSigningOut(true);
    try {
      await auth.signOut();
      router.replace('/(auth)/sign-in');
    } catch (error) {
      Alert.alert(
        'No s’ha pogut tancar la sessió',
        error instanceof Error ? error.message : 'Torna-ho a provar.',
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <Text style={styles.heading}>El teu compte</Text>
      <Card>
        <Text style={styles.label}>Sessió iniciada com</Text>
        <Text style={styles.email}>{session?.user.email}</Text>
      </Card>
      <Button
        label="Tanca la sessió"
        loading={isSigningOut}
        onPress={() => void signOut()}
        variant="secondary"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing.lg },
  heading: {
    color: theme.colors.text,
    fontSize: theme.typography.title,
    fontWeight: '700',
  },
  label: { color: theme.colors.textMuted, fontSize: theme.typography.caption },
  email: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    marginTop: theme.spacing.xs,
  },
});
