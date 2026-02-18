import React, { useMemo, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useApp, Student } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';

export default function StudentReorderScreen() {
  const { students, studentOrder, t, isRTL, language, updateStudentOrder } = useApp();

  const activeStudents = useMemo(() => {
    const active = students.filter(s => !s.archived);
    if (studentOrder.length > 0) {
      return active.sort((a, b) => {
        const ai = studentOrder.indexOf(a.id);
        const bi = studentOrder.indexOf(b.id);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });
    }
    return active;
  }, [students, studentOrder]);

  const renderDragItem = useCallback(({ item, drag, isActive }: RenderItemParams<Student>) => (
    <ScaleDecorator>
      <Pressable
        onLongPress={drag}
        disabled={isActive}
        style={[styles.dragItem, isActive && styles.dragItemActive, isRTL && { flexDirection: 'row-reverse' }]}
      >
        <MaterialIcons name="drag-handle" size={24} color={theme.textSecondary} />
        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          {item.photo ? (
            <Image source={{ uri: item.photo }} style={{ width: 36, height: 36, borderRadius: 18 }} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.displayName[0]?.toUpperCase()}</Text>
            </View>
          )}
          <Text style={[styles.dragItemText, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
            {item.tableDisplayName || item.displayName}
          </Text>
        </View>
      </Pressable>
    </ScaleDecorator>
  ), [isRTL]);

  return (
    <View style={styles.container}>
      <PageHeader title={t('reorder')} isRTL={isRTL} />
      <Text style={[styles.hint, isRTL && { textAlign: 'right' }]}>
        {language === 'he' ? 'לחץ לחיצה ארוכה וגרור לשינוי סדר' : 'Long press and drag to reorder'}
      </Text>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <DraggableFlatList
          data={activeStudents}
          onDragEnd={({ data }) => updateStudentOrder(data.map(s => s.id))}
          keyExtractor={item => item.id}
          renderItem={renderDragItem}
        />
      </GestureHandlerRootView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  hint: { fontSize: 13, color: theme.textSecondary, paddingHorizontal: 20, paddingVertical: 12, fontStyle: 'italic' },
  dragItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: theme.border },
  dragItemActive: { backgroundColor: '#EFF6FF', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4 },
  dragItemText: { fontSize: 16, fontWeight: '500', color: theme.textPrimary, flex: 1 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 13, fontWeight: '700', color: '#FFF' },
});
