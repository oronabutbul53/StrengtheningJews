import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { useApp, CurrencyCode, CURRENCY_SYMBOLS } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormField, Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'Dollar', symbol: '$' },
  { code: 'ILS', label: 'Shekel', symbol: '\u20AA' },
  { code: 'EUR', label: 'Euro', symbol: '\u20AC' },
];

export default function PocketFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { pockets, t, isRTL, language, addPocket, updatePocket } = useApp();
  const editing = params.id ? pockets.find(p => p.id === params.id) : null;

  const [name, setName] = useState('');
  const [startingAmount, setStartingAmount] = useState('0');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setStartingAmount(String(editing.startingAmount));
      setCurrency(editing.currency || 'USD');
    }
  }, [editing?.id]);

  const handleSave = () => {
    if (!name.trim()) { Alert.alert('Error', 'Name is required'); return; }
    const amt = parseFloat(startingAmount) || 0;
    if (editing) updatePocket(editing.id, { name: name.trim(), startingAmount: amt, currency });
    else addPocket({ name: name.trim(), startingAmount: amt, currency });
    router.back();
  };

  return (
    <View style={styles.container}>
      <PageHeader title={editing ? t('editPocket') : t('addPocket')} isRTL={isRTL} />
      <View style={styles.content}>
        <FormField label={t('pocketName')} value={name} onChangeText={setName} isRTL={isRTL} required />
        <FormField label={t('startingAmount')} value={startingAmount} onChangeText={setStartingAmount} keyboardType="decimal-pad" isRTL={isRTL} />

        <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('currency')}</Text>
        <View style={styles.currencyRow}>
          {CURRENCIES.map(c => (
            <Pressable key={c.code} style={[styles.currencyBtn, currency === c.code && styles.currencyBtnActive]} onPress={() => setCurrency(c.code)}>
              <Text style={[styles.currencySymbol, currency === c.code && styles.currencySymbolActive]}>{c.symbol}</Text>
              <Text style={[styles.currencyLabel, currency === c.code && styles.currencyLabelActive]}>{c.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
          <Button title={t('cancel')} onPress={() => router.back()} variant="outline" style={{ flex: 1 }} />
          <Button title={t('save')} onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: 20 },
  label: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 8 },
  currencyRow: { flexDirection: 'row', gap: 10 },
  currencyBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: theme.backgroundSecondary, borderWidth: 2, borderColor: theme.border, alignItems: 'center' },
  currencyBtnActive: { borderColor: theme.primary, backgroundColor: theme.primary + '10' },
  currencySymbol: { fontSize: 22, fontWeight: '700', color: theme.textPrimary },
  currencySymbolActive: { color: theme.primary },
  currencyLabel: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
  currencyLabelActive: { color: theme.primary, fontWeight: '600' },
});
