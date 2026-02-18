import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, CURRENCY_SYMBOLS } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function PocketDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { pockets, donations, expenses, donors, t, isRTL, language, getPocketSummary, getPocketMonthlyLog, addExpense, deleteExpense, deletePocket } = useApp();

  const pocket = pockets.find(p => p.id === params.id);
  const sym = pocket ? (CURRENCY_SYMBOLS[pocket.currency] || '$') : '$';
  const pocketDonations = useMemo(() => donations.filter(d => d.pocketId === params.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [donations, params.id]);
  const pocketExpenses = useMemo(() => expenses.filter(e => e.pocketId === params.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [expenses, params.id]);

  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expAmount, setExpAmount] = useState('');
  const [expReason, setExpReason] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);
  const [expImage, setExpImage] = useState<string | undefined>();
  const [showMonthlyLog, setShowMonthlyLog] = useState(false);

  if (!pocket) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('pocketDetail')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const summary = getPocketSummary(pocket.id);
  const monthlyLog = getPocketMonthlyLog(pocket.id);
  const getDonorName = (donorId: string) => donors.find(d => d.id === donorId)?.name || '\u2014';

  const handleAddExpense = () => {
    const amt = parseFloat(expAmount);
    if (isNaN(amt) || amt <= 0 || !expReason.trim()) { Alert.alert('Error', language === 'he' ? '\u05DE\u05DC\u05D0 \u05E1\u05DB\u05D5\u05DD \u05D5\u05E1\u05D9\u05D1\u05D4' : 'Enter amount and reason'); return; }
    addExpense({ pocketId: pocket.id, amount: amt, reason: expReason.trim(), image: expImage, date: expDate });
    setExpAmount(''); setExpReason(''); setExpImage(undefined); setShowAddExpense(false);
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, quality: 0.5 });
    if (!result.canceled && result.assets[0]) setExpImage(result.assets[0].uri);
  };

  const monthNames: Record<string, string> = {
    '01': language === 'he' ? '\u05D9\u05E0\u05D5\u05D0\u05E8' : 'January',
    '02': language === 'he' ? '\u05E4\u05D1\u05E8\u05D5\u05D0\u05E8' : 'February',
    '03': language === 'he' ? '\u05DE\u05E8\u05E5' : 'March',
    '04': language === 'he' ? '\u05D0\u05E4\u05E8\u05D9\u05DC' : 'April',
    '05': language === 'he' ? '\u05DE\u05D0\u05D9' : 'May',
    '06': language === 'he' ? '\u05D9\u05D5\u05E0\u05D9' : 'June',
    '07': language === 'he' ? '\u05D9\u05D5\u05DC\u05D9' : 'July',
    '08': language === 'he' ? '\u05D0\u05D5\u05D2\u05D5\u05E1\u05D8' : 'August',
    '09': language === 'he' ? '\u05E1\u05E4\u05D8\u05DE\u05D1\u05E8' : 'September',
    '10': language === 'he' ? '\u05D0\u05D5\u05E7\u05D8\u05D5\u05D1\u05E8' : 'October',
    '11': language === 'he' ? '\u05E0\u05D5\u05D1\u05DE\u05D1\u05E8' : 'November',
    '12': language === 'he' ? '\u05D3\u05E6\u05DE\u05D1\u05E8' : 'December',
  };

  return (
    <View style={styles.container}>
      <PageHeader title={pocket.name} isRTL={isRTL} rightAction={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => router.push({ pathname: '/pocket-form', params: { id: pocket.id } } as any)} hitSlop={8}>
            <MaterialIcons name="edit" size={22} color={theme.primary} />
          </Pressable>
          <Pressable onPress={() => Alert.alert(t('confirmDelete'), '', [
            { text: t('cancel'), style: 'cancel' },
            { text: t('yes'), onPress: () => { deletePocket(pocket.id); router.back(); }, style: 'destructive' },
          ])} hitSlop={8}>
            <MaterialIcons name="delete" size={22} color={theme.error} />
          </Pressable>
        </View>
      } />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginBottom: 12 }}>
          <View style={styles.currencyBadge}><Text style={styles.currencyBadgeText}>{sym} {pocket.currency}</Text></View>
        </View>

        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: theme.success + '15' }]}>
            <Text style={[styles.summaryValue, { color: theme.success }]}>+{sym}{summary.donations.toLocaleString()}</Text>
            <Text style={styles.summaryLabel}>{t('donationsList')}</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: theme.error + '15' }]}>
            <Text style={[styles.summaryValue, { color: theme.error }]}>-{sym}{summary.expenses.toLocaleString()}</Text>
            <Text style={styles.summaryLabel}>{t('expensesList')}</Text>
          </View>
        </View>
        <View style={[styles.balanceCard, summary.balance >= 0 ? { borderColor: theme.success } : { borderColor: theme.error }]}>
          <Text style={styles.balanceLabel}>{t('balance')}</Text>
          <Text style={[styles.balanceValue, summary.balance >= 0 ? { color: theme.success } : { color: theme.error }]}>{sym}{summary.balance.toLocaleString()}</Text>
          <Text style={styles.startingText}>{language === 'he' ? '\u05D4\u05EA\u05D7\u05DC\u05EA\u05D9' : 'Starting'}: {sym}{pocket.startingAmount.toLocaleString()}</Text>
        </View>

        {/* Monthly Log Toggle */}
        <Pressable onPress={() => setShowMonthlyLog(!showMonthlyLog)} style={styles.monthlyToggle}>
          <MaterialIcons name="calendar-today" size={18} color={theme.primary} />
          <Text style={styles.monthlyToggleText}>{t('monthlyLog')}</Text>
          <MaterialIcons name={showMonthlyLog ? 'expand-less' : 'expand-more'} size={20} color={theme.textSecondary} />
        </Pressable>

        {showMonthlyLog && monthlyLog.length > 0 ? (
          <View style={styles.monthlyLogContainer}>
            {monthlyLog.map((ml, idx) => {
              const [year, mon] = ml.month.split('-');
              const mName = monthNames[mon] || mon;
              return (
                <View key={ml.month} style={styles.monthCard}>
                  <Text style={styles.monthTitle}>{mName} {year}</Text>
                  <View style={styles.monthRow}>
                    <Text style={styles.monthLabel}>{t('startOfMonth')}:</Text>
                    <Text style={[styles.monthValue, ml.startBalance >= 0 ? { color: theme.success } : { color: theme.error }]}>{sym}{ml.startBalance.toLocaleString()}</Text>
                  </View>
                  {ml.income > 0 ? (
                    <View style={styles.monthRow}>
                      <Text style={styles.monthLabel}>{t('income')}:</Text>
                      <Text style={[styles.monthValue, { color: theme.success }]}>+{sym}{ml.income.toLocaleString()}</Text>
                    </View>
                  ) : null}
                  {ml.outcome > 0 ? (
                    <View style={styles.monthRow}>
                      <Text style={styles.monthLabel}>{t('outcome')}:</Text>
                      <Text style={[styles.monthValue, { color: theme.error }]}>-{sym}{ml.outcome.toLocaleString()}</Text>
                    </View>
                  ) : null}
                  <View style={[styles.monthRow, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 6, marginTop: 4 }]}>
                    <Text style={[styles.monthLabel, { fontWeight: '700' }]}>{t('endOfMonth')}:</Text>
                    <Text style={[styles.monthValue, { fontWeight: '700' }, ml.endBalance >= 0 ? { color: theme.success } : { color: theme.error }]}>{sym}{ml.endBalance.toLocaleString()}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : showMonthlyLog ? <Text style={styles.emptyText}>{t('noData')}</Text> : null}

        {/* Add Expense */}
        <Pressable onPress={() => setShowAddExpense(!showAddExpense)} style={styles.addBtn}>
          <MaterialIcons name="add" size={18} color={theme.error} />
          <Text style={[styles.addBtnText, { color: theme.error }]}>{t('addExpense')}</Text>
        </Pressable>
        {showAddExpense ? (
          <View style={styles.addForm}>
            <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]} value={expAmount} onChangeText={setExpAmount} placeholder={`${t('amount')} (${sym})`} placeholderTextColor={theme.textSecondary} keyboardType="decimal-pad" />
            <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]} value={expReason} onChangeText={setExpReason} placeholder={t('reason')} placeholderTextColor={theme.textSecondary} />
            <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]} value={expDate} onChangeText={setExpDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.textSecondary} />
            <Pressable onPress={handlePickImage} style={styles.imgPickBtn}>
              {expImage ? <Image source={{ uri: expImage }} style={{ width: 60, height: 60, borderRadius: 8 }} /> : <MaterialIcons name="add-photo-alternate" size={24} color={theme.textSecondary} />}
              <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{language === 'he' ? '\u05EA\u05DE\u05D5\u05E0\u05D4 (\u05D0\u05D5\u05E4\u05E6\u05D9\u05D5\u05E0\u05DC\u05D9)' : 'Image (optional)'}</Text>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title={t('cancel')} onPress={() => setShowAddExpense(false)} variant="outline" style={{ flex: 1 }} />
              <Button title={t('save')} onPress={handleAddExpense} style={{ flex: 1 }} />
            </View>
          </View>
        ) : null}

        {/* Expenses List */}
        <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('expensesList')} ({pocketExpenses.length})</Text>
        {pocketExpenses.map(exp => (
          <View key={exp.id} style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]}>
            {exp.image ? <Image source={{ uri: exp.image }} style={{ width: 40, height: 40, borderRadius: 8, marginRight: 10 }} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.rowAmount}>-{sym}{exp.amount.toLocaleString()}</Text>
              <Text style={styles.rowMeta}>{exp.reason} - {exp.date}</Text>
            </View>
            <Pressable onPress={() => Alert.alert(t('confirmDelete'), '', [{ text: t('cancel'), style: 'cancel' }, { text: t('yes'), onPress: () => deleteExpense(exp.id), style: 'destructive' }])} hitSlop={8}>
              <MaterialIcons name="delete" size={18} color={theme.error} />
            </Pressable>
          </View>
        ))}

        {/* Donations List */}
        <Text style={[styles.sectionLabel, { marginTop: 20 }, isRTL && { textAlign: 'right' }]}>{t('donationsList')} ({pocketDonations.length})</Text>
        {pocketDonations.map(d => {
          const dSym = CURRENCY_SYMBOLS[d.currency || 'USD'] || sym;
          return (
            <View key={d.id} style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowAmount, { color: theme.success }]}>+{dSym}{d.amount.toLocaleString()}</Text>
                <Text style={styles.rowMeta}>{getDonorName(d.donorId)} - {d.date} ({d.currency || 'USD'})</Text>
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
  currencyBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: theme.primary + '15' },
  currencyBadgeText: { fontSize: 14, fontWeight: '700', color: theme.primary },
  summaryRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  summaryCard: { flex: 1, borderRadius: 12, padding: 16, alignItems: 'center' },
  summaryValue: { fontSize: 18, fontWeight: '700' },
  summaryLabel: { fontSize: 11, color: theme.textSecondary, textTransform: 'uppercase', marginTop: 4 },
  balanceCard: { borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 2, marginBottom: 16, backgroundColor: theme.surface },
  balanceLabel: { fontSize: 11, color: theme.textSecondary, textTransform: 'uppercase' },
  balanceValue: { fontSize: 32, fontWeight: '700', marginTop: 4 },
  startingText: { fontSize: 12, color: theme.textSecondary, marginTop: 4 },
  monthlyToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', paddingVertical: 10, backgroundColor: theme.primary + '10', borderRadius: 12, marginBottom: 12 },
  monthlyToggleText: { fontSize: 14, fontWeight: '600', color: theme.primary },
  monthlyLogContainer: { marginBottom: 16 },
  monthCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 8 },
  monthTitle: { fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 8 },
  monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  monthLabel: { fontSize: 13, color: theme.textSecondary },
  monthValue: { fontSize: 13, fontWeight: '600' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, justifyContent: 'center', backgroundColor: theme.error + '10', borderRadius: 12, marginBottom: 16 },
  addBtnText: { fontSize: 14, fontWeight: '600' },
  addForm: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 16, gap: 10 },
  input: { backgroundColor: '#FFF', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: theme.textPrimary, borderWidth: 1, borderColor: theme.border },
  imgPickBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  rowAmount: { fontSize: 16, fontWeight: '700', color: theme.error },
  rowMeta: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
});
