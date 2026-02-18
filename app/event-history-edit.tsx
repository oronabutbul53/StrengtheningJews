import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, EventAttendance, EventGroup } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function EventHistoryEditScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const {
    eventHistory, students, teachers, t, isRTL,
    getStudentTableDisplayName, getTeacherName, updateEventHistory,
  } = useApp();

  const entry = eventHistory.find(eh => eh.id === params.id);

  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [attendance, setAttendance] = useState<EventAttendance[]>([]);
  const [groups, setGroups] = useState<EventGroup[]>([]);
  const [teacherRatings, setTeacherRatings] = useState<Record<string, number>>({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    if (entry) {
      setFormDate(entry.date);
      setFormTime(entry.time || '');
      setFormLocation(entry.location || '');
      setAttendance([...entry.attendance]);
      setGroups(entry.groups.map(g => ({ ...g, studentIds: [...g.studentIds] })));
      setTeacherRatings(entry.teacherRatings || {});
    }
  }, [entry?.id]);

  if (!entry) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('editHistory')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const parsedDate = useMemo(() => {
    if (formDate) { const d = new Date(formDate + 'T12:00:00'); if (!isNaN(d.getTime())) return d; }
    return new Date();
  }, [formDate]);

  const parsedTime = useMemo(() => {
    const d = new Date();
    if (formTime) { const p = formTime.split(':'); d.setHours(parseInt(p[0]) || 0, parseInt(p[1]) || 0); }
    return d;
  }, [formTime]);

  const onDateChange = (_e: any, sel?: Date) => {
    if (Platform.OS !== 'ios') setShowDatePicker(false);
    if (sel && _e?.type !== 'dismissed') {
      setFormDate(`${sel.getFullYear()}-${String(sel.getMonth() + 1).padStart(2, '0')}-${String(sel.getDate()).padStart(2, '0')}`);
    }
  };

  const onTimeChange = (_e: any, sel?: Date) => {
    if (Platform.OS !== 'ios') setShowTimePicker(false);
    if (sel && _e?.type !== 'dismissed') {
      setFormTime(`${String(sel.getHours()).padStart(2, '0')}:${String(sel.getMinutes()).padStart(2, '0')}`);
    }
  };

  const handleSave = () => {
    updateEventHistory(entry.id, {
      date: formDate.trim(),
      time: formTime.trim(),
      location: formLocation.trim() || undefined,
      attendance,
      groups,
      teacherRatings,
    });
    router.back();
  };

  const teacherIds = [...new Set([
    ...groups.map(g => g.teacherId).filter(Boolean),
    ...(entry.managerId ? [entry.managerId] : []),
  ])];

  return (
    <View style={styles.container}>
      <PageHeader title={`${t('editHistory')} - ${entry.eventName}`} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Date */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.fieldLabel, isRTL && { textAlign: 'right' }]}>{t('eventDate')}</Text>
          <View style={styles.pickerRow}>
            <TextInput style={[styles.pickerInput, isRTL && { textAlign: 'right' }]} value={formDate} onChangeText={setFormDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.textSecondary} />
            <Pressable style={styles.pickerIconBtn} onPress={() => setShowDatePicker(true)}>
              <MaterialIcons name="calendar-today" size={22} color={theme.primary} />
            </Pressable>
          </View>
          {showDatePicker && (
            <View style={{ marginTop: 8 }}>
              <DateTimePicker value={parsedDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={onDateChange} />
              {Platform.OS === 'ios' && (
                <Pressable style={styles.pickerDoneBtn} onPress={() => setShowDatePicker(false)}>
                  <Text style={{ color: theme.primary, fontWeight: '600' }}>Done</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* Time */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.fieldLabel, isRTL && { textAlign: 'right' }]}>{t('eventTime')}</Text>
          <View style={styles.pickerRow}>
            <TextInput style={[styles.pickerInput, isRTL && { textAlign: 'right' }]} value={formTime} onChangeText={setFormTime} placeholder="HH:MM" placeholderTextColor={theme.textSecondary} />
            <Pressable style={styles.pickerIconBtn} onPress={() => setShowTimePicker(true)}>
              <MaterialIcons name="access-time" size={22} color={theme.primary} />
            </Pressable>
          </View>
          {showTimePicker && (
            <View style={{ marginTop: 8 }}>
              <DateTimePicker value={parsedTime} mode="time" is24Hour display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={onTimeChange} />
              {Platform.OS === 'ios' && (
                <Pressable style={styles.pickerDoneBtn} onPress={() => setShowTimePicker(false)}>
                  <Text style={{ color: theme.primary, fontWeight: '600' }}>Done</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* Attendance */}
        <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('attendance')}</Text>
        {attendance.map(att => (
          <Pressable
            key={att.studentId}
            style={[styles.attendanceRow, isRTL && { flexDirection: 'row-reverse' }]}
            onPress={() => setAttendance(prev => prev.map(a => a.studentId === att.studentId ? { ...a, attended: !a.attended } : a))}
          >
            <Text style={[styles.attendanceName, !att.attended && styles.absentText]}>{getStudentTableDisplayName(att.studentId)}</Text>
            <MaterialIcons name={att.attended ? 'check-circle' : 'cancel'} size={24} color={att.attended ? theme.success : theme.error} />
          </Pressable>
        ))}

        {/* Groups */}
        <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('groups')}</Text>
        {groups.map((g) => (
          <View key={g.id} style={styles.groupCard}>
            <Text style={styles.groupTitle}>{t('teacher')}: {g.teacherId ? getTeacherName(g.teacherId) : '—'}</Text>
            {g.studentIds.map(sid => (
              <Text key={sid} style={styles.groupStudent}>• {getStudentTableDisplayName(sid)}</Text>
            ))}
          </View>
        ))}

        {/* Teacher Ratings */}
        {teacherIds.length > 0 && (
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
        )}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
          <Button title={t('cancel')} onPress={() => router.back()} variant="outline" style={{ flex: 1 }} />
          <Button title={t('save')} onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.backgroundSecondary, borderRadius: 12, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
  pickerInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: theme.textPrimary },
  pickerIconBtn: { paddingHorizontal: 14, paddingVertical: 12, backgroundColor: theme.primary + '10' },
  pickerDoneBtn: { alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 8, marginTop: 4 },
  attendanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  attendanceName: { fontSize: 15, color: theme.textPrimary },
  absentText: { color: theme.error, textDecorationLine: 'line-through' },
  groupCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 12, marginBottom: 8 },
  groupTitle: { fontSize: 14, fontWeight: '600', color: theme.textPrimary, marginBottom: 4 },
  groupStudent: { fontSize: 13, color: theme.textSecondary, marginLeft: 10, marginBottom: 3 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  ratingName: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
});
