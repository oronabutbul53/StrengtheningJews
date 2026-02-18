import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput, Linking } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useApp, Student, DynamicLink } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { useRouter } from 'expo-router';

type SortMode = 'custom' | 'nameAZ' | 'nameZA' | 'dateNew' | 'dateOld' | 'lastEvent' | 'lastEventDate';

export default function StudentsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    students, events, dynamicLinks, dynamicAttributes, studentOrder, t, isRTL, language,
    archiveStudent, trashStudent, generateLinkForStudent, getStudentHistory, getStudentDisplayName,
  } = useApp();

  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('custom');
  const [showSort, setShowSort] = useState(false);
  const [filterEventId, setFilterEventId] = useState<string | null>(null);
  const [showEventFilter, setShowEventFilter] = useState(false);
  const [sendingMode, setSendingMode] = useState(false);
  const [messagedIds, setMessagedIds] = useState<Set<string>>(new Set());

  const getLastEvent = useCallback((studentId: string) => {
    const history = getStudentHistory(studentId);
    return history.length > 0 ? history[0] : null;
  }, [getStudentHistory]);

  // Filter out archived links
  const activeLinks = useMemo(() => dynamicLinks.filter(l => !l.archived), [dynamicLinks]);

  const activeStudents = useMemo(() => {
    let active = students.filter(s => !s.archived);
    if (filterEventId) {
      const ev = events.find(e => e.id === filterEventId);
      if (ev) active = active.filter(s => ev.studentIds.includes(s.id));
    }
    switch (sortMode) {
      case 'nameAZ': return [...active].sort((a, b) => (a.tableDisplayName || a.displayName).localeCompare(b.tableDisplayName || b.displayName));
      case 'nameZA': return [...active].sort((a, b) => (b.tableDisplayName || b.displayName).localeCompare(a.tableDisplayName || a.displayName));
      case 'dateNew': return [...active].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case 'dateOld': return [...active].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case 'lastEvent': return [...active].sort((a, b) => {
        const la = getLastEvent(a.id); const lb = getLastEvent(b.id);
        if (!la && !lb) return 0; if (!la) return 1; if (!lb) return -1;
        return la.eventName.localeCompare(lb.eventName);
      });
      case 'lastEventDate': return [...active].sort((a, b) => {
        const la = getLastEvent(a.id); const lb = getLastEvent(b.id);
        if (!la && !lb) return 0; if (!la) return 1; if (!lb) return -1;
        return new Date(lb.confirmedAt).getTime() - new Date(la.confirmedAt).getTime();
      });
      default:
        if (studentOrder.length > 0) {
          return [...active].sort((a, b) => {
            const ai = studentOrder.indexOf(a.id);
            const bi = studentOrder.indexOf(b.id);
            if (ai === -1 && bi === -1) return 0;
            if (ai === -1) return 1; if (bi === -1) return -1;
            return ai - bi;
          });
        }
        return active;
    }
  }, [students, studentOrder, sortMode, filterEventId, events, getLastEvent]);

  const displayStudents = useMemo(() => {
    let list = activeStudents;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        s.displayName.toLowerCase().includes(q) || s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q) || (s.nickname && s.nickname.toLowerCase().includes(q)) ||
        (s.tableDisplayName && s.tableDisplayName.toLowerCase().includes(q))
      );
    }
    if (sendingMode) {
      const notMessaged = list.filter(s => !messagedIds.has(s.id));
      const messaged = list.filter(s => messagedIds.has(s.id));
      return [...notMessaged, ...messaged];
    }
    return list;
  }, [activeStudents, search, sendingMode, messagedIds]);

  const getLinksForStudent = (student: Student): { link: DynamicLink; url: string }[] => {
    let links = activeLinks;
    if (sendingMode && filterEventId) {
      links = links.filter(l => l.eventId === filterEventId);
    } else {
      links = links.filter(l => {
        if (!l.eventId) return true;
        const ev = events.find(e => e.id === l.eventId);
        return ev && ev.studentIds.includes(student.id);
      });
    }
    return links.map(l => ({ link: l, url: generateLinkForStudent(l, student) }));
  };

  // Get event-specific links for bulk send
  const eventLinks = useMemo(() => {
    if (!sendingMode || !filterEventId) return [];
    return activeLinks.filter(l => l.eventId === filterEventId);
  }, [sendingMode, filterEventId, activeLinks]);

  const handleLinkClick = (studentId: string, url: string) => {
    if (sendingMode) {
      setMessagedIds(prev => new Set(prev).add(studentId));
    }
    Linking.openURL(url).catch(() => {});
  };

  // Bulk send: open links for all visible non-messaged students
  const handleBulkSend = async (link: DynamicLink) => {
    const nonMessaged = displayStudents.filter(s => !messagedIds.has(s.id));
    for (const student of nonMessaged) {
      const url = generateLinkForStudent(link, student);
      try {
        await Linking.openURL(url);
        setMessagedIds(prev => new Set(prev).add(student.id));
      } catch {}
      // Small delay between opens
      await new Promise(r => setTimeout(r, 300));
    }
  };

  const toggleSendingMode = () => {
    if (sendingMode) {
      setSendingMode(false);
      setMessagedIds(new Set());
    } else {
      if (!filterEventId) {
        Alert.alert(
          language === 'he' ? '\u05D1\u05D7\u05E8 \u05D0\u05D9\u05E8\u05D5\u05E2 \u05E7\u05D5\u05D3\u05DD' : 'Select event first',
          language === 'he' ? '\u05D9\u05E9 \u05DC\u05E1\u05E0\u05DF \u05DC\u05E4\u05D9 \u05D0\u05D9\u05E8\u05D5\u05E2 \u05DC\u05E4\u05E0\u05D9 \u05D4\u05E4\u05E2\u05DC\u05EA \u05DE\u05E6\u05D1 \u05E9\u05DC\u05D9\u05D7\u05D4' : 'Please filter by event before enabling sending mode'
        );
        return;
      }
      setSendingMode(true);
      setMessagedIds(new Set());
    }
  };

  const callPhone = (phone: string) => Linking.openURL(`tel:${phone}`).catch(() => {});
  const sendSMS = (phone: string) => Linking.openURL(`sms:${phone}`).catch(() => {});
  const openWhatsapp = (phone: string) => { Linking.openURL(`https://wa.me/${phone.replace(/[^0-9+]/g, '')}`).catch(() => {}); };
  const callWhatsapp = (phone: string) => { Linking.openURL(`https://wa.me/${phone.replace(/[^0-9+]/g, '')}?call`).catch(() => Linking.openURL(`https://wa.me/${phone.replace(/[^0-9+]/g, '')}`).catch(() => {})); };

  const sortOptions: { mode: SortMode; label: string }[] = [
    { mode: 'custom', label: language === 'he' ? '\u05E1\u05D3\u05E8 \u05DE\u05D5\u05EA\u05D0\u05DD' : 'Custom Order' },
    { mode: 'nameAZ', label: t('sortNameAZ') },
    { mode: 'nameZA', label: t('sortNameZA') },
    { mode: 'dateNew', label: t('sortDateNew') },
    { mode: 'dateOld', label: t('sortDateOld') },
    { mode: 'lastEvent', label: t('sortLastEvent') },
    { mode: 'lastEventDate', label: t('sortLastEventDate') },
  ];

  const selectedEventName = filterEventId ? events.find(e => e.id === filterEventId)?.name : null;

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={[styles.header, isRTL && styles.headerRTL]}>
          <Text style={styles.headerTitle}>{t('students')}</Text>
          <View style={[styles.headerActions, isRTL && { flexDirection: 'row-reverse' }]}>
            <Pressable onPress={() => router.push('/student-archive' as any)} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name="archive" size={22} color={theme.textSecondary} />
            </Pressable>
            <Pressable onPress={() => router.push('/student-reorder' as any)} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name="swap-vert" size={22} color={theme.textSecondary} />
            </Pressable>
            <Pressable onPress={() => router.push('/dynamic-links' as any)} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name="link" size={22} color={theme.textSecondary} />
            </Pressable>
            <Pressable onPress={() => router.push('/student-attributes' as any)} style={styles.iconBtn} hitSlop={8}>
              <MaterialIcons name="tune" size={22} color={theme.textSecondary} />
            </Pressable>
            <Pressable onPress={() => router.push('/student-form' as any)} style={styles.addBtn}>
              <MaterialIcons name="add" size={20} color="#FFF" />
              <Text style={styles.addBtnText}>{t('addStudent')}</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 8, gap: 8 }}>
          <View style={[styles.searchBar, { flex: 1 }]}>
            <MaterialIcons name="search" size={20} color={theme.textSecondary} />
            <TextInput style={[styles.searchInput, isRTL && { textAlign: 'right' }]} value={search} onChangeText={setSearch} placeholder={t('search')} placeholderTextColor={theme.textSecondary} />
            {search !== '' ? <Pressable onPress={() => setSearch('')}><MaterialIcons name="close" size={18} color={theme.textSecondary} /></Pressable> : null}
          </View>
          <Pressable onPress={() => { setShowSort(!showSort); setShowEventFilter(false); }} style={styles.sortBtn}>
            <MaterialIcons name="sort" size={20} color={theme.primary} />
          </Pressable>
          <Pressable onPress={() => { setShowEventFilter(!showEventFilter); setShowSort(false); }} style={[styles.sortBtn, filterEventId ? { backgroundColor: theme.primary + '20' } : {}]}>
            <MaterialIcons name="filter-list" size={20} color={filterEventId ? theme.primary : theme.textSecondary} />
          </Pressable>
        </View>

        {showEventFilter ? (
          <ScrollView style={styles.sortDropdown} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            <Pressable style={[styles.sortOption, !filterEventId && styles.sortOptionActive]} onPress={() => { setFilterEventId(null); setShowEventFilter(false); if (sendingMode) { setSendingMode(false); setMessagedIds(new Set()); } }}>
              <Text style={[styles.sortOptionText, !filterEventId && styles.sortOptionTextActive]}>{t('allStudents')}</Text>
              {!filterEventId ? <MaterialIcons name="check" size={18} color={theme.primary} /> : null}
            </Pressable>
            {events.map(ev => (
              <Pressable key={ev.id} style={[styles.sortOption, filterEventId === ev.id && styles.sortOptionActive]} onPress={() => { setFilterEventId(ev.id); setShowEventFilter(false); }}>
                <Text style={[styles.sortOptionText, filterEventId === ev.id && styles.sortOptionTextActive]}>{ev.name} ({ev.studentIds.length})</Text>
                {filterEventId === ev.id ? <MaterialIcons name="check" size={18} color={theme.primary} /> : null}
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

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

        {filterEventId ? (
          <View style={styles.filterBanner}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <MaterialIcons name="filter-list" size={16} color={theme.primary} />
              <Text style={styles.filterBannerText} numberOfLines={1}>{selectedEventName}</Text>
              <Pressable onPress={() => { setFilterEventId(null); if (sendingMode) { setSendingMode(false); setMessagedIds(new Set()); } }}>
                <MaterialIcons name="close" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>
            <Pressable onPress={toggleSendingMode} style={[styles.sendingModeBtn, sendingMode && styles.sendingModeBtnActive]}>
              <MaterialIcons name={sendingMode ? 'check-circle' : 'send'} size={16} color={sendingMode ? '#FFF' : theme.primary} />
              <Text style={[styles.sendingModeBtnText, sendingMode && { color: '#FFF' }]}>
                {sendingMode ? t('finishSending') : t('sendingMode')}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {sendingMode ? (
          <View style={{ marginHorizontal: 16, marginBottom: 8 }}>
            <View style={styles.sendingStats}>
              <MaterialIcons name="mark-email-read" size={16} color={theme.success} />
              <Text style={styles.sendingStatsText}>
                {messagedIds.size}/{displayStudents.length} {t('messaged')}
              </Text>
            </View>
            {/* Bulk send buttons */}
            {eventLinks.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {eventLinks.map(link => (
                  <Pressable key={link.id} onPress={() => handleBulkSend(link)} style={styles.bulkSendBtn}>
                    <MaterialIcons name="send" size={14} color="#FFF" />
                    <Text style={styles.bulkSendBtnText}>{t('sendAll')}: {link.title}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }} showsVerticalScrollIndicator={false}>
          {displayStudents.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="people-outline" size={64} color={theme.border} />
              <Text style={styles.emptyText}>{t('noStudents')}</Text>
            </View>
          ) : displayStudents.map((student) => {
            const sLinks = getLinksForStudent(student);
            const lastEvt = getLastEvent(student.id);
            const isMessaged = messagedIds.has(student.id);

            return (
              <Pressable
                key={student.id}
                style={[styles.studentCard, sendingMode && isMessaged && styles.messagedCard]}
                onPress={() => !sendingMode && router.push({ pathname: '/student-form', params: { id: student.id } } as any)}
              >
                <View style={[styles.studentMain, isRTL && { flexDirection: 'row-reverse' }]}>
                  {sendingMode ? (
                    <Pressable onPress={() => {
                      setMessagedIds(prev => {
                        const ns = new Set(prev);
                        if (ns.has(student.id)) ns.delete(student.id); else ns.add(student.id);
                        return ns;
                      });
                    }} style={{ marginRight: isRTL ? 0 : 4, marginLeft: isRTL ? 4 : 0 }}>
                      <MaterialIcons name={isMessaged ? 'check-box' : 'check-box-outline-blank'} size={22} color={isMessaged ? theme.success : theme.textSecondary} />
                    </Pressable>
                  ) : null}

                  {student.photo ? (
                    <Image source={{ uri: student.photo }} style={styles.avatar} contentFit="cover" />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <Text style={styles.avatarText}>{student.displayName[0]?.toUpperCase()}</Text>
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.studentName, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
                      {student.tableDisplayName || student.displayName}
                    </Text>
                    {student.tableDisplayName ? (
                      <Text style={[styles.subName, isRTL && { textAlign: 'right' }]} numberOfLines={1}>{student.displayName}</Text>
                    ) : null}
                    {student.phoneNumber ? (
                      <Text style={[styles.studentPhone, isRTL && { textAlign: 'right' }]}>{student.phoneNumber}</Text>
                    ) : null}
                    {lastEvt ? (
                      <Pressable onPress={() => !sendingMode && router.push({ pathname: '/person-history', params: { id: student.id, type: 'student' } } as any)}>
                        <Text style={styles.lastEvtText} numberOfLines={1}>{lastEvt.eventName} - {lastEvt.date}</Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {!sendingMode && student.phoneNumber ? (
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <Pressable onPress={() => callPhone(student.phoneNumber)} style={styles.contactBtn} hitSlop={4}>
                        <MaterialIcons name="call" size={16} color={theme.success} />
                      </Pressable>
                      <Pressable onPress={() => sendSMS(student.phoneNumber)} style={styles.contactBtn} hitSlop={4}>
                        <MaterialIcons name="message" size={16} color={theme.primary} />
                      </Pressable>
                      <Pressable onPress={() => openWhatsapp(student.phoneNumber)} style={[styles.contactBtn, { backgroundColor: '#25D36615' }]} hitSlop={4}>
                        <MaterialIcons name="chat" size={16} color="#25D366" />
                      </Pressable>
                      <Pressable onPress={() => callWhatsapp(student.phoneNumber)} style={[styles.contactBtn, { backgroundColor: '#25D36615' }]} hitSlop={4}>
                        <MaterialIcons name="phone-in-talk" size={16} color="#25D366" />
                      </Pressable>
                    </View>
                  ) : null}
                </View>

                {sLinks.length > 0 ? (
                  <View style={styles.linksRow}>
                    {sLinks.map(sl => (
                      <Pressable key={sl.link.id} onPress={() => handleLinkClick(student.id, sl.url)} style={[styles.linkPill, sendingMode && { paddingHorizontal: 12, paddingVertical: 6 }]}>
                        <MaterialIcons name="link" size={12} color={theme.primary} />
                        <Text style={styles.linkPillText} numberOfLines={1}>{sl.link.title}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {!sendingMode ? (
                  <View style={[styles.studentActions, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Pressable onPress={() => router.push({ pathname: '/student-form', params: { id: student.id } } as any)} style={styles.actionChip}>
                      <MaterialIcons name="edit" size={14} color={theme.primary} />
                      <Text style={styles.actionChipText}>{t('edit')}</Text>
                    </Pressable>
                    <Pressable onPress={() => router.push({ pathname: '/person-history', params: { id: student.id, type: 'student' } } as any)} style={styles.actionChip}>
                      <MaterialIcons name="history" size={14} color={theme.info || '#2196F3'} />
                      <Text style={[styles.actionChipText, { color: theme.info || '#2196F3' }]}>{t('history')}</Text>
                    </Pressable>
                    {/* Spacer to separate dangerous actions */}
                    <View style={{ flex: 1 }} />
                    <Pressable onPress={() => archiveStudent(student.id)} style={[styles.actionChip, { marginLeft: 8 }]}>
                      <MaterialIcons name="archive" size={14} color={theme.warning} />
                      <Text style={[styles.actionChipText, { color: theme.warning }]}>{t('archive')}</Text>
                    </Pressable>
                    <Pressable onPress={() => {
                      Alert.alert(t('confirmTrash'), '', [
                        { text: t('cancel'), style: 'cancel' },
                        { text: t('yes'), onPress: () => trashStudent(student.id), style: 'destructive' },
                      ]);
                    }} style={styles.actionChip}>
                      <MaterialIcons name="delete" size={14} color={theme.error} />
                      <Text style={[styles.actionChipText, { color: theme.error }]}>{t('delete')}</Text>
                    </Pressable>
                  </View>
                ) : null}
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
  headerRTL: { flexDirection: 'row-reverse' },
  headerTitle: { fontSize: 24, fontWeight: '700', color: theme.textPrimary },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 6, borderRadius: 8, backgroundColor: theme.backgroundSecondary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  addBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 40, backgroundColor: theme.backgroundSecondary, borderRadius: 10 },
  searchInput: { flex: 1, fontSize: 14, marginLeft: 8, color: theme.textPrimary },
  sortBtn: { width: 40, height: 40, borderRadius: 10, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  sortDropdown: { marginHorizontal: 16, marginBottom: 8, backgroundColor: theme.surface, borderRadius: 12, borderWidth: 1, borderColor: theme.border, overflow: 'hidden', maxHeight: 300 },
  sortOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  sortOptionActive: { backgroundColor: theme.primary + '08' },
  sortOptionText: { fontSize: 14, color: theme.textPrimary },
  sortOptionTextActive: { color: theme.primary, fontWeight: '600' },
  filterBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: theme.primary + '08', borderRadius: 10, gap: 8 },
  filterBannerText: { fontSize: 13, fontWeight: '600', color: theme.primary, flex: 1 },
  sendingModeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.border },
  sendingModeBtnActive: { backgroundColor: theme.success, borderColor: theme.success },
  sendingModeBtnText: { fontSize: 12, fontWeight: '600', color: theme.primary },
  sendingStats: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: theme.success + '10', borderRadius: 8 },
  sendingStatsText: { fontSize: 12, fontWeight: '600', color: theme.success },
  bulkSendBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: theme.primary },
  bulkSendBtnText: { fontSize: 12, fontWeight: '600', color: '#FFF' },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 16, color: theme.textSecondary },
  studentCard: { backgroundColor: theme.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  messagedCard: { backgroundColor: theme.success + '08', borderColor: theme.success + '30' },
  studentMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: { backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  studentName: { fontSize: 16, fontWeight: '600', color: theme.textPrimary },
  subName: { fontSize: 11, color: theme.textSecondary, marginTop: 1 },
  studentPhone: { fontSize: 12, color: theme.textSecondary, marginTop: 1 },
  lastEvtText: { fontSize: 11, color: theme.primary, marginTop: 2, fontStyle: 'italic' },
  contactBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  linksRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.border },
  linkPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: theme.primary + '12', borderRadius: 10 },
  linkPillText: { fontSize: 11, color: theme.primary, fontWeight: '600', maxWidth: 120 },
  studentActions: { flexDirection: 'row', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.border, flexWrap: 'wrap' },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, backgroundColor: theme.backgroundSecondary },
  actionChipText: { fontSize: 12, fontWeight: '600', color: theme.primary },
});
