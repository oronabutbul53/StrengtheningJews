import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Modal, Dimensions, Alert, Share } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { VideoView, useVideoPlayer } from 'expo-video';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, CURRENCY_SYMBOLS } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TextInput } from 'react-native';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

function VideoPlayerModal({ uri, visible, onClose }: { uri: string; visible: boolean; onClose: () => void }) {
  const player = useVideoPlayer(uri, p => { p.play(); });
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 8 }}>
          <Pressable onPress={onClose} hitSlop={10}>
            <MaterialIcons name="close" size={28} color="#FFF" />
          </Pressable>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <VideoView player={player} style={{ width: SCREEN_W, height: SCREEN_W * 9 / 16 }} allowsFullscreen allowsPictureInPicture nativeControls />
        </View>
      </View>
    </Modal>
  );
}

export default function EventHistoryDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { eventHistory, pockets, expenses, t, isRTL, language, getStudentTableDisplayName, getTeacherName, addEventMedia, removeEventMedia, addHistoryExpense, removeHistoryExpense } = useApp();

  const entry = eventHistory.find(eh => eh.id === params.id);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expPocketId, setExpPocketId] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expReason, setExpReason] = useState('');

  const handleAddMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.All, allowsMultipleSelection: true, quality: 0.7 });
    if (!result.canceled && result.assets) {
      result.assets.forEach(asset => {
        const type = asset.type === 'video' ? 'video' : 'image';
        addEventMedia(params.id, { type, uri: asset.uri });
      });
    }
  };

  const handleDeleteMedia = (index: number) => {
    Alert.alert(language === 'he' ? '\u05DC\u05DE\u05D7\u05D5\u05E7 \u05DE\u05D3\u05D9\u05D4 \u05D6\u05D5?' : 'Delete this media?', '', [
      { text: t('cancel'), style: 'cancel' },
      { text: t('yes'), style: 'destructive', onPress: () => { removeEventMedia(params.id, index); if (viewerIndex === index) setViewerIndex(null); } },
    ]);
  };

  const handleShareMedia = async (uri: string, type: 'image' | 'video') => {
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) await Sharing.shareAsync(uri, { mimeType: type === 'video' ? 'video/*' : 'image/*' });
      else await Share.share({ url: uri });
    } catch {}
  };

  const handleAddExpense = () => {
    const amt = parseFloat(expAmount);
    if (isNaN(amt) || amt <= 0 || !expPocketId || !expReason.trim()) {
      Alert.alert('Error', language === 'he' ? '\u05DE\u05DC\u05D0 \u05DB\u05DC \u05D4\u05E9\u05D3\u05D5\u05EA' : 'Fill all fields');
      return;
    }
    addHistoryExpense(params.id, expPocketId, amt, expReason.trim());
    setExpAmount(''); setExpReason(''); setExpPocketId(''); setShowAddExpense(false);
  };

  if (!entry) {
    return (
      <View style={gStyles.container}>
        <PageHeader title={t('eventHistory')} isRTL={isRTL} />
        <View style={gStyles.emptyState}><Text style={gStyles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const attendedCount = entry.attendance.filter(a => a.attended || a.status === 'attended').length;
  const absentCount = entry.attendance.filter(a => !a.attended && a.status !== 'unknown').length;
  const mediaList = entry.media || [];
  const viewerMedia = viewerIndex !== null && viewerIndex >= 0 && viewerIndex < mediaList.length ? mediaList[viewerIndex] : null;
  const imageIndices = mediaList.map((m, i) => m.type === 'image' ? i : -1).filter(i => i >= 0);
  const currentImagePos = viewerIndex !== null ? imageIndices.indexOf(viewerIndex) : -1;

  // Determine if we should show students outside groups
  const hasMultipleGroups = entry.groups.length > 1;
  const groupedStudentIds = new Set<string>();
  entry.groups.forEach(g => g.studentIds.forEach(sid => groupedStudentIds.add(sid)));

  // Historical expenses
  const historyExpenses = (entry.expenses || []).map(he => {
    const exp = expenses.find(e => e.id === he.expenseId);
    const pocket = pockets.find(p => p.id === he.pocketId);
    return { ...he, expense: exp, pocket };
  });

  return (
    <View style={gStyles.container}>
      <PageHeader
        title={entry.eventName}
        isRTL={isRTL}
        rightAction={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => router.push({ pathname: '/share-event', params: { id: entry.id } } as any)} hitSlop={8}>
              <MaterialIcons name="groups" size={22} color={theme.warning} />
            </Pressable>
            <Pressable onPress={() => router.push({ pathname: '/share-history', params: { historyId: entry.id } } as any)} hitSlop={8}>
              <MaterialIcons name="share" size={22} color={theme.success} />
            </Pressable>
            <Pressable onPress={() => router.push({ pathname: '/event-history-edit', params: { id: entry.id } } as any)} hitSlop={8}>
              <MaterialIcons name="edit" size={22} color={theme.primary} />
            </Pressable>
          </View>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }} showsVerticalScrollIndicator={false}>
        <View style={gStyles.infoCard}>
          <View style={[gStyles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialIcons name="calendar-today" size={18} color={theme.primary} />
            <Text style={gStyles.infoText}>{entry.date}{entry.time ? ` ${entry.time}` : ''}</Text>
          </View>
          {entry.location ? (
            <View style={[gStyles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialIcons name="location-on" size={18} color={theme.primary} />
              <Text style={gStyles.infoText}>{entry.location}</Text>
            </View>
          ) : null}
          {entry.managerId ? (
            <View style={[gStyles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialIcons name="person" size={18} color={theme.primary} />
              <Text style={gStyles.infoText}>{t('eventManager')}: {getTeacherName(entry.managerId)}</Text>
            </View>
          ) : null}
        </View>

        <View style={gStyles.statsRow}>
          <View style={[gStyles.statCard, { backgroundColor: theme.success + '15' }]}>
            <Text style={[gStyles.statValue, { color: theme.success }]}>{attendedCount}</Text>
            <Text style={gStyles.statLabel}>{t('attended')}</Text>
          </View>
          <View style={[gStyles.statCard, { backgroundColor: theme.error + '15' }]}>
            <Text style={[gStyles.statValue, { color: theme.error }]}>{absentCount}</Text>
            <Text style={gStyles.statLabel}>{t('absent')}</Text>
          </View>
        </View>

        {/* Attendance - only show non-grouped students if multiple groups or no groups */}
        {(!hasMultipleGroups || entry.groups.length === 0) ? (
          <>
            <Text style={[gStyles.sectionTitle, isRTL && { textAlign: 'right' }]}>{t('attendance')}</Text>
            {entry.attendance.map(att => (
              <View key={att.studentId} style={[gStyles.attendanceRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <MaterialIcons name={att.status === 'unknown' ? 'help' : att.attended ? 'check-circle' : 'cancel'} size={20} color={att.status === 'unknown' ? theme.warning : att.attended ? theme.success : theme.error} />
                <Text style={[gStyles.attendanceName, !att.attended && att.status !== 'unknown' && gStyles.absentName]}>{getStudentTableDisplayName(att.studentId)}</Text>
              </View>
            ))}
          </>
        ) : null}

        {/* Groups with teacher confirmations */}
        {entry.groups.length > 0 ? (
          <>
            <Text style={[gStyles.sectionTitle, { marginTop: hasMultipleGroups ? 0 : 20 }, isRTL && { textAlign: 'right' }]}>{t('groups')}</Text>
            {entry.groups.map((g) => {
              const tc = entry.teacherConfirmations?.find(c => c.teacherId === g.teacherId);
              const statusIcon = tc ? (tc.status === 'confirmed' ? 'check-circle' : tc.status === 'declined' ? 'cancel' : 'help') : 'help';
              const statusColor = tc ? (tc.status === 'confirmed' ? theme.success : tc.status === 'declined' ? theme.error : theme.warning) : theme.warning;
              return (
                <View key={g.id} style={gStyles.groupCard}>
                  <View style={[gStyles.groupHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <MaterialIcons name={statusIcon} size={18} color={statusColor} />
                    <Text style={gStyles.groupTeacher}>{g.teacherId ? getTeacherName(g.teacherId) : t('teacher')}</Text>
                    {entry.teacherRatings && entry.teacherRatings[g.teacherId] ? (
                      <View style={{ flexDirection: 'row', marginLeft: 8 }}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <MaterialIcons key={star} name={star <= (entry.teacherRatings?.[g.teacherId] || 0) ? 'star' : 'star-border'} size={14} color={theme.warning} />
                        ))}
                      </View>
                    ) : null}
                  </View>
                  {g.studentIds.map(sid => {
                    const att = entry.attendance.find(a => a.studentId === sid);
                    const sIcon = att?.status === 'unknown' ? 'help' : att?.attended ? 'check-circle' : 'cancel';
                    const sColor = att?.status === 'unknown' ? theme.warning : att?.attended ? theme.success : theme.error;
                    return (
                      <View key={sid} style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3, marginLeft: 10 }, isRTL && { flexDirection: 'row-reverse', marginLeft: 0, marginRight: 10 }]}>
                        <MaterialIcons name={sIcon} size={14} color={sColor} />
                        <Text style={gStyles.groupStudent}>{getStudentTableDisplayName(sid)}</Text>
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </>
        ) : null}

        {/* Event Expenses */}
        <View style={[gStyles.mediaHeader, { marginTop: 20 }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={gStyles.sectionTitle}>{t('eventExpenses')}</Text>
          <Pressable onPress={() => setShowAddExpense(!showAddExpense)} style={gStyles.addMediaBtn}>
            <MaterialIcons name="add" size={18} color={theme.error} />
            <Text style={[gStyles.addMediaText, { color: theme.error }]}>{t('addExpense')}</Text>
          </Pressable>
        </View>
        {showAddExpense ? (
          <View style={gStyles.expenseForm}>
            <TextInput style={gStyles.expenseInput} value={expAmount} onChangeText={setExpAmount} placeholder={t('amount')} placeholderTextColor={theme.textSecondary} keyboardType="decimal-pad" />
            <TextInput style={gStyles.expenseInput} value={expReason} onChangeText={setExpReason} placeholder={t('reason')} placeholderTextColor={theme.textSecondary} />
            <Text style={{ fontSize: 12, color: theme.textSecondary, fontWeight: '600' }}>{t('selectPocket')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {pockets.map(p => (
                <Pressable key={p.id} style={[gStyles.pocketChip, expPocketId === p.id && { backgroundColor: theme.primary, borderColor: theme.primary }]} onPress={() => setExpPocketId(p.id)}>
                  <Text style={[{ fontSize: 12, color: theme.textPrimary }, expPocketId === p.id && { color: '#FFF' }]}>{p.name} ({CURRENCY_SYMBOLS[p.currency]})</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => setShowAddExpense(false)} style={[gStyles.expBtn, { backgroundColor: theme.backgroundSecondary }]}><Text style={{ fontWeight: '600' }}>{t('cancel')}</Text></Pressable>
              <Pressable onPress={handleAddExpense} style={[gStyles.expBtn, { backgroundColor: theme.primary }]}><Text style={{ fontWeight: '600', color: '#FFF' }}>{t('save')}</Text></Pressable>
            </View>
          </View>
        ) : null}
        {historyExpenses.length > 0 ? historyExpenses.map(he => (
          <View key={he.expenseId} style={[gStyles.attendanceRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: theme.error }}>-{he.pocket ? CURRENCY_SYMBOLS[he.pocket.currency] : '$'}{he.amount.toLocaleString()}</Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>{he.expense?.reason || ''} - {he.pocket?.name || ''}</Text>
            </View>
            <Pressable onPress={() => removeHistoryExpense(params.id, he.expenseId)} hitSlop={8}>
              <MaterialIcons name="delete" size={18} color={theme.error} />
            </Pressable>
          </View>
        )) : <Text style={gStyles.emptyText}>{t('noData')}</Text>}

        {/* Media Section */}
        <View style={[gStyles.mediaHeader, { marginTop: 20 }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={gStyles.sectionTitle}>{t('eventMedia')}</Text>
          <Pressable onPress={handleAddMedia} style={gStyles.addMediaBtn}>
            <MaterialIcons name="add-photo-alternate" size={18} color={theme.primary} />
            <Text style={gStyles.addMediaText}>{t('addMedia')}</Text>
          </Pressable>
        </View>
        {mediaList.length > 0 ? (
          <View style={gStyles.mediaGrid}>
            {mediaList.map((m, idx) => (
              <View key={`${idx}-${m.uri.substring(m.uri.length - 20)}`} style={gStyles.mediaItem}>
                {m.type === 'image' ? (
                  <Pressable onPress={() => setViewerIndex(idx)} style={{ flex: 1 }}>
                    <Image source={{ uri: m.uri }} style={gStyles.mediaImage} contentFit="cover" transition={200} />
                  </Pressable>
                ) : (
                  <Pressable onPress={() => setVideoUri(m.uri)} style={{ flex: 1 }}>
                    <View style={[gStyles.mediaImage, gStyles.videoThumb]}>
                      <MaterialIcons name="play-circle-filled" size={36} color="rgba(255,255,255,0.95)" />
                      <Text style={gStyles.videoLabel}>Video</Text>
                    </View>
                  </Pressable>
                )}
                {m.type === 'video' ? (
                  <View style={gStyles.mediaTypeBadge}><MaterialIcons name="videocam" size={10} color="#FFF" /></View>
                ) : null}
                <Pressable onPress={() => handleShareMedia(m.uri, m.type)} style={gStyles.mediaShareBtn} hitSlop={6}>
                  <MaterialIcons name="share" size={12} color="#FFF" />
                </Pressable>
                <Pressable onPress={() => handleDeleteMedia(idx)} style={gStyles.mediaDeleteBtn} hitSlop={6}>
                  <MaterialIcons name="close" size={14} color="#FFF" />
                </Pressable>
              </View>
            ))}
          </View>
        ) : <Text style={gStyles.emptyText}>{t('noData')}</Text>}
      </ScrollView>

      {/* Fullscreen Image Viewer */}
      {viewerMedia?.type === 'image' ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setViewerIndex(null)}>
          <View style={gStyles.viewerOverlay}>
            <View style={[gStyles.viewerHeader, { paddingTop: insets.top + 8 }]}>
              <Pressable onPress={() => setViewerIndex(null)} hitSlop={10}><MaterialIcons name="close" size={28} color="#FFF" /></Pressable>
              <Text style={gStyles.viewerCounter}>{currentImagePos + 1} / {imageIndices.length}</Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable onPress={() => viewerMedia && handleShareMedia(viewerMedia.uri, 'image')} hitSlop={10}><MaterialIcons name="share" size={22} color="#FFF" /></Pressable>
                <Pressable onPress={() => handleDeleteMedia(viewerIndex!)} hitSlop={10}><MaterialIcons name="delete" size={24} color={theme.error} /></Pressable>
              </View>
            </View>
            <View style={gStyles.viewerBody}>
              <Image source={{ uri: viewerMedia.uri }} style={gStyles.viewerImage} contentFit="contain" transition={200} />
            </View>
            <View style={[gStyles.viewerNav, { paddingBottom: insets.bottom + 16 }]}>
              <Pressable onPress={() => { if (currentImagePos > 0) setViewerIndex(imageIndices[currentImagePos - 1]); }} style={[gStyles.viewerNavBtn, currentImagePos <= 0 && { opacity: 0.3 }]}>
                <MaterialIcons name="chevron-left" size={36} color="#FFF" />
              </Pressable>
              <Pressable onPress={() => { if (currentImagePos < imageIndices.length - 1) setViewerIndex(imageIndices[currentImagePos + 1]); }} style={[gStyles.viewerNavBtn, currentImagePos >= imageIndices.length - 1 && { opacity: 0.3 }]}>
                <MaterialIcons name="chevron-right" size={36} color="#FFF" />
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}

      {videoUri ? <VideoPlayerModal uri={videoUri} visible={true} onClose={() => setVideoUri(null)} /> : null}
    </View>
  );
}

const gStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 8 },
  infoCard: { backgroundColor: theme.surface, borderRadius: 14, padding: 16, marginTop: 16, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  infoText: { fontSize: 14, color: theme.textPrimary },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statCard: { flex: 1, borderRadius: 12, padding: 16, alignItems: 'center' },
  statValue: { fontSize: 32, fontWeight: '700' },
  statLabel: { fontSize: 11, color: theme.textSecondary, textTransform: 'uppercase', marginTop: 4 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  attendanceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
  attendanceName: { fontSize: 14, color: theme.textPrimary },
  absentName: { color: theme.error, textDecorationLine: 'line-through' },
  groupCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 12, marginBottom: 8 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  groupTeacher: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },
  groupStudent: { fontSize: 13, color: theme.textSecondary },
  mediaHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addMediaBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addMediaText: { fontSize: 13, color: theme.primary, fontWeight: '600' },
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  mediaItem: { width: '31%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden', position: 'relative', backgroundColor: theme.backgroundSecondary },
  mediaImage: { width: '100%', height: '100%', borderRadius: 10 },
  videoThumb: { backgroundColor: '#1A1A2E', alignItems: 'center', justifyContent: 'center' },
  videoLabel: { color: '#FFF', fontSize: 10, marginTop: 4, fontWeight: '600' },
  mediaDeleteBtn: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  mediaShareBtn: { position: 'absolute', top: 4, left: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  mediaTypeBadge: { position: 'absolute', bottom: 4, left: 4, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  viewerOverlay: { flex: 1, backgroundColor: '#000' },
  viewerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  viewerCounter: { fontSize: 15, color: '#FFF', fontWeight: '600' },
  viewerBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  viewerImage: { width: SCREEN_W, height: SCREEN_H * 0.7 },
  viewerNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  viewerNavBtn: { padding: 8, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.15)' },
  expenseForm: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 12, gap: 8 },
  expenseInput: { backgroundColor: '#FFF', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: theme.border, color: theme.textPrimary },
  pocketChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: theme.border },
  expBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
});
