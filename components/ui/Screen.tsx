import type { PropsWithChildren } from 'react';
import {
  KeyboardAwareScrollView,
  KeyboardToolbar,
} from 'react-native-keyboard-controller';
import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '@/constants/theme';

type ScreenProps = PropsWithChildren<{
  contentContainerStyle?: StyleProp<ViewStyle>;
  keyboardAware?: boolean;
  scroll?: boolean;
}>;

export function Screen({
  children,
  contentContainerStyle,
  keyboardAware = false,
  scroll = true,
}: ScreenProps) {
  return (
    <SafeAreaView
      edges={['top', 'right', 'bottom', 'left']}
      style={styles.safeArea}
    >
      {scroll && keyboardAware ? (
        <>
          <KeyboardAwareScrollView
            bottomOffset={theme.spacing.lg}
            contentContainerStyle={[styles.content, contentContainerStyle]}
            keyboardDismissMode="none"
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </KeyboardAwareScrollView>
          <KeyboardToolbar
            theme={{
              light: {
                primary: theme.colors.primary,
                disabled: theme.colors.textMuted,
                background: theme.colors.surface,
                ripple: theme.colors.surfaceMuted,
              },
              dark: {
                primary: theme.colors.primary,
                disabled: theme.colors.textMuted,
                background: theme.colors.surface,
                ripple: theme.colors.surfaceMuted,
              },
            }}
          />
        </>
      ) : scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentContainerStyle]}
          keyboardDismissMode="none"
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, contentContainerStyle]}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: theme.colors.background, flex: 1 },
  content: {
    flexGrow: 1,
    gap: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
  },
  fill: { flex: 1 },
});
