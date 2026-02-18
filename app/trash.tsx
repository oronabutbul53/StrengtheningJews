import React from 'react';
import { View, Text, Pressable, FlatList, StyleSheet, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, TrashItem, Student, Teacher, AppEvent } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/FormElements';

export default function TrashScreen() {
  const insets = useSafeAreaInsets();
  const { trash, t, isRTL, language, restoreFromTrash, permanentDeleteFromTrash, emptyTrash } = useApp();

  const getInfo = (item: TrashItem) => {
    if (item.type === 'student') return { icon: 'person' as const, name: (item.data as Student).displayName };
    if (item.type === 'teacher') return { icon: 'school' as const, name: (item.data as Teacher).name };
    return { icon: 'event' as const, name: (item.data as AppEvent).name };
  };

  return (
    <View style={styles.container}>
      <PageHeader title={t('trashBin')} isRTL={isRTL} />
      {trash.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8, padding: 16 }}>
          <Button title={t('restoreAll')} onPress={() => { trash.forEach(item => restoreFromTrash(item.id)); }} variant="outline" size="small" style={{ flex: 1 }} />
          <Button title={t('emptyTrash')} onPress={() => {
            Alert.alert(t('confirmDelete'), '', [
              { text: t('cancel'), style: 'cancel' },
              { text: t('yes'), onPress: () => emptyTrash(), style: 'destructive' },
            ]);
          }} variant="danger" size="small" style={{ flex: 1 }} />
        </View>
      )}
      <FlatList
        data={trash}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        renderItem={({ item }) => {
          const info = getInfo(item);
          return (
            <View style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialIcons name={info.icon} size={20} color={theme.textSecondary} />
              <View style={{ flex: 1, marginHorizontal: 10 }}>
                <Text style={[styles.name, isRTL && { textAlign: 'right' }]}>{info.name}</Text>
                <Text style={[styles.type, isRTL && { textAlign: 'right' }]}>{t(item.type)}</Text>
              </View>
              <Pressable onPress={() => restoreFromTrash(item.id)} style={styles.action}>
                <MaterialIcons name="restore" size={18} color={theme.primary} />
              </Pressable>
              <Pressable onPress={() => {
                Alert.alert(t('permanentlyDelete'), '', [
                  { text: t('cancel'), style: 'cancel' },
                  { text: t('yes'), onPress: () => permanentDeleteFromTrash(item.id), style: 'destructive' },
                ]);
              }} style={styles.action}>
                <MaterialIcons name="delete-forever" size={18} color={theme.error} />
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: theme.border },
  name: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
  type: { fontSize: 11, color: theme.textSecondary, textTransform: 'uppercase', marginTop: 2 },
  action: { padding: 6 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: theme.textSecondary, fontSize: 15 },
});
