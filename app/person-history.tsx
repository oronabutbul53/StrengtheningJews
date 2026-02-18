import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function PersonHistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; type: string }>();
  const { t, isRTL, getStudentDisplayName, getTeacherName, getStudentHistory, getTeacherHistory } = useApp();

  const isTeacher = params.type === 'teacher';
  const personName = isTeacher ? getTeacherName(params.id) : getStudentDisplayName(params.id);
  const history = isTeacher ? getTeacherHistory(params.id) : getStudentHistory(params.id);

  return (
    <View style={styles.container}>
      <PageHeader title={`${t('history')} - ${personName}`} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        {history.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons name="history" size={64} color={theme.border} />
            <Text style={styles.emptyText}>{t('noData')}</Text>
          </View>
        ) : history.map(eh => {
          const attendedCount = eh.attendance.filter(a => a.attended).length;
          const totalCount = eh.attendance.length;
          const studentAttendance = !isTeacher ? eh.attendance.find(a => a.studentId === params.id) : null;
          return (
            <Pressable key={eh.id} style={styles.card} onPress={() => router.push({ pathname: '/event-history-detail', params: { id: eh.id } } as any)}>
              <View style={[styles.cardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.eventName, isRTL && { textAlign: 'right' }]}>{eh.eventName}</Text>
                  <View style={[styles.metaRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <MaterialIcons name="calendar-today" size={14} color={theme.textSecondary} />
                    <Text style={styles.metaText}>{eh.date}{eh.time ? ` ${eh.time}` : ''}</Text>
                  </View>
                  {eh.location ? (
                    <View style={[styles.metaRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <MaterialIcons name="location-on" size={14} color={theme.textSecondary} />
                      <Text style={styles.metaText}>{eh.location}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.countText}>{attendedCount}/{totalCount}</Text>
                  <Text style={styles.countLabel}>{t('attended')}</Text>
                  {studentAttendance ? (
                    <View style={[styles.badge, { backgroundColor: studentAttendance.attended ? theme.success + '20' : theme.error + '20', marginTop: 4 }]}>
                      <MaterialIcons name={studentAttendance.attended ? 'check' : 'close'} size={12} color={studentAttendance.attended ? theme.success : theme.error} />
                      <Text style={[styles.badgeText, { color: studentAttendance.attended ? theme.success : theme.error }]}>
                        {studentAttendance.attended ? t('attended') : t('absent')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 16, color: theme.textSecondary },
  card: { backgroundColor: theme.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  eventName: { fontSize: 16, fontWeight: '700', color: theme.textPrimary, marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  metaText: { fontSize: 13, color: theme.textSecondary },
  countText: { fontSize: 16, fontWeight: '700', color: theme.primary },
  countLabel: { fontSize: 10, color: theme.textSecondary, textTransform: 'uppercase' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '600' },
});
