import { forwardRef, type ComponentRef } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { theme } from '@/constants/theme';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
};

export const TextField = forwardRef<ComponentRef<typeof TextInput>, TextFieldProps>(
  function TextField({ label, error, ...inputProps }, ref) {
    const isMultiline = Boolean(inputProps.multiline);
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={theme.colors.textMuted}
          ref={ref}
          selectionColor={theme.colors.primary}
          style={[
            styles.input,
            isMultiline && styles.multiline,
            error ? styles.inputError : undefined,
          ]}
          {...inputProps}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: { gap: theme.spacing.xs },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.label,
    fontWeight: '700',
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    minHeight: 48,
    paddingHorizontal: theme.spacing.lg,
  },
  inputError: { borderColor: theme.colors.error },
  multiline: { minHeight: 104, paddingTop: theme.spacing.md },
  error: { color: theme.colors.error, fontSize: theme.typography.caption },
});
