import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, TextInput, Share, Linking, Platform, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function ShareEventScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { eventHistory, t, isRTL, language, getStudentTableDisplayName, getTeacherName } = useApp();

  const entry = eventHistory.find(eh => eh.id === params.id);

  const buildMessage = () => {
    if (!entry) return '';
    let msg = '';
    if (entry.groups.length === 0) return language === 'he' ? '\u05D0\u05D9\u05DF \u05E7\u05D1\u05D5\u05E6\u05D5\u05EA' : 'No groups';

    for (const g of entry.groups) {
      const tc = entry.teacherConfirmations?.find(c => c.teacherId === g.teacherId);
      const tIcon = tc ? (tc.status === 'confirmed' ? '\u2705' : tc.status === 'declined' ? '\u274C' : '\u2753') : '\u2753';
      const teacherName = g.teacherId ? getTeacherName(g.teacherId) : (language === 'he' ? '\u05DE\u05D5\u05E8\u05D4' : 'Teacher');

      if (g.studentIds.length === 1) {
        // Single student - same line as teacher
        const sid = g.studentIds[0];
        const att = entry.attendance.find(a => a.studentId === sid);
        const sIcon = att?.status === 'unknown' ? '\u2753' : att?.attended ? '\u2705' : '\u274C';
        msg += `${tIcon} *${teacherName}*: ${sIcon} ${getStudentTableDisplayName(sid)}\n\n`;
      } else {
        msg += `${tIcon} *${teacherName}*:\n`;
        g.studentIds.forEach((sid, idx) => {
          const att = entry.attendance.find(a => a.studentId === sid);
          const sIcon = att?.status === 'unknown' ? '\u2753' : att?.attended ? '\u2705' : '\u274C';
          msg += `   ${idx + 1})${sIcon} ${getStudentTableDisplayName(sid)}\n`;
        });
        msg += '\n';
      }
    }
    return msg.trim();
  };

  const [messageText, setMessageText] = useState(buildMessage);

  if (!entry) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('shareEvent')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const handleShare = async (method: 'share' | 'whatsapp' | 'sms') => {
    try {
      if (method === 'share') {
        await Share.share({ message: messageText });
      } else if (method === 'whatsapp') {
        await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(messageText)}`);
      } else {
        const sep = Platform.OS === 'ios' ? '&' : '?';
        await Linking.openURL(`sms:${sep}body=${encodeURIComponent(messageText)}`);
      }
    } catch {
      Alert.alert('Error');
    }
  };

  return (
    <View style={styles.container}>
      <PageHeader title={`${t('shareEvent')} - ${entry.eventName}`} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>{entry.eventName}</Text>
          <Text style={styles.infoMeta}>{entry.date}{entry.time ? ` ${entry.time}` : ''}</Text>
        </View>

        <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('messageTemplate')}</Text>
        <TextInput
          style={styles.messageArea}
          value={messageText}
          onChangeText={setMessageText}
          multiline
          textAlignVertical="top"
        />

        <View style={styles.shareRow}>
          <Pressable style={[styles.shareBtn, { backgroundColor: theme.primary }]} onPress={() => handleShare('share')}>
            <MaterialIcons name="share" size={20} color="#FFF" />
            <Text style={styles.shareBtnText}>{t('share')}</Text>
          </Pressable>
          <Pressable style={[styles.shareBtn, { backgroundColor: '#25D366' }]} onPress={() => handleShare('whatsapp')}>
            <MaterialIcons name="chat" size={20} color="#FFF" />
            <Text style={styles.shareBtnText}>{t('shareViaWhatsapp')}</Text>
          </Pressable>
        </View>
        <Pressable style={[styles.shareBtn, { backgroundColor: theme.info, marginTop: 10 }]} onPress={() => handleShare('sms')}>
          <MaterialIcons name="message" size={20} color="#FFF" />
          <Text style={styles.shareBtnText}>{t('shareViaSMS')}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary },
  infoCard: { backgroundColor: theme.surface, borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  infoTitle: { fontSize: 16, fontWeight: '700', color: theme.textPrimary },
  infoMeta: { fontSize: 13, color: theme.textSecondary, marginTop: 4 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  messageArea: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, fontSize: 14, color: theme.textPrimary, minHeight: 300, borderWidth: 1, borderColor: theme.border, lineHeight: 22, writingDirection: 'ltr', textAlign: 'left' },
  shareRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  shareBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 12 },
  shareBtnText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
});
