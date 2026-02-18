import React, { useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function EventDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { events, eventHistory, t, isRTL, language, getStudentTableDisplayName, getTeacherName, trashEvent } = useApp();

  const event = events.find(e => e.id === params.id);
  const history = eventHistory.filter(eh => eh.eventId === params.id).sort((a, b) => new Date(b.confirmedAt).getTime() - new Date(a.confirmedAt).getTime());

  // Calculate which students are in groups and which are ungrouped
  const groupedStudentIds = useMemo(() => {
    if (!event) return new Set<string>();
    const ids = new Set<string>();
    event.groups.forEach(g => g.studentIds.forEach(sid => ids.add(sid)));
    return ids;
  }, [event]);

  const ungroupedStudentIds = useMemo(() => {
    if (!event) return [];
    return event.studentIds.filter(sid => !groupedStudentIds.has(sid));
  }, [event, groupedStudentIds]);

  if (!event) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('eventDetail')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <PageHeader
        title={event.name}
        isRTL={isRTL}
        rightAction={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => router.push({ pathname: '/event-form', params: { id: event.id } } as any)} hitSlop={8}>
              <MaterialIcons name="edit" size={22} color={theme.primary} />
            </Pressable>
            <Pressable onPress={() => router.push({ pathname: '/event-attendance', params: { id: event.id } } as any)} hitSlop={8}>
              <MaterialIcons name="fact-check" size={22} color={theme.success} />
            </Pressable>
            <Pressable onPress={() => router.push({ pathname: '/event-seating', params: { id: event.id } } as any)} hitSlop={8}>
              <MaterialIcons name="event-seat" size={22} color={theme.warning} />
            </Pressable>
          </View>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        {/* Info */}
        <View style={styles.infoCard}>
          <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialIcons name="calendar-today" size={18} color={theme.textSecondary} />
            <Text style={styles.infoText}>{event.date}{event.time ? ` ${event.time}` : ''}</Text>
          </View>
          {event.location ? (
            <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialIcons name="location-on" size={18} color={theme.textSecondary} />
              <Text style={styles.infoText}>{event.location}</Text>
            </View>
          ) : null}
          <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialIcons name="repeat" size={18} color={theme.textSecondary} />
            <Text style={styles.infoText}>{t(event.recurring === 'none' ? 'oneTime' : event.recurring)}</Text>
          </View>
          {event.managerId ? (
            <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialIcons name="person" size={18} color={theme.textSecondary} />
              <Text style={styles.infoText}>{t('eventManager')}: {getTeacherName(event.managerId)}</Text>
            </View>
          ) : null}
          <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialIcons name="people" size={18} color={theme.textSecondary} />
            <Text style={styles.infoText}>{event.studentIds.length} {t('studentsList')}</Text>
          </View>
        </View>

        {/* Groups - show students inside their groups */}
        {event.groups.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('groups')}</Text>
            {event.groups.map((g, idx) => (
              <View key={g.id} style={styles.groupCard}>
                <View style={[styles.groupTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <MaterialIcons name="school" size={18} color={theme.primary} />
                  <Text style={styles.groupTitle}>
                    {g.teacherId ? getTeacherName(g.teacherId) : (language === 'he' ? '\u05E7\u05D1\u05D5\u05E6\u05D4' : 'Group')} ({g.studentIds.length})
                  </Text>
                </View>
                {g.studentIds.map(sid => (
                  <Text key={sid} style={[styles.groupStudent, isRTL && { textAlign: 'right' }]}>{'\u2022'} {getStudentTableDisplayName(sid)}</Text>
                ))}
              </View>
            ))}
          </>
        ) : null}

        {/* Ungrouped students - only show those NOT in any group */}
        {ungroupedStudentIds.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, { marginTop: event.groups.length > 0 ? 8 : 0 }, isRTL && { textAlign: 'right' }]}>
              {language === 'he' ? '\u05EA\u05DC\u05DE\u05D9\u05D3\u05D9\u05DD \u05DC\u05DC\u05D0 \u05E7\u05D1\u05D5\u05E6\u05D4' : 'Ungrouped Students'} ({ungroupedStudentIds.length})
            </Text>
            {ungroupedStudentIds.map(sid => (
              <View key={sid} style={[styles.listRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={styles.listRowText}>{getStudentTableDisplayName(sid)}</Text>
              </View>
            ))}
          </>
        ) : null}

        {/* History */}
        <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('history')}</Text>
        {history.length === 0 ? (
          <Text style={styles.emptyText}>{t('noData')}</Text>
        ) : (
          history.map(h => (
            <Pressable key={h.id} style={styles.historyCard} onPress={() => router.push({ pathname: '/event-history-detail', params: { id: h.id } } as any)}>
              <View style={[styles.historyHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={styles.historyDate}>{h.date}{h.time ? ` ${h.time}` : ''}</Text>
                <Text style={styles.historyCount}>{h.attendance.filter(a => a.attended).length}/{h.attendance.length} {t('attended')}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => router.push({ pathname: '/event-history-edit', params: { id: h.id } } as any)} hitSlop={8}>
                  <MaterialIcons name="edit" size={16} color={theme.primary} />
                </Pressable>
                <MaterialIcons name="chevron-right" size={18} color={theme.textSecondary} />
              </View>
            </Pressable>
          ))
        )}

        <Pressable onPress={() => {
          Alert.alert(t('confirmTrash'), '', [
            { text: t('cancel'), style: 'cancel' },
            { text: t('yes'), onPress: () => { trashEvent(event.id); router.back(); }, style: 'destructive' },
          ]);
        }} style={styles.deleteBtn}>
          <MaterialIcons name="delete" size={18} color={theme.error} />
          <Text style={styles.deleteBtnText}>{t('moveToTrash')}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 8 },
  infoCard: { backgroundColor: theme.surface, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  infoText: { fontSize: 15, color: theme.textPrimary },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  listRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
  listRowText: { fontSize: 14, color: theme.textPrimary },
  groupCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 10, padding: 12, marginBottom: 8 },
  groupTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  groupTitle: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
  groupStudent: { fontSize: 13, color: theme.textSecondary, marginLeft: 10, marginBottom: 2 },
  historyCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.backgroundSecondary, borderRadius: 10, padding: 12, marginBottom: 8 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  historyDate: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
  historyCount: { fontSize: 12, color: theme.success, fontWeight: '600' },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, marginTop: 20, borderTopWidth: 1, borderTopColor: theme.border },
  deleteBtnText: { fontSize: 15, color: theme.error, fontWeight: '600' },
});
