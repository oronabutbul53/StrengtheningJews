import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput, Dimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

interface Seat {
  id: string;
  personId?: string;
  personType?: 'student' | 'teacher';
  blocked?: boolean;
  caption?: string;
  row: number;
  col: number;
}

const { width: SCREEN_W } = Dimensions.get('window');

export default function EventSeatingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { events, students, teachers, t, isRTL, language, getStudentDisplayName, getTeacherName, updateEvent } = useApp();

  const event = events.find(e => e.id === params.id);
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(4);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);
  const [showPersonPicker, setShowPersonPicker] = useState(false);
  const [personSearch, setPersonSearch] = useState('');
  const [blockMode, setBlockMode] = useState(false);
  const [blockCaption, setBlockCaption] = useState('');
  const [blockingSeats, setBlockingSeats] = useState<Set<string>>(new Set());
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);

  const activeStudents = useMemo(() => students.filter(s => !s.archived), [students]);
  const activeTeachers = useMemo(() => teachers.filter(tc => !tc.archived), [teachers]);

  useEffect(() => {
    if (event) {
      const existing = (event as any).seating;
      if (existing) {
        setRows(existing.rows || 3);
        setCols(existing.cols || 4);
        setSeats(existing.seats || []);
      } else {
        generateSeats(3, 4);
      }
    }
  }, [event?.id]);

  const generateSeats = (r: number, c: number) => {
    const newSeats: Seat[] = [];
    for (let row = 0; row < r; row++) {
      for (let col = 0; col < c; col++) {
        const existingSeat = seats.find(s => s.row === row && s.col === col);
        if (existingSeat) newSeats.push(existingSeat);
        else newSeats.push({ id: `${row}-${col}`, row, col });
      }
    }
    setSeats(newSeats);
  };

  const updateGrid = (newRows: number, newCols: number) => {
    const r = Math.max(1, Math.min(50, newRows));
    const c = Math.max(1, Math.min(50, newCols));
    setRows(r);
    setCols(c);
    generateSeats(r, c);
  };

  const handleSeatPress = (seatId: string) => {
    const seat = seats.find(s => s.id === seatId);
    if (!seat) return;

    if (blockMode) {
      if (seat.blocked) {
        setSeats(prev => prev.map(s => s.id === seatId ? { ...s, blocked: false, caption: undefined } : s));
      } else {
        setBlockingSeats(prev => {
          const ns = new Set(prev);
          if (ns.has(seatId)) ns.delete(seatId); else ns.add(seatId);
          return ns;
        });
      }
      return;
    }

    setSelectedSeat(seatId);
    setShowPersonPicker(true);
    setPersonSearch('');
  };

  const confirmBulkBlock = () => {
    if (blockingSeats.size === 0) return;
    setSeats(prev => prev.map(s =>
      blockingSeats.has(s.id) ? { ...s, blocked: true, caption: blockCaption.trim() || undefined, personId: undefined, personType: undefined } : s
    ));
    setBlockingSeats(new Set());
    setBlockCaption('');
    setShowBlockConfirm(false);
  };

  const assignPerson = (personId: string, personType: 'student' | 'teacher') => {
    setSeats(prev => prev.map(s =>
      s.id === selectedSeat ? { ...s, personId, personType, blocked: false, caption: undefined } : s
    ));
    setShowPersonPicker(false);
    setSelectedSeat(null);
  };

  const clearSeat = (seatId: string) => {
    setSeats(prev => prev.map(s =>
      s.id === seatId ? { ...s, personId: undefined, personType: undefined, blocked: false, caption: undefined } : s
    ));
  };

  const handleSave = () => {
    if (!event) return;
    updateEvent(event.id, { ...event, seating: { rows, cols, seats } } as any);
    Alert.alert(language === 'he' ? '\u05E0\u05E9\u05DE\u05E8' : 'Saved', language === 'he' ? '\u05E1\u05D9\u05D3\u05D5\u05E8 \u05D4\u05D9\u05E9\u05D9\u05D1\u05D4 \u05E0\u05E9\u05DE\u05E8' : 'Seating arrangement saved');
  };

  const getPersonName = (seat: Seat): string => {
    if (!seat.personId) return '';
    if (seat.personType === 'teacher') return getTeacherName(seat.personId);
    return getStudentDisplayName(seat.personId);
  };

  const getPersonPhoto = (seat: Seat): string | undefined => {
    if (!seat.personId) return undefined;
    if (seat.personType === 'teacher') {
      const p = teachers.find(tc => tc.id === seat.personId)?.photo;
      return p && p.trim() ? p : undefined;
    }
    const p = students.find(s => s.id === seat.personId)?.photo;
    return p && p.trim() ? p : undefined;
  };

  const filteredPersons = useMemo(() => {
    const q = personSearch.toLowerCase();
    const studentList = activeStudents.filter(s => !q || s.displayName.toLowerCase().includes(q)).map(s => ({ id: s.id, name: s.tableDisplayName || s.displayName, type: 'student' as const, photo: s.photo }));
    const teacherList = activeTeachers.filter(tc => !q || tc.name.toLowerCase().includes(q)).map(tc => ({ id: tc.id, name: tc.name, type: 'teacher' as const, photo: tc.photo }));
    return [...teacherList, ...studentList];
  }, [activeStudents, activeTeachers, personSearch]);

  const seatSize = Math.max(50, Math.min(90, (SCREEN_W - 64) / cols));

  if (!event) {
    return (
      <View style={styles.container}>
        <PageHeader title={language === 'he' ? '\u05E1\u05D9\u05D3\u05D5\u05E8 \u05D9\u05E9\u05D9\u05D1\u05D4' : 'Seating'} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <PageHeader
        title={`${language === 'he' ? '\u05E1\u05D9\u05D3\u05D5\u05E8 \u05D9\u05E9\u05D9\u05D1\u05D4' : 'Seating'} - ${event.name}`}
        isRTL={isRTL}
        rightAction={
          <Pressable onPress={handleSave} style={styles.saveBtn} hitSlop={8}>
            <MaterialIcons name="save" size={20} color="#FFF" />
            <Text style={styles.saveBtnText}>{t('save')}</Text>
          </Pressable>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        <View style={styles.gridControls}>
          <View style={styles.gridControlRow}>
            <Text style={styles.gridLabel}>{language === 'he' ? '\u05E9\u05D5\u05E8\u05D5\u05EA' : 'Rows'}</Text>
            <View style={styles.stepper}>
              <Pressable onPress={() => updateGrid(rows - 1, cols)} style={styles.stepperBtn}><MaterialIcons name="remove" size={18} color={theme.textPrimary} /></Pressable>
              <TextInput style={styles.stepperInput} value={String(rows)} onChangeText={v => { const n = parseInt(v); if (!isNaN(n)) updateGrid(n, cols); }} keyboardType="number-pad" />
              <Pressable onPress={() => updateGrid(rows + 1, cols)} style={styles.stepperBtn}><MaterialIcons name="add" size={18} color={theme.textPrimary} /></Pressable>
            </View>
          </View>
          <View style={styles.gridControlRow}>
            <Text style={styles.gridLabel}>{language === 'he' ? '\u05E2\u05DE\u05D5\u05D3\u05D5\u05EA' : 'Columns'}</Text>
            <View style={styles.stepper}>
              <Pressable onPress={() => updateGrid(rows, cols - 1)} style={styles.stepperBtn}><MaterialIcons name="remove" size={18} color={theme.textPrimary} /></Pressable>
              <TextInput style={styles.stepperInput} value={String(cols)} onChangeText={v => { const n = parseInt(v); if (!isNaN(n)) updateGrid(rows, n); }} keyboardType="number-pad" />
              <Pressable onPress={() => updateGrid(rows, cols + 1)} style={styles.stepperBtn}><MaterialIcons name="add" size={18} color={theme.textPrimary} /></Pressable>
            </View>
          </View>
        </View>

        {/* Block mode */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <Pressable onPress={() => { setBlockMode(!blockMode); if (blockMode) { setBlockingSeats(new Set()); setShowBlockConfirm(false); } }} style={[styles.blockModeBtn, blockMode && styles.blockModeBtnActive, { flex: 1 }]}>
            <MaterialIcons name="block" size={18} color={blockMode ? '#FFF' : theme.error} />
            <Text style={[styles.blockModeBtnText, blockMode && { color: '#FFF' }]}>
              {language === 'he' ? (blockMode ? '\u05E1\u05D9\u05D9\u05DD \u05D7\u05E1\u05D9\u05DE\u05D4' : '\u05D7\u05E1\u05D5\u05DD \u05DE\u05E7\u05D5\u05DE\u05D5\u05EA') : (blockMode ? 'Done Blocking' : 'Block Places')}
            </Text>
          </Pressable>
          {blockMode && blockingSeats.size > 0 ? (
            <Pressable onPress={() => setShowBlockConfirm(true)} style={[styles.blockModeBtn, { backgroundColor: theme.error, flex: 1 }]}>
              <MaterialIcons name="check" size={18} color="#FFF" />
              <Text style={[styles.blockModeBtnText, { color: '#FFF' }]}>
                {language === 'he' ? `\u05D7\u05E1\u05D5\u05DD ${blockingSeats.size}` : `Block ${blockingSeats.size}`}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {showBlockConfirm ? (
          <View style={styles.blockCaptionBox}>
            <Text style={styles.blockCaptionLabel}>{language === 'he' ? '\u05DB\u05D9\u05EA\u05D5\u05D1 \u05DC\u05DE\u05E7\u05D5\u05DE\u05D5\u05EA \u05D4\u05D7\u05E1\u05D5\u05DE\u05D9\u05DD' : 'Caption for blocked places'}</Text>
            <TextInput style={styles.blockCaptionInput} value={blockCaption} onChangeText={setBlockCaption} placeholder={language === 'he' ? '\u05DC\u05DE\u05E9\u05DC: \u05E9\u05D5\u05DC\u05D7\u05DF' : 'e.g. Table'} placeholderTextColor={theme.textSecondary} autoFocus />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Pressable onPress={() => { setShowBlockConfirm(false); setBlockingSeats(new Set()); }} style={[styles.blockCaptionBtn, { backgroundColor: theme.backgroundSecondary }]}>
                <Text style={{ color: theme.textPrimary, fontWeight: '600' }}>{t('cancel')}</Text>
              </Pressable>
              <Pressable onPress={confirmBulkBlock} style={[styles.blockCaptionBtn, { backgroundColor: theme.error }]}>
                <Text style={{ color: '#FFF', fontWeight: '600' }}>{language === 'he' ? '\u05D7\u05E1\u05D5\u05DD' : 'Block'}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={styles.boardLabel}>
          <MaterialIcons name="desktop-windows" size={16} color={theme.textSecondary} />
          <Text style={styles.boardLabelText}>{language === 'he' ? '\u05DC\u05D5\u05D7 / \u05D7\u05D6\u05D9\u05EA' : 'Board / Front'}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{ paddingBottom: 16 }}>
          <View>
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <View key={rowIdx} style={{ flexDirection: 'row', marginBottom: 6 }}>
                {Array.from({ length: cols }).map((_, colIdx) => {
                  const seat = seats.find(s => s.row === rowIdx && s.col === colIdx);
                  if (!seat) return <View key={colIdx} style={{ width: seatSize, height: seatSize, marginRight: 6 }} />;
                  const name = getPersonName(seat);
                  const photo = getPersonPhoto(seat);
                  const isTeacher = seat.personType === 'teacher';
                  const isOccupied = Boolean(seat.personId);
                  const isBlocked = Boolean(seat.blocked);
                  const isBlockSelected = blockingSeats.has(seat.id);

                  return (
                    <Pressable
                      key={colIdx}
                      style={[styles.seat, { width: seatSize, height: seatSize }, isBlocked && styles.seatBlocked, isOccupied && !isBlocked && styles.seatOccupied, isTeacher && !isBlocked && styles.seatTeacher, isBlockSelected && { borderColor: theme.error, borderWidth: 3 }]}
                      onPress={() => handleSeatPress(seat.id)}
                      onLongPress={() => (seat.personId || seat.blocked) ? clearSeat(seat.id) : null}
                    >
                      {isBlocked ? (
                        <>
                          <MaterialIcons name="block" size={16} color={theme.error} />
                          {seat.caption ? <Text style={styles.blockedCaption} numberOfLines={2}>{seat.caption}</Text> : <Text style={styles.seatEmpty}>{language === 'he' ? '\u05D7\u05E1\u05D5\u05DD' : 'X'}</Text>}
                        </>
                      ) : photo ? (
                        <>
                          <Image source={{ uri: photo }} style={styles.seatPhoto} contentFit="cover" />
                          <Text style={styles.seatName} numberOfLines={1}>{name}</Text>
                        </>
                      ) : isOccupied ? (
                        <>
                          <View style={[styles.seatAvatar, isTeacher && { backgroundColor: theme.warning }]}>
                            <Text style={styles.seatAvatarText}>{name[0]?.toUpperCase()}</Text>
                          </View>
                          <Text style={styles.seatName} numberOfLines={1}>{name}</Text>
                        </>
                      ) : (
                        <>
                          <MaterialIcons name="event-seat" size={16} color={theme.border} />
                          <Text style={styles.seatEmpty}>{rowIdx + 1},{colIdx + 1}</Text>
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.legend}>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: theme.border }]} /><Text style={styles.legendText}>{language === 'he' ? '\u05E8\u05D9\u05E7' : 'Empty'}</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: theme.primary }]} /><Text style={styles.legendText}>{t('student')}</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: theme.warning }]} /><Text style={styles.legendText}>{t('teacher')}</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: theme.error }]} /><Text style={styles.legendText}>{language === 'he' ? '\u05D7\u05E1\u05D5\u05DD' : 'Blocked'}</Text></View>
        </View>
        <Text style={styles.hint}>{language === 'he' ? '\u05DC\u05D7\u05E5 \u05E2\u05DC \u05DE\u05D5\u05E9\u05D1 \u05DB\u05D3\u05D9 \u05DC\u05D4\u05E7\u05E6\u05D5\u05EA. \u05DC\u05D7\u05D9\u05E6\u05D4 \u05D0\u05E8\u05D5\u05DB\u05D4 \u05DC\u05E0\u05D9\u05E7\u05D5\u05D9.' : 'Tap to assign. Long press to clear.'}</Text>
      </ScrollView>

      {showPersonPicker ? (
        <View style={[styles.pickerOverlay, { paddingBottom: insets.bottom }]}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>{language === 'he' ? '\u05D1\u05D7\u05E8 \u05D0\u05D3\u05DD' : 'Select Person'}</Text>
            <Pressable onPress={() => { setShowPersonPicker(false); setSelectedSeat(null); }} hitSlop={8}>
              <MaterialIcons name="close" size={24} color={theme.textPrimary} />
            </Pressable>
          </View>
          <View style={styles.pickerSearch}>
            <MaterialIcons name="search" size={20} color={theme.textSecondary} />
            <TextInput style={styles.pickerSearchInput} value={personSearch} onChangeText={setPersonSearch} placeholder={t('search')} placeholderTextColor={theme.textSecondary} autoFocus />
          </View>
          <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
            <Pressable style={styles.pickerRow} onPress={() => { if (selectedSeat) clearSeat(selectedSeat); setShowPersonPicker(false); setSelectedSeat(null); }}>
              <MaterialIcons name="block" size={20} color={theme.error} />
              <Text style={[styles.pickerRowText, { color: theme.error }]}>{language === 'he' ? '\u05E0\u05E7\u05D4 \u05DE\u05D5\u05E9\u05D1' : 'Clear Seat'}</Text>
            </Pressable>
            {filteredPersons.map(person => (
              <Pressable key={`${person.type}-${person.id}`} style={styles.pickerRow} onPress={() => assignPerson(person.id, person.type)}>
                {person.photo ? (
                  <Image source={{ uri: person.photo }} style={styles.pickerAvatar} contentFit="cover" />
                ) : (
                  <View style={[styles.pickerAvatarPlaceholder, person.type === 'teacher' && { backgroundColor: theme.warning }]}>
                    <Text style={styles.pickerAvatarText}>{person.name[0]?.toUpperCase()}</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerRowText}>{person.name}</Text>
                  <Text style={styles.pickerRowSub}>{person.type === 'teacher' ? t('teacher') : t('student')}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  saveBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  gridControls: { flexDirection: 'row', gap: 16, marginBottom: 12 },
  gridControlRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.backgroundSecondary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  gridLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepperBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: theme.border, alignItems: 'center', justifyContent: 'center' },
  stepperInput: { fontSize: 14, fontWeight: '700', color: theme.textPrimary, minWidth: 30, textAlign: 'center', backgroundColor: '#FFF', borderRadius: 6, paddingHorizontal: 4, paddingVertical: 2 },
  blockModeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: theme.error + '10' },
  blockModeBtnActive: { backgroundColor: theme.error },
  blockModeBtnText: { fontSize: 13, fontWeight: '600', color: theme.error },
  blockCaptionBox: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 12 },
  blockCaptionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, marginBottom: 8 },
  blockCaptionInput: { backgroundColor: '#FFF', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: theme.textPrimary, borderWidth: 1, borderColor: theme.border },
  blockCaptionBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  boardLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, marginBottom: 12, backgroundColor: theme.backgroundSecondary, borderRadius: 8 },
  boardLabelText: { fontSize: 12, color: theme.textSecondary, fontWeight: '600', textTransform: 'uppercase' },
  seat: { marginRight: 6, borderRadius: 8, borderWidth: 1.5, borderColor: theme.border, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center', padding: 2 },
  seatOccupied: { borderColor: theme.primary, backgroundColor: theme.primary + '08' },
  seatTeacher: { borderColor: theme.warning, backgroundColor: theme.warning + '08' },
  seatBlocked: { borderColor: theme.error, backgroundColor: theme.error + '10', borderStyle: 'dashed' },
  blockedCaption: { fontSize: 7, color: theme.error, marginTop: 1, fontWeight: '600', textAlign: 'center' },
  seatPhoto: { width: 24, height: 24, borderRadius: 12 },
  seatAvatar: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  seatAvatarText: { fontSize: 10, fontWeight: '700', color: '#FFF' },
  seatName: { fontSize: 7, color: theme.textPrimary, marginTop: 1, fontWeight: '600', textAlign: 'center' },
  seatEmpty: { fontSize: 8, color: theme.border, marginTop: 1 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 8, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontSize: 12, color: theme.textSecondary },
  hint: { textAlign: 'center', fontSize: 12, color: theme.textSecondary, fontStyle: 'italic', marginTop: 8 },
  pickerOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: theme.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, ...theme.shadows.modal, paddingHorizontal: 16, paddingTop: 16, maxHeight: '60%' },
  pickerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  pickerTitle: { fontSize: 17, fontWeight: '700', color: theme.textPrimary },
  pickerSearch: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.backgroundSecondary, borderRadius: 10, paddingHorizontal: 12, height: 40, marginBottom: 8 },
  pickerSearchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: theme.textPrimary },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
  pickerRowText: { fontSize: 15, color: theme.textPrimary, fontWeight: '500' },
  pickerRowSub: { fontSize: 11, color: theme.textSecondary },
  pickerAvatar: { width: 32, height: 32, borderRadius: 16 },
  pickerAvatarPlaceholder: { width: 32, height: 32, borderRadius: 16, backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  pickerAvatarText: { fontSize: 13, fontWeight: '700', color: '#FFF' },
});
