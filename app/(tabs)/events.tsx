import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { useRouter } from 'expo-router';

type SortMode = 'dateNew' | 'dateOld' | 'nameAZ' | 'nameZA';

export default function EventsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    events, eventHistory, t, isRTL, language,
    getStudentTableDisplayName, trashEvent,
  } = useApp();

  const [sortMode, setSortMode] = useState<SortMode>('dateNew');
  const [showSort, setShowSort] = useState(false);

  const sortedEvents = useMemo(() => {
    const list = [...events];
    switch (sortMode) {
      case 'nameAZ': return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'nameZA': return list.sort((a, b) => b.name.localeCompare(a.name));
      case 'dateOld': return list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      default: return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
  }, [events, sortMode]);

  const getEventHistoryForEvent = (eventId: string) => {
    return eventHistory.filter(eh => eh.eventId === eventId).sort((a, b) => new Date(b.confirmedAt).getTime() - new Date(a.confirmedAt).getTime());
  };

  const sortOptions: { mode: SortMode; label: string }[] = [
    { mode: 'dateNew', label: t('sortDateNew') },
    { mode: 'dateOld', label: t('sortDateOld') },
    { mode: 'nameAZ', label: t('sortNameAZ') },
    { mode: 'nameZA', label: t('sortNameZA') },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.headerTitle}>{t('events')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => setShowSort(!showSort)} style={styles.sortBtn}>
              <MaterialIcons name="sort" size={20} color={theme.primary} />
            </Pressable>
            <Pressable onPress={() => router.push('/event-form' as any)} style={styles.addBtn}>
              <MaterialIcons name="add" size={20} color="#FFF" />
              <Text style={styles.addBtnText}>{t('addEvent')}</Text>
            </Pressable>
          </View>
        </View>

        {showSort && (
          <View style={styles.sortDropdown}>
            {sortOptions.map(opt => (
              <Pressable key={opt.mode} style={[styles.sortOption, sortMode === opt.mode && styles.sortOptionActive]} onPress={() => { setSortMode(opt.mode); setShowSort(false); }}>
                <Text style={[styles.sortOptionText, sortMode === opt.mode && styles.sortOptionTextActive]}>{opt.label}</Text>
                {sortMode === opt.mode && <MaterialIcons name="check" size={18} color={theme.primary} />}
              </Pressable>
            ))}
          </View>
        )}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        >
          {sortedEvents.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="event" size={64} color={theme.border} />
              <Text style={styles.emptyText}>{t('noEvents')}</Text>
            </View>
          ) : (
            sortedEvents.map(event => {
              const history = getEventHistoryForEvent(event.id);
              return (
                <Pressable
                  key={event.id}
                  style={styles.eventCard}
                  onPress={() => router.push({ pathname: '/event-detail', params: { id: event.id } } as any)}
                >
                  <View style={[styles.eventCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.eventName, isRTL && { textAlign: 'right' }]}>{event.name}</Text>
                      <View style={[styles.eventMeta, isRTL && { flexDirection: 'row-reverse' }]}>
                        <MaterialIcons name="calendar-today" size={14} color={theme.textSecondary} />
                        <Text style={styles.eventMetaText}>{event.date}{event.time ? ` ${event.time}` : ''}</Text>
                        {event.recurring !== 'none' && (
                          <View style={styles.recurringBadge}>
                            <Text style={styles.recurringBadgeText}>{t(event.recurring)}</Text>
                          </View>
                        )}
                      </View>
                      {event.location && (
                        <View style={[styles.eventMeta, isRTL && { flexDirection: 'row-reverse' }]}>
                          <MaterialIcons name="location-on" size={14} color={theme.textSecondary} />
                          <Text style={styles.eventMetaText}>{event.location}</Text>
                        </View>
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/event-form', params: { id: event.id } } as any); }} hitSlop={8}>
                        <MaterialIcons name="edit" size={20} color={theme.primary} />
                      </Pressable>
                      <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/event-attendance', params: { id: event.id } } as any); }} hitSlop={8}>
                        <MaterialIcons name="fact-check" size={20} color={theme.success} />
                      </Pressable>
                      <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/event-seating', params: { id: event.id } } as any); }} hitSlop={8}>
                        <MaterialIcons name="event-seat" size={20} color={theme.warning} />
                      </Pressable>
                      <Pressable onPress={(e) => {
                        e.stopPropagation();
                        Alert.alert(t('confirmTrash'), '', [
                          { text: t('cancel'), style: 'cancel' },
                          { text: t('yes'), onPress: () => trashEvent(event.id), style: 'destructive' },
                        ]);
                      }} hitSlop={8}>
                        <MaterialIcons name="delete" size={20} color={theme.error} />
                      </Pressable>
                    </View>
                  </View>
                  <View style={[styles.eventStats, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.eventStat}>
                      <MaterialIcons name="people" size={16} color={theme.primary} />
                      <Text style={styles.eventStatText}>{event.studentIds.length} {t('studentsList')}</Text>
                    </View>
                    <View style={styles.eventStat}>
                      <MaterialIcons name="groups" size={16} color={theme.warning} />
                      <Text style={styles.eventStatText}>{event.groups.length} {t('groups')}</Text>
                    </View>
                    <View style={styles.eventStat}>
                      <MaterialIcons name="history" size={16} color={theme.success} />
                      <Text style={styles.eventStatText}>{history.length} {t('history')}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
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
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  addBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  sortBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  sortDropdown: { marginHorizontal: 16, marginBottom: 12, backgroundColor: theme.surface, borderRadius: 12, borderWidth: 1, borderColor: theme.border, overflow: 'hidden', ...theme.shadows.card },
  sortOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  sortOptionActive: { backgroundColor: theme.primary + '08' },
  sortOptionText: { fontSize: 14, color: theme.textPrimary },
  sortOptionTextActive: { color: theme.primary, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 16, color: theme.textSecondary },
  eventCard: { backgroundColor: theme.surface, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: theme.border, ...theme.shadows.card },
  eventCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  eventName: { fontSize: 17, fontWeight: '700', color: theme.textPrimary, marginBottom: 6 },
  eventMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  eventMetaText: { fontSize: 13, color: theme.textSecondary },
  recurringBadge: { backgroundColor: theme.primaryLight + '30', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  recurringBadgeText: { fontSize: 11, color: theme.primary, fontWeight: '600' },
  eventStats: { flexDirection: 'row', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.border },
  eventStat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  eventStatText: { fontSize: 12, color: theme.textSecondary },
});
