import React, { useMemo } from 'react';
import { View, Text, Pressable, FlatList, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useRouter } from 'expo-router';

export default function StudentArchiveScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { students, t, isRTL, unarchiveStudent } = useApp();
  const archivedStudents = useMemo(() => students.filter(s => s.archived), [students]);

  return (
    <View style={styles.container}>
      <PageHeader title={t('archivedStudents')} isRTL={isRTL} />
      <FlatList
        data={archivedStudents}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        renderItem={({ item }) => (
          <View style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.name, { flex: 1 }, isRTL && { textAlign: 'right' }]}>{item.displayName}</Text>
            <Pressable onPress={() => unarchiveStudent(item.id)} style={styles.actionBtn}>
              <MaterialIcons name="unarchive" size={18} color={theme.primary} />
              <Text style={styles.actionText}>{t('unarchive')}</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  name: { fontSize: 15, color: theme.textPrimary },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 13, color: theme.primary, fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: theme.textSecondary, fontSize: 15 },
});
