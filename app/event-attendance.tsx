import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, EventAttendance, EventGroup, TeacherConfirmation } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function EventAttendanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { events, t, isRTL, language, getStudentTableDisplayName, getTeacherName, confirmEventAttendance } = useApp();

  const event = events.find(e => e.id === params.id);
  const [attendanceList, setAttendanceList] = useState<EventAttendance[]>([]);
  const [attendanceGroups, setAttendanceGroups] = useState<EventGroup[]>([]);
  const [teacherRatings, setTeacherRatings] = useState<Record<string, number>>({});
  const [teacherConfirmations, setTeacherConfirmations] = useState<TeacherConfirmation[]>([]);

  useEffect(() => {
    if (event) {
      setAttendanceList(event.studentIds.map(sid => ({ studentId: sid, attended: true, status: 'attended' as const })));
      setAttendanceGroups(event.groups.length > 0 ? event.groups : event.managerId ? [{
        id: Date.now().toString(36), teacherId: event.managerId, studentIds: event.studentIds,
      }] : []);
      setTeacherRatings(event.teacherRatings || {});
      // Init teacher confirmations
      const allTeacherIds = [...new Set([
        ...event.groups.map(g => g.teacherId).filter(Boolean),
        ...(event.managerId ? [event.managerId] : []),
      ])];
      setTeacherConfirmations(
        event.teacherConfirmations ||
        allTeacherIds.map(tid => ({ teacherId: tid, status: 'unknown' as const }))
      );
    }
  }, [event?.id]);

  if (!event) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('attendance')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const handleConfirm = () => {
    confirmEventAttendance(event.id, attendanceList, attendanceGroups, teacherRatings, undefined, teacherConfirmations);
    Alert.alert(t('confirm'), t('eventHistory'));
    router.back();
  };

  const cycleAttendance = (studentId: string) => {
    setAttendanceList(prev => prev.map(a => {
      if (a.studentId !== studentId) return a;
      if (a.status === 'attended' || (a.attended && !a.status)) return { ...a, attended: false, status: 'absent' as const };
      if (a.status === 'absent') return { ...a, attended: false, status: 'unknown' as const };
      return { ...a, attended: true, status: 'attended' as const };
    }));
  };

  const cycleTeacherStatus = (teacherId: string) => {
    setTeacherConfirmations(prev => prev.map(tc => {
      if (tc.teacherId !== teacherId) return tc;
      if (tc.status === 'unknown') return { ...tc, status: 'confirmed' };
      if (tc.status === 'confirmed') return { ...tc, status: 'declined' };
      return { ...tc, status: 'unknown' };
    }));
  };

  const getStatusIcon = (att: EventAttendance) => {
    if (att.status === 'unknown') return { icon: 'help' as const, color: theme.warning };
    if (att.attended || att.status === 'attended') return { icon: 'check-circle' as const, color: theme.success };
    return { icon: 'cancel' as const, color: theme.error };
  };

  const getTeacherStatusIcon = (tid: string) => {
    const tc = teacherConfirmations.find(c => c.teacherId === tid);
    if (!tc || tc.status === 'unknown') return { icon: 'help' as const, color: theme.warning };
    if (tc.status === 'confirmed') return { icon: 'check-circle' as const, color: theme.success };
    return { icon: 'cancel' as const, color: theme.error };
  };

  const teacherIds = [...new Set([
    ...attendanceGroups.map(g => g.teacherId).filter(Boolean),
    ...(event.managerId ? [event.managerId] : []),
  ])];

  return (
    <View style={styles.container}>
      <PageHeader title={`${t('attendance')} - ${event.name}`} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        {/* Teacher Confirmations */}
        {teacherIds.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('teacherStatus')}</Text>
            <Text style={styles.hintText}>{language === 'he' ? '\u05DC\u05D7\u05E5 \u05DC\u05E9\u05D9\u05E0\u05D5\u05D9 \u05E1\u05D8\u05D8\u05D5\u05E1' : 'Tap to cycle status'}</Text>
            {teacherIds.map(tid => {
              const { icon, color } = getTeacherStatusIcon(tid);
              return (
                <Pressable key={tid} style={[styles.attendanceRow, isRTL && { flexDirection: 'row-reverse' }]} onPress={() => cycleTeacherStatus(tid)}>
                  <Text style={styles.attendanceName}>{getTeacherName(tid)}</Text>
                  <MaterialIcons name={icon} size={24} color={color} />
                </Pressable>
              );
            })}
          </>
        ) : null}

        {/* Student Attendance */}
        <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('attendance')}</Text>
        <Text style={styles.hintText}>{language === 'he' ? '\u05DC\u05D7\u05E5: \u05D4\u05D2\u05D9\u05E2 \u2192 \u05DC\u05D0 \u05D4\u05D2\u05D9\u05E2 \u2192 \u05DC\u05D0 \u05D9\u05D3\u05D5\u05E2' : 'Tap: Attended \u2192 Absent \u2192 Unknown'}</Text>
        {attendanceList.map(att => {
          const { icon, color } = getStatusIcon(att);
          return (
            <Pressable
              key={att.studentId}
              style={[styles.attendanceRow, isRTL && { flexDirection: 'row-reverse' }]}
              onPress={() => cycleAttendance(att.studentId)}
            >
              <Text style={[styles.attendanceName, att.status === 'absent' && styles.absentText, att.status === 'unknown' && { color: theme.warning }]}>
                {getStudentTableDisplayName(att.studentId)}
              </Text>
              <MaterialIcons name={icon} size={24} color={color} />
            </Pressable>
          );
        })}

        {/* Groups */}
        <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('groups')}</Text>
        {attendanceGroups.map((g) => (
          <View key={g.id} style={styles.groupCard}>
            <Text style={styles.groupTitle}>{t('teacher')}: {g.teacherId ? getTeacherName(g.teacherId) : '\u2014'}</Text>
            {g.studentIds.map(sid => (
              <Text key={sid} style={styles.groupStudent}>{'\u2022'} {getStudentTableDisplayName(sid)}</Text>
            ))}
          </View>
        ))}

        {/* Teacher Ratings */}
        {teacherIds.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('rateTeacher')}</Text>
            {teacherIds.map(tid => (
              <View key={tid} style={styles.ratingRow}>
                <Text style={styles.ratingName}>{getTeacherName(tid)}</Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <Pressable key={star} onPress={() => setTeacherRatings(prev => ({ ...prev, [tid]: star }))}>
                      <MaterialIcons name={star <= (teacherRatings[tid] || 0) ? 'star' : 'star-border'} size={28} color={theme.warning} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </>
        ) : null}

        <Button title={t('confirm')} onPress={handleConfirm} style={{ marginTop: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  hintText: { fontSize: 11, color: theme.textSecondary, fontStyle: 'italic', marginBottom: 8 },
  attendanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  attendanceName: { fontSize: 15, color: theme.textPrimary },
  absentText: { color: theme.error, textDecorationLine: 'line-through' },
  groupCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 12, marginBottom: 8 },
  groupTitle: { fontSize: 14, fontWeight: '600', color: theme.textPrimary, marginBottom: 4 },
  groupStudent: { fontSize: 13, color: theme.textSecondary, marginLeft: 10, marginBottom: 3 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  ratingName: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
});
