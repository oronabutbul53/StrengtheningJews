import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { theme } from '@/constants/theme';

interface PageHeaderProps {
  title: string;
  isRTL?: boolean;
  rightAction?: React.ReactNode;
}

export function PageHeader({ title, isRTL, rightAction }: PageHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
        <MaterialIcons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={24} color={theme.textPrimary} />
      </Pressable>
      <Text style={[styles.title, isRTL && { textAlign: 'right' }]} numberOfLines={1}>{title}</Text>
      {rightAction ? rightAction : <View style={{ width: 40 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    backgroundColor: theme.background,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: theme.textPrimary, textAlign: 'center' },
});
