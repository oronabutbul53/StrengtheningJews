import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AlertProvider } from '@/template';
import { AppProvider, useApp } from '@/contexts/AppContext';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { theme } from '@/constants/theme';
import React from 'react';

function AppLoader({ children }: { children: React.ReactNode }) {
  const { loaded } = useApp();
  if (!loaded) {
    return (
      <View style={loaderStyles.container}>
        <Text style={loaderStyles.title}>StrengtheningJews</Text>
        <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 20 }} />
        <Text style={loaderStyles.sub}>Loading...</Text>
      </View>
    );
  }
  return <>{children}</>;
}

const loaderStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: theme.primary },
  sub: { fontSize: 14, color: theme.textSecondary, marginTop: 10 },
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AlertProvider>
        <SafeAreaProvider>
          <AppProvider>
            <AppLoader>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="student-form" />
                <Stack.Screen name="student-archive" />
                <Stack.Screen name="student-reorder" />
                <Stack.Screen name="student-attributes" />
                <Stack.Screen name="dynamic-links" />
                <Stack.Screen name="link-form" />
                <Stack.Screen name="event-form" />
                <Stack.Screen name="event-detail" />
                <Stack.Screen name="event-attendance" />
                <Stack.Screen name="event-history-detail" />
                <Stack.Screen name="event-history-edit" />
                <Stack.Screen name="event-seating" />
                <Stack.Screen name="teacher-form" />
                <Stack.Screen name="teacher-detail" />
                <Stack.Screen name="teacher-archive" />
                <Stack.Screen name="contact-picker" />
                <Stack.Screen name="select-list" />
                <Stack.Screen name="trash" />
                <Stack.Screen name="data-editor" />
                <Stack.Screen name="donor-form" />
                <Stack.Screen name="donor-detail" />
                <Stack.Screen name="pocket-form" />
                <Stack.Screen name="pocket-detail" />
                <Stack.Screen name="person-history" />
                <Stack.Screen name="share-history" />
                <Stack.Screen name="media-assign" />
                <Stack.Screen name="donation-message" />
                <Stack.Screen name="share-event" />
              </Stack>
            </AppLoader>
          </AppProvider>
        </SafeAreaProvider>
      </AlertProvider>
    </GestureHandlerRootView>
  );
}
