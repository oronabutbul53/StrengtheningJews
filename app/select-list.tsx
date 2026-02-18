import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, FlatList, StyleSheet, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function SelectListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode: string; selectedId?: string; selectedIds?: string; excludeId?: string; multi?: string; eventId?: string }>();
  const { students, teachers, events, t, isRTL, language } = useApp();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>(
    params.selectedIds ? JSON.parse(params.selectedIds) : params.selectedId ? [params.selectedId] : []
  );
  const multi = params.multi === 'true';

  const items = useMemo(() => {
    let list: { id: string; label: string; photo?: string }[] = [];
    if (params.mode === 'student' || params.mode === 'event-student') {
      list = students
        .filter(s => !s.archived && s.id !== params.excludeId)
        .map(s => ({ id: s.id, label: s.tableDisplayName || s.displayName, photo: s.photo }));
    } else if (params.mode === 'teacher') {
      list = teachers
        .filter(tc => !tc.archived && tc.id !== params.excludeId)
        .map(tc => ({ id: tc.id, label: tc.name, photo: tc.photo && tc.photo.trim() ? tc.photo : undefined }));
    } else if (params.mode === 'event') {
      list = events.map(e => ({ id: e.id, label: e.name }));
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(i => i.label.toLowerCase().includes(q));
    }
    return list;
  }, [params.mode, students, teachers, events, search, params.excludeId]);

  const toggleItem = (id: string) => {
    if (multi) {
      setSelected(prev => prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]);
    } else {
      (global as any).__selectedListResult = [id];
      router.back();
    }
  };

  const handleDone = () => {
    (global as any).__selectedListResult = selected;
    router.back();
  };

  const handleCreateStudent = () => {
    (global as any).__selectListCreateMode = params.mode;
    router.push('/student-form' as any);
  };

  const handleCreateTeacher = () => {
    (global as any).__selectListCreateMode = params.mode;
    router.push('/teacher-form' as any);
  };

  return (
    <View style={styles.container}>
      <PageHeader
        title={params.mode === 'student' || params.mode === 'event-student' ? t('selectStudents') : params.mode === 'teacher' ? t('selectTeacher') : t('selectEvent')}
        isRTL={isRTL}
        rightAction={multi ? (
          <Pressable onPress={handleDone} style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>{t('done')} ({selected.length})</Text>
          </Pressable>
        ) : undefined}
      />
      <View style={styles.searchBar}>
        <MaterialIcons name="search" size={20} color={theme.textSecondary} />
        <TextInput
          style={[styles.searchInput, isRTL && { textAlign: 'right' }]}
          value={search}
          onChangeText={setSearch}
          placeholder={t('search')}
          placeholderTextColor={theme.textSecondary}
        />
      </View>
      {/* Create new button */}
      {(params.mode === 'student' || params.mode === 'event-student') ? (
        <Pressable style={styles.createBtn} onPress={handleCreateStudent}>
          <MaterialIcons name="add-circle" size={20} color={theme.primary} />
          <Text style={styles.createBtnText}>{t('createNew')} {t('student')}</Text>
        </Pressable>
      ) : params.mode === 'teacher' ? (
        <Pressable style={styles.createBtn} onPress={handleCreateTeacher}>
          <MaterialIcons name="add-circle" size={20} color={theme.primary} />
          <Text style={styles.createBtnText}>{t('createNew')} {t('teacher')}</Text>
        </Pressable>
      ) : null}
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        renderItem={({ item }) => {
          const isSelected = selected.includes(item.id);
          return (
            <Pressable style={[styles.row, isRTL && { flexDirection: 'row-reverse' }, isSelected && styles.rowSelected]} onPress={() => toggleItem(item.id)}>
              {item.photo ? (
                <Image source={{ uri: item.photo }} style={styles.rowAvatar} contentFit="cover" />
              ) : (params.mode === 'student' || params.mode === 'event-student' || params.mode === 'teacher') ? (
                <View style={[styles.rowAvatar, styles.rowAvatarPlaceholder]}>
                  <Text style={styles.rowAvatarText}>{item.label[0]?.toUpperCase()}</Text>
                </View>
              ) : null}
              <Text style={[styles.rowText, isRTL && { textAlign: 'right' }]}>{item.label}</Text>
              {isSelected ? <MaterialIcons name="check-circle" size={22} color={theme.primary} /> : multi ? <MaterialIcons name="radio-button-unchecked" size={22} color={theme.border} /> : null}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={{ paddingTop: 40, alignItems: 'center' }}>
            <Text style={{ color: theme.textSecondary }}>{t('noData')}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  searchBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 12, paddingHorizontal: 12, height: 42, backgroundColor: theme.backgroundSecondary, borderRadius: 10 },
  searchInput: { flex: 1, fontSize: 15, marginLeft: 8, color: theme.textPrimary },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 8, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: theme.primary + '10', borderRadius: 10 },
  createBtnText: { fontSize: 14, fontWeight: '600', color: theme.primary },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border, gap: 10 },
  rowSelected: { backgroundColor: 'rgba(59,130,246,0.05)' },
  rowText: { fontSize: 15, color: theme.textPrimary, flex: 1 },
  rowAvatar: { width: 36, height: 36, borderRadius: 18 },
  rowAvatarPlaceholder: { backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  rowAvatarText: { fontSize: 14, fontWeight: '700', color: '#FFF' },
  doneBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: theme.primary },
  doneBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
});
