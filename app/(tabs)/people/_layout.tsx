import { Stack } from 'expo-router';

import { theme } from '@/constants/theme';

export default function PeopleLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: theme.colors.primary,
        headerStyle: { backgroundColor: theme.colors.background },
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Persones' }} />
      <Stack.Screen name="new" options={{ title: 'Afegeix persona' }} />
      <Stack.Screen name="[id]" options={{ title: 'Persona' }} />
      <Stack.Screen name="[id]/edit" options={{ title: 'Edita persona' }} />
      <Stack.Screen
        name="[id]/occasion-new"
        options={{ title: 'Afegeix ocasió' }}
      />
      <Stack.Screen
        name="[id]/occasion-edit"
        options={{ title: 'Edita ocasió' }}
      />
      <Stack.Screen
        name="[id]/gift-new"
        options={{ title: 'Afegeix idea de regal' }}
      />
      <Stack.Screen
        name="[id]/gift-edit"
        options={{ title: 'Edita idea de regal' }}
      />
    </Stack>
  );
}
