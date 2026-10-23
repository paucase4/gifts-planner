import { Link, Redirect } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithCredential,
  updateProfile,
} from 'firebase/auth';
import * as WebBrowser from 'expo-web-browser';
import { useIdTokenAuthRequest } from 'expo-auth-session/providers/google';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { theme } from '@/constants/theme';
import { useAuth } from './AuthProvider';
import { auth, isFirebaseConfigured } from '@/lib/firebase';

WebBrowser.maybeCompleteAuthSession();

type AuthMode = 'sign-in' | 'sign-up';

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === 'sign-up';
  const { session } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [request, , promptAsync] = useIdTokenAuthRequest({
    webClientId:
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || 'not-configured',
    androidClientId:
      process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || 'not-configured',
    iosClientId:
      process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || 'not-configured',
    selectAccount: true,
  });

  const isGoogleConfigured = Boolean(
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID &&
      process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID &&
      process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  );

  if (session) {
    return <Redirect href="/(tabs)" />;
  }

  async function handleSubmit() {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isFirebaseConfigured) {
      setErrorMessage(
        'Falta configurar Firebase. Copia .env.example a .env i afegeix les dades del projecte.',
      );
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || password.length < 8) {
      setErrorMessage(
        'Escriu un email vàlid i una contrasenya de 8 caràcters o més.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignUp) {
        const credential = await createUserWithEmailAndPassword(
          auth,
          normalizedEmail,
          password,
        );
        if (displayName.trim()) {
          await updateProfile(credential.user, {
            displayName: displayName.trim(),
          });
        }
      } else {
        await signInWithEmailAndPassword(auth, normalizedEmail, password);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'No s’ha pogut completar l’operació. Torna-ho a provar.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isFirebaseConfigured || !isGoogleConfigured) {
      setErrorMessage(
        'Configura Firebase i els tres Google OAuth client IDs al fitxer .env.',
      );
      return;
    }

    if (!request) {
      setErrorMessage('La connexió amb Google encara no està preparada.');
      return;
    }

    setIsGoogleSubmitting(true);
    try {
      const result = await promptAsync();
      if (result.type !== 'success') {
        if (result.type !== 'cancel') {
          setErrorMessage('No s’ha pogut iniciar sessió amb Google.');
        }
        return;
      }

      const idToken = result.params?.id_token;
      if (!idToken) {
        throw new Error('Google no ha retornat un token d’identitat.');
      }

      await signInWithCredential(
        auth,
        GoogleAuthProvider.credential(idToken),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'No s’ha pogut completar l’inici de sessió amb Google.',
      );
    } finally {
      setIsGoogleSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardView}
    >
      <Screen contentContainerStyle={styles.container}>
        <Text style={styles.eyebrow}>OCASIONS I REGALS</Text>
        <Text style={styles.title}>
          {isSignUp ? 'Crea el teu compte' : 'Benvingut/da'}
        </Text>
        <Text style={styles.description}>
          Guarda les dates importants i les idees de regal en un sol lloc.
        </Text>

        {!isFirebaseConfigured && (
          <Card style={styles.notice}>
            <Text style={styles.noticeText}>
              Per activar el compte, configura les dades de Firebase al fitxer
              .env.
            </Text>
          </Card>
        )}

        {isSignUp && (
          <TextField
            autoCapitalize="words"
            autoComplete="name"
            label="Nom (opcional)"
            onChangeText={setDisplayName}
            placeholder="Com et podem dir?"
            returnKeyType="next"
            value={displayName}
          />
        )}
        <TextField
          autoCapitalize="none"
          autoComplete="email"
          label="Email"
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="nom@exemple.com"
          returnKeyType="next"
          textContentType="emailAddress"
          value={email}
        />
        <TextField
          autoCapitalize="none"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          label="Contrasenya"
          onChangeText={setPassword}
          onSubmitEditing={() => void handleSubmit()}
          placeholder="Mínim 8 caràcters"
          returnKeyType="go"
          secureTextEntry
          textContentType={isSignUp ? 'newPassword' : 'password'}
          value={password}
        />

        {errorMessage && <Text style={styles.error}>{errorMessage}</Text>}
        {successMessage && <Text style={styles.success}>{successMessage}</Text>}

        <Button
          label={isSignUp ? 'Crea el compte' : 'Inicia sessió'}
          loading={isSubmitting || isGoogleSubmitting}
          onPress={() => void handleSubmit()}
        />

        <Button
          label="Continua amb Google"
          loading={isGoogleSubmitting}
          disabled={isSubmitting}
          onPress={() => void handleGoogleSignIn()}
          variant="secondary"
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {isSignUp ? 'Ja tens compte?' : 'Encara no tens compte?'}
          </Text>
          <Link
            href={isSignUp ? '/(auth)/sign-in' : '/(auth)/sign-up'}
            style={styles.link}
          >
            {isSignUp ? ' Inicia sessió' : ' Registra’t'}
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: { flex: 1, backgroundColor: theme.colors.background },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.title,
    fontWeight: '700',
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 23,
    marginBottom: 8,
  },
  notice: {
    backgroundColor: theme.colors.warningBackground,
    borderColor: theme.colors.warningBorder,
  },
  noticeText: { color: theme.colors.warningText, lineHeight: 20 },
  error: { color: theme.colors.error, lineHeight: 20 },
  success: { color: theme.colors.success, lineHeight: 20 },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  footerText: { color: theme.colors.textMuted },
  link: { color: theme.colors.primary, fontWeight: '700' },
});
