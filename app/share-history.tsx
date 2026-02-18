import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, TextInput, Alert, Linking, Share, Platform, Switch } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, EventHistoryEntry, Donor } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function ShareHistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ historyId: string }>();
  const { eventHistory, donors, students, t, isRTL, language, getStudentDisplayName, getTeacherName } = useApp();

  const entry = eventHistory.find(eh => eh.id === params.historyId);
  const [selectedDonorId, setSelectedDonorId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [search, setSearch] = useState('');
  const [selectedMediaIndices, setSelectedMediaIndices] = useState<Set<number>>(new Set());
  const [includeAbsent, setIncludeAbsent] = useState(false);
  const [includeNames, setIncludeNames] = useState(false);

  const mediaList = entry?.media || [];

  const filteredDonors = useMemo(() => {
    if (!search) return donors;
    const q = search.toLowerCase();
    return donors.filter(d => d.name.toLowerCase().includes(q));
  }, [donors, search]);

  const selectedDonor = selectedDonorId ? donors.find(d => d.id === selectedDonorId) : null;

  const buildDefaultMessage = (donor: Donor | null, eh: EventHistoryEntry, withAbsent: boolean, withNames: boolean) => {
    const attendedCount = eh.attendance.filter(a => a.attended).length;
    const absentCount = eh.attendance.filter(a => !a.attended).length;
    const teachersList = [...new Set([...eh.groups.map(g => g.teacherId).filter(Boolean), ...(eh.managerId ? [eh.managerId] : [])])].map(id => getTeacherName(id)).join(', ');

    let attendedPart = '';
    if (withNames) {
      const attendedNames = eh.attendance.filter(a => a.attended).map(a => {
        const s = students.find(st => st.id === a.studentId);
        return s ? `${s.firstName} ${s.lastName}` : getStudentDisplayName(a.studentId);
      }).join(', ');
      attendedPart = `${attendedCount}: ${attendedNames || '\u2014'}`;
    } else {
      attendedPart = `${attendedCount}`;
    }

    let absentPart = '';
    if (withAbsent) {
      if (withNames) {
        const absentNames = eh.attendance.filter(a => !a.attended).map(a => {
          const s = students.find(st => st.id === a.studentId);
          return s ? `${s.firstName} ${s.lastName}` : getStudentDisplayName(a.studentId);
        }).join(', ');
        absentPart = `\n\u274C ${language === 'he' ? '\u05DC\u05D0 \u05D4\u05D2\u05D9\u05E2\u05D5' : 'Absent'} (${absentCount}): ${absentNames || '\u2014'}`;
      } else {
        absentPart = `\n\u274C ${language === 'he' ? '\u05DC\u05D0 \u05D4\u05D2\u05D9\u05E2\u05D5' : 'Absent'}: ${absentCount}`;
      }
    }

    if (language === 'he') {
      return `\u05E9\u05DC\u05D5\u05DD ${donor?.name || ''},\n\n\u05E0\u05E9\u05DE\u05D7 \u05DC\u05E9\u05EA\u05E3 \u05D0\u05EA\u05DB\u05DD \u05D1\u05E4\u05E8\u05D8\u05D9 \u05D4\u05D0\u05D9\u05E8\u05D5\u05E2 "${eh.eventName}":\n\n\uD83D\uDCC5 \u05EA\u05D0\u05E8\u05D9\u05DA: ${eh.date}${eh.time ? ` ${eh.time}` : ''}\n\uD83D\uDCCD \u05DE\u05D9\u05E7\u05D5\u05DD: ${eh.location || '\u2014'}\n\n\u2705 \u05D4\u05D2\u05D9\u05E2\u05D5: ${attendedPart}${absentPart}\n\n\uD83D\uDC68\u200D\uD83C\uDFEB \u05DE\u05D5\u05E8\u05D9\u05DD: ${teachersList || '\u2014'}\n\n\u05D1\u05D1\u05E8\u05DB\u05D4`;
    }
    return `Dear ${donor?.name || ''},\n\nWe are happy to share the details of the event "${eh.eventName}":\n\n\uD83D\uDCC5 Date: ${eh.date}${eh.time ? ` ${eh.time}` : ''}\n\uD83D\uDCCD Location: ${eh.location || 'N/A'}\n\n\u2705 Attended: ${attendedPart}${absentPart}\n\n\uD83D\uDC68\u200D\uD83C\uDFEB Teachers: ${teachersList || 'N/A'}\n\nBest regards`;
  };

  const rebuildMessage = (donorId: string | null, withAbsent: boolean, withNames: boolean) => {
    if (entry) {
      const donor = donorId ? donors.find(d => d.id === donorId) || null : null;
      setMessageText(buildDefaultMessage(donor, entry, withAbsent, withNames));
    }
  };

  const handleSelectDonor = (donorId: string) => {
    setSelectedDonorId(donorId);
    rebuildMessage(donorId, includeAbsent, includeNames);
  };

  useMemo(() => {
    if (entry && !messageText) {
      setMessageText(buildDefaultMessage(null, entry, false, false));
    }
  }, [entry?.id]);

  if (!entry) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('shareHistory')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const toggleMediaSelect = (idx: number) => {
    setSelectedMediaIndices(prev => {
      const ns = new Set(prev);
      if (ns.has(idx)) ns.delete(idx); else ns.add(idx);
      return ns;
    });
  };

  const handleShare = async (method: 'share' | 'whatsapp' | 'sms' | 'email') => {
    const msg = messageText;
    const selectedMedia = Array.from(selectedMediaIndices).map(i => mediaList[i]).filter(Boolean);
    const canShare = await Sharing.isAvailableAsync();

    try {
      if (method === 'share') {
        if (selectedMedia.length > 0 && canShare) {
          // Write message + media into a combined share
          // First share the message, then media
          if (selectedMedia.length === 1) {
            // Write message to a temp file and share media with dialog title
            await Sharing.shareAsync(selectedMedia[0].uri, {
              mimeType: selectedMedia[0].type === 'video' ? 'video/*' : 'image/*',
              dialogTitle: msg.substring(0, 200),
            });
          } else {
            await Share.share({ message: msg });
            for (const media of selectedMedia) {
              await Sharing.shareAsync(media.uri, {
                mimeType: media.type === 'video' ? 'video/*' : 'image/*',
              });
            }
          }
        } else {
          await Share.share({ message: msg });
        }
      } else if (method === 'whatsapp') {
        const phone = selectedDonor?.phone?.replace(/[^0-9+]/g, '') || '';
        const encoded = encodeURIComponent(msg);
        const url = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
        await Linking.openURL(url);
        // Share media after text
        if (selectedMedia.length > 0 && canShare) {
          for (const media of selectedMedia) {
            await Sharing.shareAsync(media.uri, {
              mimeType: media.type === 'video' ? 'video/*' : 'image/*',
            });
          }
        }
      } else if (method === 'sms') {
        const phone = selectedDonor?.phone || '';
        const sep = Platform.OS === 'ios' ? '&' : '?';
        await Linking.openURL(`sms:${phone}${sep}body=${encodeURIComponent(msg)}`);
      } else if (method === 'email') {
        const email = selectedDonor?.email || '';
        const subject = encodeURIComponent(entry.eventName);
        await Linking.openURL(`mailto:${email}?subject=${subject}&body=${encodeURIComponent(msg)}`);
      }
    } catch {
      Alert.alert('Error', language === 'he' ? '\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E4\u05EA\u05D5\u05D7' : 'Could not open');
    }
  };

  return (
    <View style={styles.container}>
      <PageHeader title={t('shareHistory')} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.eventCard}>
          <Text style={styles.eventName}>{entry.eventName}</Text>
          <Text style={styles.eventMeta}>{entry.date}{entry.time ? ` ${entry.time}` : ''} - {entry.attendance.filter(a => a.attended).length}/{entry.attendance.length} {t('attended')}</Text>
        </View>

        <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('shareOptions')}</Text>
        <View style={styles.optionRow}>
          <View style={{ flex: 1 }}><Text style={styles.optionLabel}>{t('includeAbsent')}</Text></View>
          <Switch value={includeAbsent} onValueChange={(val) => { setIncludeAbsent(val); rebuildMessage(selectedDonorId, val, includeNames); }} trackColor={{ true: theme.primary }} />
        </View>
        <View style={styles.optionRow}>
          <View style={{ flex: 1 }}><Text style={styles.optionLabel}>{t('showFullNames')}</Text></View>
          <Switch value={includeNames} onValueChange={(val) => { setIncludeNames(val); rebuildMessage(selectedDonorId, includeAbsent, val); }} trackColor={{ true: theme.primary }} />
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 12 }, isRTL && { textAlign: 'right' }]}>{language === 'he' ? '\u05D1\u05D7\u05E8 \u05EA\u05D5\u05E8\u05DD (\u05D0\u05D5\u05E4\u05E6\u05D9\u05D5\u05E0\u05DC\u05D9)' : 'Select Donor (optional)'}</Text>
        {donors.length > 0 ? (
          <>
            <View style={styles.searchBar}>
              <MaterialIcons name="search" size={18} color={theme.textSecondary} />
              <TextInput style={[styles.searchInput, isRTL && { textAlign: 'right' }]} value={search} onChangeText={setSearch} placeholder={t('search')} placeholderTextColor={theme.textSecondary} />
            </View>
            <View style={styles.donorChips}>
              <Pressable style={[styles.donorChip, !selectedDonorId && styles.donorChipActive]} onPress={() => { setSelectedDonorId(null); rebuildMessage(null, includeAbsent, includeNames); }}>
                <Text style={[styles.donorChipText, !selectedDonorId && styles.donorChipTextActive]}>{language === 'he' ? '\u05DC\u05DC\u05D0' : 'None'}</Text>
              </Pressable>
              {filteredDonors.map(d => (
                <Pressable key={d.id} style={[styles.donorChip, selectedDonorId === d.id && styles.donorChipActive]} onPress={() => handleSelectDonor(d.id)}>
                  <Text style={[styles.donorChipText, selectedDonorId === d.id && styles.donorChipTextActive]}>{d.name}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        {mediaList.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('attachMedia')} ({selectedMediaIndices.size}/{mediaList.length})</Text>
            <Text style={styles.mediaHint}>
              {language === 'he' ? '\u05D4\u05DE\u05D3\u05D9\u05D4 \u05E9\u05E0\u05D1\u05D7\u05E8\u05D4 \u05EA\u05E9\u05D5\u05EA\u05E3 \u05D1\u05E9\u05D9\u05EA\u05D5\u05E3' : 'Selected media will be attached to the share'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {mediaList.map((m, idx) => {
                  const isSelected = selectedMediaIndices.has(idx);
                  return (
                    <Pressable key={idx} onPress={() => toggleMediaSelect(idx)} style={[styles.mediaThumb, isSelected && styles.mediaThumbSelected]}>
                      {m.type === 'image' ? (
                        <Image source={{ uri: m.uri }} style={styles.mediaThumbImg} contentFit="cover" />
                      ) : (
                        <View style={[styles.mediaThumbImg, { backgroundColor: '#1A1A2E', alignItems: 'center', justifyContent: 'center' }]}>
                          <MaterialIcons name="videocam" size={20} color="#FFF" />
                        </View>
                      )}
                      {isSelected ? (
                        <View style={styles.mediaCheckmark}><MaterialIcons name="check-circle" size={20} color={theme.success} /></View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </>
        ) : null}

        <Text style={[styles.sectionLabel, { marginTop: 4 }, isRTL && { textAlign: 'right' }]}>{t('messageTemplate')}</Text>
        <TextInput style={[styles.messageArea, isRTL && { textAlign: 'right' }]} value={messageText} onChangeText={setMessageText} multiline textAlignVertical="top" />

        <View style={styles.shareRow}>
          <Pressable style={[styles.shareBtn, { backgroundColor: theme.primary }]} onPress={() => handleShare('share')}>
            <MaterialIcons name="share" size={20} color="#FFF" />
            <Text style={styles.shareBtnText}>{t('shareToApp')}</Text>
          </Pressable>
          <Pressable style={[styles.shareBtn, { backgroundColor: '#25D366' }]} onPress={() => handleShare('whatsapp')}>
            <MaterialIcons name="chat" size={20} color="#FFF" />
            <Text style={styles.shareBtnText}>{t('shareViaWhatsapp')}</Text>
          </Pressable>
        </View>
        <View style={styles.shareRow}>
          <Pressable style={[styles.shareBtn, { backgroundColor: theme.info || '#2196F3' }]} onPress={() => handleShare('sms')}>
            <MaterialIcons name="message" size={20} color="#FFF" />
            <Text style={styles.shareBtnText}>{t('shareViaSMS')}</Text>
          </Pressable>
          <Pressable style={[styles.shareBtn, { backgroundColor: '#D44638' }]} onPress={() => handleShare('email')}>
            <MaterialIcons name="email" size={20} color="#FFF" />
            <Text style={styles.shareBtnText}>{t('shareViaEmail')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary },
  eventCard: { backgroundColor: theme.surface, borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  eventName: { fontSize: 16, fontWeight: '700', color: theme.textPrimary },
  eventMeta: { fontSize: 13, color: theme.textSecondary, marginTop: 4 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
  optionLabel: { fontSize: 14, color: theme.textPrimary },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 36, backgroundColor: theme.backgroundSecondary, borderRadius: 8, marginBottom: 8 },
  searchInput: { flex: 1, fontSize: 13, marginLeft: 6, color: theme.textPrimary },
  donorChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  donorChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.border },
  donorChipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  donorChipText: { fontSize: 13, color: theme.textPrimary, fontWeight: '500' },
  donorChipTextActive: { color: '#FFF' },
  mediaHint: { fontSize: 12, color: theme.textSecondary, fontStyle: 'italic', marginBottom: 8 },
  mediaThumb: { width: 70, height: 70, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  mediaThumbSelected: { borderColor: theme.success },
  mediaThumbImg: { width: '100%', height: '100%' },
  mediaCheckmark: { position: 'absolute', top: 2, right: 2, backgroundColor: '#FFF', borderRadius: 10 },
  messageArea: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, fontSize: 14, color: theme.textPrimary, minHeight: 200, borderWidth: 1, borderColor: theme.border, lineHeight: 22 },
  shareRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  shareBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 12 },
  shareBtnText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
});
