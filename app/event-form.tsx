import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import { useApp, AppEvent, EventGroup } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormField, Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function EventFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const {
    events, students, teachers, t, isRTL, language,
    addEvent, updateEvent, getStudentTableDisplayName, getTeacherName,
  } = useApp();

  const editingEvent = params.id ? events.find(e => e.id === params.id) : null;
  const activeStudents = useMemo(() => students.filter(s => !s.archived), [students]);
  const activeTeachers = useMemo(() => teachers.filter(tc => !tc.archived), [teachers]);

  const [formName, setFormName] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formRecurring, setFormRecurring] = useState<'none' | 'weekly' | 'monthly'>('none');
  const [formStudentIds, setFormStudentIds] = useState<string[]>([]);
  const [formManagerId, setFormManagerId] = useState<string | undefined>();
  const [formGroups, setFormGroups] = useState<EventGroup[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    if (editingEvent) {
      setFormName(editingEvent.name);
      setFormDate(editingEvent.date);
      setFormTime(editingEvent.time || '');
      setFormLocation(editingEvent.location || '');
      setFormRecurring(editingEvent.recurring);
      setFormStudentIds(editingEvent.studentIds);
      setFormManagerId(editingEvent.managerId);
      setFormGroups(editingEvent.groups);
    }
  }, [editingEvent?.id]);

  // Compute which students are already in a group
  const studentGroupMap = useMemo(() => {
    const map: Record<string, string> = {};
    formGroups.forEach(g => {
      g.studentIds.forEach(sid => { map[sid] = g.id; });
    });
    return map;
  }, [formGroups]);

  const parsedDate = useMemo(() => {
    if (formDate) { const d = new Date(formDate + 'T12:00:00'); if (!isNaN(d.getTime())) return d; }
    return new Date();
  }, [formDate]);

  const parsedTime = useMemo(() => {
    const d = new Date();
    if (formTime) { const p = formTime.split(':'); d.setHours(parseInt(p[0]) || 0, parseInt(p[1]) || 0, 0, 0); }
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
    if (!formName.trim()) { Alert.alert('Error', 'Event name is required'); return; }
    if (!formDate.trim()) { Alert.alert('Error', 'Date is required'); return; }
    let groups = formGroups;
    if (groups.length === 0 && formManagerId) {
      groups = [{ id: Date.now().toString(36), teacherId: formManagerId, studentIds: formStudentIds }];
    }
    const data = {
      name: formName.trim(), date: formDate.trim(), time: formTime.trim(),
      location: formLocation.trim() || undefined, recurring: formRecurring,
      studentIds: formStudentIds, managerId: formManagerId, groups,
    };
    if (editingEvent) { updateEvent(editingEvent.id, data); }
    else { addEvent(data); }
    router.back();
  };

  const addGroup = () => {
    setFormGroups(prev => [...prev, { id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4), teacherId: '', studentIds: [] }]);
  };

  const removeGroup = (gid: string) => setFormGroups(prev => prev.filter(g => g.id !== gid));

  // When adding student to a group, remove from other groups first
  const addStudentToGroup = (gid: string, studentIds: string[]) => {
    setFormGroups(prev => {
      // Remove these students from all other groups
      let updated = prev.map(g => {
        if (g.id === gid) return g;
        return { ...g, studentIds: g.studentIds.filter(sid => !studentIds.includes(sid)) };
      });
      // Set students for the target group
      updated = updated.map(g => g.id === gid ? { ...g, studentIds } : g);
      return updated;
    });
  };

  // Listen for selection results
  useEffect(() => {
    const interval = setInterval(() => {
      if ((global as any).__selectedListResult) {
        const result: string[] = (global as any).__selectedListResult;
        delete (global as any).__selectedListResult;
        const target = (global as any).__selectTarget;
        delete (global as any).__selectTarget;
        if (target === 'eventStudents') setFormStudentIds(result);
        else if (target === 'eventManager') setFormManagerId(result[0]);
        else if (target?.startsWith('groupTeacher_')) {
          const gid = target.replace('groupTeacher_', '');
          setFormGroups(prev => prev.map(g => g.id === gid ? { ...g, teacherId: result[0] } : g));
        } else if (target?.startsWith('groupStudents_')) {
          const gid = target.replace('groupStudents_', '');
          addStudentToGroup(gid, result);
        }
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const openStudentSelect = () => {
    (global as any).__selectTarget = 'eventStudents';
    router.push({ pathname: '/select-list', params: { mode: 'student', selectedIds: JSON.stringify(formStudentIds), multi: 'true' } } as any);
  };

  const openManagerSelect = () => {
    (global as any).__selectTarget = 'eventManager';
    router.push({ pathname: '/select-list', params: { mode: 'teacher', selectedId: formManagerId || '' } } as any);
  };

  const openGroupTeacherSelect = (gid: string) => {
    (global as any).__selectTarget = `groupTeacher_${gid}`;
    const g = formGroups.find(gr => gr.id === gid);
    router.push({ pathname: '/select-list', params: { mode: 'teacher', selectedId: g?.teacherId || '' } } as any);
  };

  const openGroupStudentSelect = (gid: string) => {
    (global as any).__selectTarget = `groupStudents_${gid}`;
    const g = formGroups.find(gr => gr.id === gid);
    router.push({ pathname: '/select-list', params: { mode: 'student', selectedIds: JSON.stringify(g?.studentIds || []), multi: 'true' } } as any);
  };

  // Get group name for a student (if assigned)
  const getStudentGroupLabel = (sid: string): string | null => {
    const gid = studentGroupMap[sid];
    if (!gid) return null;
    const g = formGroups.find(gr => gr.id === gid);
    if (!g) return null;
    return g.teacherId ? getTeacherName(g.teacherId) : (language === 'he' ? '\u05E7\u05D1\u05D5\u05E6\u05D4' : 'Group');
  };

  return (
    <View style={styles.container}>
      <PageHeader title={editingEvent ? t('editEvent') : t('addEvent')} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <FormField label={t('eventName')} value={formName} onChangeText={setFormName} isRTL={isRTL} required />

        {/* Date */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.fieldLabel, isRTL && { textAlign: 'right' }]}>{t('eventDate')} *</Text>
          <View style={styles.pickerRow}>
            <TextInput style={[styles.pickerInput, isRTL && { textAlign: 'right' }]} value={formDate} onChangeText={setFormDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.textSecondary} />
            <Pressable style={styles.pickerIconBtn} onPress={() => setShowDatePicker(true)}>
              <MaterialIcons name="calendar-today" size={22} color={theme.primary} />
            </Pressable>
          </View>
          {showDatePicker ? (
            <View style={{ marginTop: 8 }}>
              <DateTimePicker value={parsedDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={onDateChange} />
              {Platform.OS === 'ios' ? (
                <Pressable style={styles.pickerDoneBtn} onPress={() => setShowDatePicker(false)}>
                  <Text style={{ color: theme.primary, fontWeight: '600' }}>Done</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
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
          {showTimePicker ? (
            <View style={{ marginTop: 8 }}>
              <DateTimePicker value={parsedTime} mode="time" is24Hour display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={onTimeChange} />
              {Platform.OS === 'ios' ? (
                <Pressable style={styles.pickerDoneBtn} onPress={() => setShowTimePicker(false)}>
                  <Text style={{ color: theme.primary, fontWeight: '600' }}>Done</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        <FormField label={t('eventLocation')} value={formLocation} onChangeText={setFormLocation} isRTL={isRTL} />

        {/* Recurring */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('recurring')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['none', 'weekly', 'monthly'] as const).map(r => (
              <Pressable key={r} style={[styles.chip, formRecurring === r && styles.chipActive]} onPress={() => setFormRecurring(r)}>
                <Text style={[styles.chipText, formRecurring === r && styles.chipTextActive]}>
                  {t(r === 'none' ? 'oneTime' : r)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Students */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('selectStudents')}</Text>
          <Pressable style={styles.selectBtn} onPress={openStudentSelect}>
            <Text style={styles.selectBtnText}>{formStudentIds.length > 0 ? `${formStudentIds.length} ${t('studentsList')}` : t('selectStudents')}</Text>
            <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
          {formStudentIds.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {formStudentIds.map(sid => {
                const groupLabel = getStudentGroupLabel(sid);
                return (
                  <View key={sid} style={[styles.selectedChip, groupLabel ? styles.selectedChipGrouped : null]}>
                    <Text style={styles.selectedChipText}>{getStudentTableDisplayName(sid)}</Text>
                    {groupLabel ? (
                      <Text style={styles.groupIndicator}>{groupLabel}</Text>
                    ) : null}
                    <Pressable onPress={() => setFormStudentIds(prev => prev.filter(id => id !== sid))}>
                      <MaterialIcons name="close" size={14} color={theme.textSecondary} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>

        {/* Manager */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('eventManager')}</Text>
          <Pressable style={styles.selectBtn} onPress={openManagerSelect}>
            <Text style={styles.selectBtnText}>{formManagerId ? getTeacherName(formManagerId) : t('selectTeacher')}</Text>
            <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
        </View>

        {/* Groups */}
        <View style={{ marginBottom: 16 }}>
          <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.sectionLabel}>{t('groups')}</Text>
            <Pressable onPress={addGroup} style={styles.smallAddBtn}>
              <MaterialIcons name="add" size={16} color={theme.primary} />
              <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>{t('addGroup')}</Text>
            </Pressable>
          </View>
          {formGroups.map((group, idx) => (
            <View key={group.id} style={styles.groupCard}>
              <View style={[styles.groupHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={styles.groupTitle}>{t('groups')} {idx + 1}</Text>
                <Pressable onPress={() => removeGroup(group.id)}>
                  <MaterialIcons name="delete" size={18} color={theme.error} />
                </Pressable>
              </View>
              <Pressable style={styles.selectBtn} onPress={() => openGroupTeacherSelect(group.id)}>
                <Text style={styles.selectBtnText}>{group.teacherId ? getTeacherName(group.teacherId) : t('selectTeacher')}</Text>
              </Pressable>
              <Pressable style={[styles.selectBtn, { marginTop: 8 }]} onPress={() => openGroupStudentSelect(group.id)}>
                <Text style={styles.selectBtnText}>{group.studentIds.length > 0 ? `${group.studentIds.length} ${t('studentsList')}` : t('selectStudents')}</Text>
              </Pressable>
              {/* Show group students with indication */}
              {group.studentIds.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                  {group.studentIds.map(sid => (
                    <View key={sid} style={styles.groupStudentChip}>
                      <Text style={styles.groupStudentChipText}>{getStudentTableDisplayName(sid)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 8, paddingBottom: 40 }}>
          <Button title={t('cancel')} onPress={() => router.back()} variant="outline" style={{ flex: 1 }} />
          <Button title={t('save')} onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: 20 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.backgroundSecondary, borderRadius: 12, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
  pickerInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: theme.textPrimary },
  pickerIconBtn: { paddingHorizontal: 14, paddingVertical: 12, backgroundColor: theme.primary + '10' },
  pickerDoneBtn: { alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 8, marginTop: 4 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 13, fontWeight: '500', color: theme.textPrimary },
  chipTextActive: { color: '#FFF' },
  selectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, backgroundColor: theme.backgroundSecondary, borderRadius: 12, borderWidth: 1, borderColor: theme.border },
  selectBtnText: { fontSize: 15, color: theme.textPrimary },
  selectedChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.primaryLight + '20', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16 },
  selectedChipGrouped: { borderWidth: 1, borderColor: theme.primary + '40' },
  selectedChipText: { fontSize: 12, color: theme.primary },
  groupIndicator: { fontSize: 9, color: theme.warning, fontWeight: '700', backgroundColor: theme.warning + '20', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 4 },
  smallAddBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  groupCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 12, marginBottom: 8 },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  groupTitle: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
  groupStudentChip: { paddingHorizontal: 8, paddingVertical: 3, backgroundColor: theme.primary + '10', borderRadius: 10 },
  groupStudentChipText: { fontSize: 11, color: theme.primary, fontWeight: '500' },
});
