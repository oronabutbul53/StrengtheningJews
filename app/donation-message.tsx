import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, TextInput, Alert, Linking, Platform, Share } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, CURRENCY_SYMBOLS } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function DonationMessageScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ donorId: string; donationId: string }>();
  const { donors, donations, pockets, t, isRTL, language } = useApp();

  const donor = donors.find(d => d.id === params.donorId);
  const donation = donations.find(d => d.id === params.donationId);

  const donorAttrs = useMemo(() => {
    if (!donor) return [];
    const attrs: { key: string; label: string; value: string }[] = [
      { key: 'donorName', label: language === 'he' ? '\u05E9\u05DD \u05EA\u05D5\u05E8\u05DD' : 'Donor Name', value: donor.name },
    ];
    if (donor.phone) attrs.push({ key: 'donorPhone', label: language === 'he' ? '\u05D8\u05DC\u05E4\u05D5\u05DF' : 'Phone', value: donor.phone });
    if (donor.email) attrs.push({ key: 'donorEmail', label: language === 'he' ? '\u05D0\u05D9\u05DE\u05D9\u05D9\u05DC' : 'Email', value: donor.email });
    return attrs;
  }, [donor, language]);

  const donationAttrs = useMemo(() => {
    if (!donation) return [];
    const sym = CURRENCY_SYMBOLS[donation.currency || 'USD'] || '$';
    const pocket = pockets.find(p => p.id === donation.pocketId);
    const attrs: { key: string; label: string; value: string }[] = [
      { key: 'amount', label: language === 'he' ? '\u05E1\u05DB\u05D5\u05DD' : 'Amount', value: `${sym}${donation.amount.toLocaleString()}` },
      { key: 'currency', label: language === 'he' ? '\u05DE\u05D8\u05D1\u05E2' : 'Currency', value: donation.currency || 'USD' },
      { key: 'date', label: language === 'he' ? '\u05EA\u05D0\u05E8\u05D9\u05DA' : 'Date', value: donation.date },
      { key: 'pocket', label: language === 'he' ? '\u05DB\u05D9\u05E1' : 'Pocket', value: pocket?.name || '\u2014' },
    ];
    if (donation.note) attrs.push({ key: 'note', label: language === 'he' ? '\u05D4\u05E2\u05E8\u05D4' : 'Note', value: donation.note });
    return attrs;
  }, [donation, pockets, language]);

  const buildDefault = () => {
    if (!donor || !donation) return '';
    const sym = CURRENCY_SYMBOLS[donation.currency || 'USD'] || '$';
    const pocket = pockets.find(p => p.id === donation.pocketId);
    if (language === 'he') {
      return `\u05E9\u05DC\u05D5\u05DD ${donor.name},\n\n\u05EA\u05D5\u05D3\u05D4 \u05E8\u05D1\u05D4 \u05E2\u05DC \u05EA\u05E8\u05D5\u05DE\u05EA\u05DA \u05D1\u05E1\u05DA ${sym}${donation.amount.toLocaleString()}.\n\n\uD83D\uDCC5 \u05EA\u05D0\u05E8\u05D9\u05DA: ${donation.date}\n\uD83D\uDCB0 \u05DB\u05D9\u05E1: ${pocket?.name || '\u2014'}\n${donation.note ? `\uD83D\uDCDD \u05D4\u05E2\u05E8\u05D4: ${donation.note}\n` : ''}\n\u05D1\u05D1\u05E8\u05DB\u05D4`;
    }
    return `Dear ${donor.name},\n\nThank you for your generous donation of ${sym}${donation.amount.toLocaleString()}.\n\n\uD83D\uDCC5 Date: ${donation.date}\n\uD83D\uDCB0 Pocket: ${pocket?.name || 'N/A'}\n${donation.note ? `\uD83D\uDCDD Note: ${donation.note}\n` : ''}\nBest regards`;
  };

  const [messageText, setMessageText] = useState(buildDefault);

  const insertAttr = (value: string) => {
    setMessageText(prev => prev + value);
  };

  if (!donor || !donation) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('message')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const handleSend = async (method: 'whatsapp' | 'sms' | 'share') => {
    const msg = messageText;
    try {
      if (method === 'whatsapp') {
        const phone = donor.phone?.replace(/[^0-9+]/g, '') || '';
        const url = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
        await Linking.openURL(url);
      } else if (method === 'sms') {
        const phone = donor.phone || '';
        const sep = Platform.OS === 'ios' ? '&' : '?';
        await Linking.openURL(`sms:${phone}${sep}body=${encodeURIComponent(msg)}`);
      } else {
        await Share.share({ message: msg });
      }
    } catch {
      Alert.alert('Error', language === 'he' ? '\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E4\u05EA\u05D5\u05D7' : 'Could not open');
    }
  };

  return (
    <View style={styles.container}>
      <PageHeader title={language === 'he' ? '\u05D4\u05D5\u05D3\u05E2\u05D4 \u05DC\u05EA\u05D5\u05E8\u05DD' : 'Message Donor'} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Donor Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>{donor.name}</Text>
          <Text style={styles.infoSub}>{CURRENCY_SYMBOLS[donation.currency || 'USD']}{donation.amount.toLocaleString()} - {donation.date}</Text>
        </View>

        {/* Insert Attributes */}
        <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{language === 'he' ? '\u05D4\u05DB\u05E0\u05E1 \u05DE\u05D0\u05E4\u05D9\u05D9\u05DF \u05EA\u05D5\u05E8\u05DD' : 'Insert Donor Attributes'}</Text>
        <View style={styles.attrRow}>
          {donorAttrs.map(a => (
            <Pressable key={a.key} onPress={() => insertAttr(a.value)} style={styles.attrChip}>
              <Text style={styles.attrChipText}>{a.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 12 }, isRTL && { textAlign: 'right' }]}>{language === 'he' ? '\u05D4\u05DB\u05E0\u05E1 \u05DE\u05D0\u05E4\u05D9\u05D9\u05DF \u05EA\u05E8\u05D5\u05DE\u05D4' : 'Insert Donation Attributes'}</Text>
        <View style={styles.attrRow}>
          {donationAttrs.map(a => (
            <Pressable key={a.key} onPress={() => insertAttr(a.value)} style={styles.attrChip}>
              <Text style={styles.attrChipText}>{a.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Message */}
        <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('messageTemplate')}</Text>
        <TextInput
          style={[styles.messageArea, isRTL && { textAlign: 'right' }]}
          value={messageText}
          onChangeText={setMessageText}
          multiline
          textAlignVertical="top"
        />

        {/* Send buttons */}
        <View style={styles.sendRow}>
          <Pressable style={[styles.sendBtn, { backgroundColor: '#25D366' }]} onPress={() => handleSend('whatsapp')}>
            <MaterialIcons name="chat" size={20} color="#FFF" />
            <Text style={styles.sendBtnText}>{t('shareViaWhatsapp')}</Text>
          </Pressable>
          <Pressable style={[styles.sendBtn, { backgroundColor: theme.primary }]} onPress={() => handleSend('sms')}>
            <MaterialIcons name="message" size={20} color="#FFF" />
            <Text style={styles.sendBtnText}>{t('shareViaSMS')}</Text>
          </Pressable>
        </View>
        <Pressable style={[styles.sendBtn, { backgroundColor: theme.textSecondary, marginTop: 10 }]} onPress={() => handleSend('share')}>
          <MaterialIcons name="share" size={20} color="#FFF" />
          <Text style={styles.sendBtnText}>{t('share')}</Text>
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
  infoSub: { fontSize: 13, color: theme.success, marginTop: 4, fontWeight: '600' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  attrRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  attrChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: theme.primary + '15' },
  attrChipText: { fontSize: 12, color: theme.primary, fontWeight: '600' },
  messageArea: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, fontSize: 14, color: theme.textPrimary, minHeight: 200, borderWidth: 1, borderColor: theme.border, lineHeight: 22 },
  sendRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  sendBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 12 },
  sendBtnText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
});
