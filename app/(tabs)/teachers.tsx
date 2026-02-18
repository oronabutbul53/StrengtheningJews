import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput, Linking } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useApp, Teacher } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { useRouter } from 'expo-router';

type SortMode = 'nameAZ' | 'nameZA' | 'eventsCount' | 'dateNew' | 'dateOld';

export default function TeachersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { teachers, t, isRTL, language, archiveTeacher, trashTeacher, getTeacherStats, getTeacherHistory } = useApp();

  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('nameAZ');
  const [showSort, setShowSort] = useState(false);

  const activeTeachers = useMemo(() => {
    let list = teachers.filter(tc => !tc.archived);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(tc => tc.name.toLowerCase().includes(q) || (tc.phoneNumber && tc.phoneNumber.includes(q)));
    }
    switch (sortMode) {
      case 'nameZA': return [...list].sort((a, b) => b.name.localeCompare(a.name));
      case 'eventsCount': return [...list].sort((a, b) => getTeacherStats(b.id).eventsCount - getTeacherStats(a.id).eventsCount);
      case 'dateNew': return [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case 'dateOld': return [...list].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      default: return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
  }, [teachers, sortMode, search]);

  const callPhone = (phone: string) => Linking.openURL(`tel:${phone}`).catch(() => {});
  const sendSMS = (phone: string) => Linking.openURL(`sms:${phone}`).catch(() => {});
  const openWhatsapp = (phone: string) => { Linking.openURL(`https://wa.me/${phone.replace(/[^0-9+]/g, '')}`).catch(() => {}); };

  const sortOptions: { mode: SortMode; label: string }[] = [
    { mode: 'nameAZ', label: t('sortNameAZ') },
    { mode: 'nameZA', label: t('sortNameZA') },
    { mode: 'eventsCount', label: t('sortEventsCount') },
    { mode: 'dateNew', label: t('sortDateNew') },
    { mode: 'dateOld', label: t('sortDateOld') },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.headerTitle}>{t('teachers')}</Text>
          <View style={[{ flexDirection: 'row', gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Pressable onPress={() => setShowSort(!showSort)} style={styles.sortBtn}>
              <MaterialIcons name="sort" size={20} color={theme.primary} />
            </Pressable>
            <Pressable onPress={() => router.push('/teacher-archive' as any)} style={styles.iconBtn}>
              <MaterialIcons name="archive" size={22} color={theme.textSecondary} />
            </Pressable>
            <Pressable onPress={() => router.push('/teacher-form' as any)} style={styles.addBtn}>
              <MaterialIcons name="add" size={20} color="#FFF" />
              <Text style={styles.addBtnText}>{t('addTeacher')}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.searchWrapper}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color={theme.textSecondary} />
            <TextInput style={[styles.searchInput, isRTL && { textAlign: 'right' }]} value={search} onChangeText={setSearch} placeholder={t('search')} placeholderTextColor={theme.textSecondary} />
            {search !== '' ? <Pressable onPress={() => setSearch('')}><MaterialIcons name="close" size={18} color={theme.textSecondary} /></Pressable> : null}
          </View>
        </View>

        {showSort ? (
          <View style={styles.sortDropdown}>
            {sortOptions.map(opt => (
              <Pressable key={opt.mode} style={[styles.sortOption, sortMode === opt.mode && styles.sortOptionActive]} onPress={() => { setSortMode(opt.mode); setShowSort(false); }}>
                <Text style={[styles.sortOptionText, sortMode === opt.mode && styles.sortOptionTextActive]}>{opt.label}</Text>
                {sortMode === opt.mode ? <MaterialIcons name="check" size={18} color={theme.primary} /> : null}
              </Pressable>
            ))}
          </View>
        ) : null}

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }} showsVerticalScrollIndicator={false}>
          {activeTeachers.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="school" size={64} color={theme.border} />
              <Text style={styles.emptyText}>{search ? (language === 'he' ? 'לא נמצאו תוצאות' : 'No results found') : t('noTeachers')}</Text>
            </View>
          ) : activeTeachers.map(tc => {
            const stats = getTeacherStats(tc.id);
            const lastHistory = getTeacherHistory(tc.id);
            const lastEvent = lastHistory.length > 0 ? lastHistory[0] : null;
            return (
              <Pressable key={tc.id} style={styles.teacherCard} onPress={() => router.push({ pathname: '/teacher-detail', params: { id: tc.id } } as any)}>
                <View style={[styles.teacherMain, isRTL && { flexDirection: 'row-reverse' }]}>
                  {tc.photo && tc.photo.trim() ? (
                    <Image source={{ uri: tc.photo }} style={styles.avatar} contentFit="cover" />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <Text style={styles.avatarText}>{tc.name[0]?.toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.teacherName, isRTL && { textAlign: 'right' }]}>{tc.name}</Text>
                    {tc.phoneNumber ? <Text style={[styles.teacherPhone, isRTL && { textAlign: 'right' }]}>{tc.phoneNumber}</Text> : null}
                    <Text style={[styles.teacherStat, isRTL && { textAlign: 'right' }]}>{stats.eventsCount} {t('eventsAttended')}</Text>
                    {lastEvent ? (
                      <Text style={[styles.lastEventText, isRTL && { textAlign: 'right' }]}>
                        {t('lastEvent')}: {lastEvent.eventName} ({lastEvent.date})
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    {tc.phoneNumber ? (
                      <>
                        <Pressable onPress={() => callPhone(tc.phoneNumber!)} style={styles.contactBtn}>
                          <MaterialIcons name="call" size={18} color={theme.success} />
                        </Pressable>
                        <Pressable onPress={() => sendSMS(tc.phoneNumber!)} style={styles.contactBtn}>
                          <MaterialIcons name="message" size={18} color={theme.primary} />
                        </Pressable>
                        {tc.hasWhatsapp ? (
                          <Pressable onPress={() => openWhatsapp(tc.phoneNumber!)} style={[styles.contactBtn, { backgroundColor: '#25D36620' }]}>
                            <MaterialIcons name="chat" size={18} color="#25D366" />
                          </Pressable>
                        ) : null}
                      </>
                    ) : null}
                  </View>
                </View>
                <View style={[styles.teacherActions, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Pressable onPress={() => router.push({ pathname: '/teacher-form', params: { id: tc.id } } as any)} style={styles.actionChip}>
                    <MaterialIcons name="edit" size={14} color={theme.primary} />
                    <Text style={styles.actionChipText}>{t('edit')}</Text>
                  </Pressable>
                  <Pressable onPress={() => router.push({ pathname: '/person-history', params: { id: tc.id, type: 'teacher' } } as any)} style={styles.actionChip}>
                    <MaterialIcons name="history" size={14} color={theme.info || '#2196F3'} />
                    <Text style={[styles.actionChipText, { color: theme.info || '#2196F3' }]}>{t('history')}</Text>
                  </Pressable>
                  <Pressable onPress={() => archiveTeacher(tc.id)} style={styles.actionChip}>
                    <MaterialIcons name="archive" size={14} color={theme.warning} />
                    <Text style={[styles.actionChipText, { color: theme.warning }]}>{t('archive')}</Text>
                  </Pressable>
                  <Pressable onPress={() => {
                    Alert.alert(t('confirmTrash'), '', [
                      { text: t('cancel'), style: 'cancel' },
                      { text: t('yes'), onPress: () => trashTeacher(tc.id), style: 'destructive' },
                    ]);
                  }} style={styles.actionChip}>
                    <MaterialIcons name="delete" size={14} color={theme.error} />
                    <Text style={[styles.actionChipText, { color: theme.error }]}>{t('delete')}</Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.background },
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: theme.textPrimary },
  iconBtn: { padding: 6, borderRadius: 8, backgroundColor: theme.backgroundSecondary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  addBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  sortBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  searchWrapper: { paddingHorizontal: 16, marginBottom: 12 },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 40, backgroundColor: theme.backgroundSecondary, borderRadius: 10 },
  searchInput: { flex: 1, fontSize: 14, marginLeft: 8, color: theme.textPrimary },
  sortDropdown: { marginHorizontal: 16, marginBottom: 12, backgroundColor: theme.surface, borderRadius: 12, borderWidth: 1, borderColor: theme.border, overflow: 'hidden', ...theme.shadows.card },
  sortOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  sortOptionActive: { backgroundColor: theme.primary + '08' },
  sortOptionText: { fontSize: 14, color: theme.textPrimary },
  sortOptionTextActive: { color: theme.primary, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 16, color: theme.textSecondary },
  teacherCard: { backgroundColor: theme.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.border, ...theme.shadows.card },
  teacherMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: { backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  teacherName: { fontSize: 16, fontWeight: '600', color: theme.textPrimary },
  teacherPhone: { fontSize: 13, color: theme.textSecondary, marginTop: 2 },
  teacherStat: { fontSize: 12, color: theme.primary, marginTop: 2, fontWeight: '500' },
  lastEventText: { fontSize: 11, color: theme.textSecondary, marginTop: 2, fontStyle: 'italic' },
  contactBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  teacherActions: { flexDirection: 'row', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.border },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, backgroundColor: theme.backgroundSecondary },
  actionChipText: { fontSize: 12, fontWeight: '600', color: theme.primary },
});
