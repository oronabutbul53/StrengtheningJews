import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput, Linking } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, CURRENCY_SYMBOLS, CurrencyCode } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'Dollar', symbol: '$' },
  { code: 'ILS', label: 'Shekel', symbol: '\u20AA' },
  { code: 'EUR', label: 'Euro', symbol: '\u20AC' },
];

export default function DonorDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { donors, donations, pockets, t, isRTL, language, getDonorTotalByCurrency, addDonation, updateDonation, deleteDonation } = useApp();

  const donor = donors.find(d => d.id === params.id);
  const donorDonations = useMemo(() => donations.filter(d => d.donorId === params.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [donations, params.id]);

  const [showAdd, setShowAdd] = useState(false);
  const [amount, setAmount] = useState('');
  const [pocketId, setPocketId] = useState('');
  const [donationDate, setDonationDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [donationCurrency, setDonationCurrency] = useState<CurrencyCode>('USD');

  // Edit mode
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editPocketId, setEditPocketId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editCurrency, setEditCurrency] = useState<CurrencyCode>('USD');

  if (!donor) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('donorDetail')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const totalsByCurrency = getDonorTotalByCurrency(donor.id);

  const handleAddDonation = () => {
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) { Alert.alert('Error', 'Enter valid amount'); return; }
    if (!pocketId) { Alert.alert('Error', language === 'he' ? '\u05D1\u05D7\u05E8 \u05DB\u05D9\u05E1' : 'Select a pocket'); return; }
    addDonation({ donorId: donor.id, amount: amt, pocketId, currency: donationCurrency, date: donationDate, note: note.trim() || undefined });
    setAmount(''); setPocketId(''); setNote(''); setShowAdd(false);
  };

  const startEdit = (donId: string) => {
    const d = donations.find(x => x.id === donId);
    if (!d) return;
    setEditingId(donId);
    setEditAmount(String(d.amount));
    setEditPocketId(d.pocketId);
    setEditDate(d.date);
    setEditNote(d.note || '');
    setEditCurrency(d.currency || 'USD');
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    const amt = parseFloat(editAmount);
    if (isNaN(amt) || amt <= 0) { Alert.alert('Error', 'Enter valid amount'); return; }
    if (!editPocketId) { Alert.alert('Error', language === 'he' ? '\u05D1\u05D7\u05E8 \u05DB\u05D9\u05E1' : 'Select a pocket'); return; }
    updateDonation(editingId, { amount: amt, pocketId: editPocketId, currency: editCurrency, date: editDate, note: editNote.trim() || undefined });
    setEditingId(null);
  };

  const getPocketName = (pid: string) => {
    const p = pockets.find(pk => pk.id === pid);
    if (!p) return '\u2014';
    const sym = CURRENCY_SYMBOLS[p.currency] || '$';
    return `${p.name} (${sym})`;
  };

  return (
    <View style={styles.container}>
      <PageHeader title={donor.name} isRTL={isRTL} rightAction={
        <Pressable onPress={() => router.push({ pathname: '/donor-form', params: { id: donor.id } } as any)} hitSlop={8}>
          <MaterialIcons name="edit" size={22} color={theme.primary} />
        </Pressable>
      } />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          {donor.photo ? (
            <Image source={{ uri: donor.photo }} style={{ width: 80, height: 80, borderRadius: 40 }} />
          ) : (
            <View style={styles.avatarLg}><Text style={styles.avatarLgText}>{donor.name[0]?.toUpperCase()}</Text></View>
          )}
          {/* Totals by currency */}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {CURRENCIES.filter(c => totalsByCurrency[c.code] > 0).map(c => (
              <View key={c.code} style={styles.currencyTotal}>
                <Text style={styles.totalBig}>{c.symbol}{totalsByCurrency[c.code].toLocaleString()}</Text>
                <Text style={styles.totalCurrLabel}>{c.code}</Text>
              </View>
            ))}
            {CURRENCIES.every(c => totalsByCurrency[c.code] === 0) ? (
              <Text style={styles.totalBig}>{language === 'he' ? '\u05D0\u05D9\u05DF \u05EA\u05E8\u05D5\u05DE\u05D5\u05EA' : 'No donations'}</Text>
            ) : null}
          </View>
          <Text style={styles.totalBigLabel}>{t('totalDonations')}</Text>
          {donor.phone ? (
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <Pressable onPress={() => Linking.openURL(`tel:${donor.phone}`).catch(() => {})} style={styles.contactBtn}>
                <MaterialIcons name="call" size={20} color={theme.success} />
              </Pressable>
              <Pressable onPress={() => Linking.openURL(`sms:${donor.phone}`).catch(() => {})} style={styles.contactBtn}>
                <MaterialIcons name="message" size={20} color={theme.primary} />
              </Pressable>
              <Pressable onPress={() => Linking.openURL(`https://wa.me/${donor.phone?.replace(/[^0-9+]/g, '')}`).catch(() => {})} style={[styles.contactBtn, { backgroundColor: '#25D36620' }]}>
                <MaterialIcons name="chat" size={20} color="#25D366" />
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Add Donation */}
        <Pressable onPress={() => setShowAdd(!showAdd)} style={styles.addDonationBtn}>
          <MaterialIcons name="add" size={18} color={theme.primary} />
          <Text style={styles.addDonationText}>{t('addDonation')}</Text>
        </Pressable>
        {showAdd ? (
          <View style={styles.addForm}>
            <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]} value={amount} onChangeText={setAmount} placeholder={t('amount')} placeholderTextColor={theme.textSecondary} keyboardType="decimal-pad" />
            {/* Currency selection */}
            <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('currency')}</Text>
            <View style={styles.chipRow}>
              {CURRENCIES.map(c => (
                <Pressable key={c.code} style={[styles.chip, donationCurrency === c.code && styles.chipActive]} onPress={() => setDonationCurrency(c.code)}>
                  <Text style={[styles.chipText, donationCurrency === c.code && styles.chipTextActive]}>{c.symbol} {c.code}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]} value={donationDate} onChangeText={setDonationDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.textSecondary} />
            <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('selectPocket')}</Text>
            <View style={styles.chipRow}>
              {pockets.map(p => {
                const sym = CURRENCY_SYMBOLS[p.currency] || '$';
                return (
                  <Pressable key={p.id} style={[styles.chip, pocketId === p.id && styles.chipActive]} onPress={() => setPocketId(p.id)}>
                    <Text style={[styles.chipText, pocketId === p.id && styles.chipTextActive]}>{p.name} ({sym})</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]} value={note} onChangeText={setNote} placeholder={language === 'he' ? '\u05D4\u05E2\u05E8\u05D4 (\u05D0\u05D5\u05E4\u05E6\u05D9\u05D5\u05E0\u05DC\u05D9)' : 'Note (optional)'} placeholderTextColor={theme.textSecondary} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title={t('cancel')} onPress={() => setShowAdd(false)} variant="outline" style={{ flex: 1 }} />
              <Button title={t('save')} onPress={handleAddDonation} style={{ flex: 1 }} />
            </View>
          </View>
        ) : null}

        {/* Donations List */}
        <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('donationsList')} ({donorDonations.length})</Text>
        {donorDonations.length === 0 ? (
          <Text style={styles.emptyText}>{t('noData')}</Text>
        ) : donorDonations.map(d => {
          const sym = CURRENCY_SYMBOLS[d.currency || 'USD'] || '$';
          const isEditing = editingId === d.id;

          if (isEditing) {
            return (
              <View key={d.id} style={styles.editForm}>
                <TextInput style={styles.input} value={editAmount} onChangeText={setEditAmount} placeholder={t('amount')} keyboardType="decimal-pad" />
                <Text style={styles.label}>{t('currency')}</Text>
                <View style={styles.chipRow}>
                  {CURRENCIES.map(c => (
                    <Pressable key={c.code} style={[styles.chipSmall, editCurrency === c.code && styles.chipActive]} onPress={() => setEditCurrency(c.code)}>
                      <Text style={[styles.chipText, editCurrency === c.code && styles.chipTextActive]}>{c.symbol}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput style={styles.input} value={editDate} onChangeText={setEditDate} placeholder="YYYY-MM-DD" />
                <Text style={styles.label}>{t('selectPocket')}</Text>
                <View style={styles.chipRow}>
                  {pockets.map(p => (
                    <Pressable key={p.id} style={[styles.chipSmall, editPocketId === p.id && styles.chipActive]} onPress={() => setEditPocketId(p.id)}>
                      <Text style={[styles.chipText, editPocketId === p.id && styles.chipTextActive]}>{p.name}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput style={styles.input} value={editNote} onChangeText={setEditNote} placeholder={language === 'he' ? '\u05D4\u05E2\u05E8\u05D4' : 'Note'} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button title={t('cancel')} onPress={() => setEditingId(null)} variant="outline" style={{ flex: 1 }} />
                  <Button title={t('save')} onPress={handleSaveEdit} style={{ flex: 1 }} />
                </View>
              </View>
            );
          }

          return (
            <View key={d.id} style={[styles.donationRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.donationAmount}>{sym}{d.amount.toLocaleString()}</Text>
                <Text style={styles.donationMeta}>{getPocketName(d.pocketId)} - {d.date}</Text>
                {d.note ? <Text style={styles.donationNote}>{d.note}</Text> : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                {/* Message link for donation */}
                <Pressable onPress={() => router.push({ pathname: '/donation-message', params: { donorId: donor.id, donationId: d.id } } as any)} hitSlop={8}>
                  <MaterialIcons name="chat" size={20} color="#25D366" />
                </Pressable>
                <Pressable onPress={() => startEdit(d.id)} hitSlop={8}>
                  <MaterialIcons name="edit" size={18} color={theme.primary} />
                </Pressable>
                <Pressable onPress={() => Alert.alert(t('confirmDelete'), '', [
                  { text: t('cancel'), style: 'cancel' },
                  { text: t('yes'), onPress: () => deleteDonation(d.id), style: 'destructive' },
                ])} hitSlop={8}>
                  <MaterialIcons name="delete" size={18} color={theme.error} />
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 8 },
  avatarLg: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarLgText: { fontSize: 28, fontWeight: '700', color: '#FFF' },
  currencyTotal: { alignItems: 'center' },
  totalBig: { fontSize: 24, fontWeight: '700', color: theme.success },
  totalCurrLabel: { fontSize: 11, color: theme.textSecondary, fontWeight: '600' },
  totalBigLabel: { fontSize: 12, color: theme.textSecondary, textTransform: 'uppercase', marginTop: 4 },
  contactBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  addDonationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, justifyContent: 'center', backgroundColor: theme.primary + '10', borderRadius: 12, marginBottom: 16 },
  addDonationText: { fontSize: 14, fontWeight: '600', color: theme.primary },
  addForm: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 16, gap: 10 },
  editForm: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 8, gap: 8 },
  input: { backgroundColor: '#FFF', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: theme.textPrimary, borderWidth: 1, borderColor: theme.border },
  label: { fontSize: 12, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: theme.border },
  chipSmall: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 13, color: theme.textPrimary, fontWeight: '500' },
  chipTextActive: { color: '#FFF' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  donationRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  donationAmount: { fontSize: 16, fontWeight: '700', color: theme.success },
  donationMeta: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
  donationNote: { fontSize: 12, color: theme.textPrimary, marginTop: 2, fontStyle: 'italic' },
});
