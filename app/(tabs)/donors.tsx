import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useApp, CURRENCY_SYMBOLS } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { useRouter } from 'expo-router';

export default function DonorsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { donors, pockets, t, isRTL, language, getDonorTotalByCurrency, getPocketSummary, deleteDonor } = useApp();

  const [tab, setTab] = useState<'donors' | 'pockets'>('donors');
  const [search, setSearch] = useState('');

  const filteredDonors = useMemo(() => {
    let list = [...donors];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(d => d.name.toLowerCase().includes(q) || (d.phone && d.phone.includes(q)) || (d.email && d.email.toLowerCase().includes(q)));
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [donors, search]);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.headerTitle}>{t('donors')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => router.push(tab === 'donors' ? '/donor-form' as any : '/pocket-form' as any)} style={styles.addBtn}>
              <MaterialIcons name="add" size={20} color="#FFF" />
              <Text style={styles.addBtnText}>{tab === 'donors' ? t('addDonor') : t('addPocket')}</Text>
            </Pressable>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabRow}>
          <Pressable style={[styles.tabBtn, tab === 'donors' && styles.tabBtnActive]} onPress={() => setTab('donors')}>
            <Text style={[styles.tabBtnText, tab === 'donors' && styles.tabBtnTextActive]}>{t('donors')} ({donors.length})</Text>
          </Pressable>
          <Pressable style={[styles.tabBtn, tab === 'pockets' && styles.tabBtnActive]} onPress={() => setTab('pockets')}>
            <Text style={[styles.tabBtnText, tab === 'pockets' && styles.tabBtnTextActive]}>{t('pockets')} ({pockets.length})</Text>
          </Pressable>
        </View>

        {tab === 'donors' ? (
          <>
            <View style={styles.searchWrapper}>
              <View style={styles.searchBar}>
                <MaterialIcons name="search" size={20} color={theme.textSecondary} />
                <TextInput style={[styles.searchInput, isRTL && { textAlign: 'right' }]} value={search} onChangeText={setSearch} placeholder={t('search')} placeholderTextColor={theme.textSecondary} />
                {search !== '' ? <Pressable onPress={() => setSearch('')}><MaterialIcons name="close" size={18} color={theme.textSecondary} /></Pressable> : null}
              </View>
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }} showsVerticalScrollIndicator={false}>
              {filteredDonors.length === 0 ? (
                <View style={styles.emptyState}>
                  <MaterialIcons name="volunteer-activism" size={64} color={theme.border} />
                  <Text style={styles.emptyText}>{t('noDonors')}</Text>
                </View>
              ) : filteredDonors.map(donor => {
                const totals = getDonorTotalByCurrency(donor.id);
                const hasDonations = Object.values(totals).some(v => v > 0);
                return (
                  <Pressable key={donor.id} style={styles.card} onPress={() => router.push({ pathname: '/donor-detail', params: { id: donor.id } } as any)}>
                    <View style={[styles.cardMain, isRTL && { flexDirection: 'row-reverse' }]}>
                      {donor.photo ? (
                        <Image source={{ uri: donor.photo }} style={styles.avatar} contentFit="cover" />
                      ) : (
                        <View style={[styles.avatar, styles.avatarPlaceholder]}>
                          <Text style={styles.avatarText}>{donor.name[0]?.toUpperCase()}</Text>
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardName, isRTL && { textAlign: 'right' }]}>{donor.name}</Text>
                        {donor.phone ? <Text style={[styles.cardSub, isRTL && { textAlign: 'right' }]}>{donor.phone}</Text> : null}
                        {donor.email ? <Text style={[styles.cardSub, isRTL && { textAlign: 'right' }]}>{donor.email}</Text> : null}
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        {hasDonations ? (
                          Object.entries(CURRENCY_SYMBOLS).filter(([code]) => totals[code as keyof typeof totals] > 0).map(([code, sym]) => (
                            <Text key={code} style={styles.totalAmount}>{sym}{totals[code as keyof typeof totals].toLocaleString()}</Text>
                          ))
                        ) : (
                          <Text style={[styles.totalAmount, { color: theme.textSecondary }]}>0</Text>
                        )}
                        <Text style={styles.totalLabel}>{t('totalDonations')}</Text>
                      </View>
                    </View>
                    <View style={[styles.cardActions, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Pressable onPress={() => router.push({ pathname: '/donor-form', params: { id: donor.id } } as any)} style={styles.actionChip}>
                        <MaterialIcons name="edit" size={14} color={theme.primary} />
                        <Text style={styles.actionChipText}>{t('edit')}</Text>
                      </Pressable>
                      <Pressable onPress={() => Alert.alert(t('confirmDelete'), '', [
                        { text: t('cancel'), style: 'cancel' },
                        { text: t('yes'), onPress: () => deleteDonor(donor.id), style: 'destructive' },
                      ])} style={styles.actionChip}>
                        <MaterialIcons name="delete" size={14} color={theme.error} />
                        <Text style={[styles.actionChipText, { color: theme.error }]}>{t('delete')}</Text>
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        ) : (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }} showsVerticalScrollIndicator={false}>
            {pockets.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialIcons name="account-balance-wallet" size={64} color={theme.border} />
                <Text style={styles.emptyText}>{t('noPockets')}</Text>
              </View>
            ) : pockets.map(pocket => {
              const summary = getPocketSummary(pocket.id);
              const sym = CURRENCY_SYMBOLS[pocket.currency] || '$';
              return (
                <Pressable key={pocket.id} style={styles.pocketCard} onPress={() => router.push({ pathname: '/pocket-detail', params: { id: pocket.id } } as any)}>
                  <View style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.pocketName}>{pocket.name}</Text>
                        <View style={styles.currencyTag}>
                          <Text style={styles.currencyTagText}>{sym} {pocket.currency}</Text>
                        </View>
                      </View>
                      <Text style={styles.pocketStarting}>{language === 'he' ? '\u05D4\u05EA\u05D7\u05DC\u05EA\u05D9' : 'Starting'}: {sym}{pocket.startingAmount.toLocaleString()}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.pocketBalance, summary.balance >= 0 ? { color: theme.success } : { color: theme.error }]}>
                        {sym}{summary.balance.toLocaleString()}
                      </Text>
                      <Text style={styles.totalLabel}>{t('balance')}</Text>
                    </View>
                  </View>
                  <View style={[styles.pocketStats, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={[styles.pocketStat, { backgroundColor: theme.success + '15' }]}>
                      <MaterialIcons name="arrow-downward" size={14} color={theme.success} />
                      <Text style={[styles.pocketStatText, { color: theme.success }]}>+{sym}{summary.donations.toLocaleString()}</Text>
                    </View>
                    <View style={[styles.pocketStat, { backgroundColor: theme.error + '15' }]}>
                      <MaterialIcons name="arrow-upward" size={14} color={theme.error} />
                      <Text style={[styles.pocketStatText, { color: theme.error }]}>-{sym}{summary.expenses.toLocaleString()}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.background },
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: theme.textPrimary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  addBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  tabRow: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, backgroundColor: theme.backgroundSecondary, borderRadius: 10, padding: 3 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#FFF', ...theme.shadows.card },
  tabBtnText: { fontSize: 13, fontWeight: '600', color: theme.textSecondary },
  tabBtnTextActive: { color: theme.primary },
  searchWrapper: { paddingHorizontal: 16, marginBottom: 12 },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 40, backgroundColor: theme.backgroundSecondary, borderRadius: 10 },
  searchInput: { flex: 1, fontSize: 14, marginLeft: 8, color: theme.textPrimary },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 16, color: theme.textSecondary },
  card: { backgroundColor: theme.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  cardMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: { backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  cardName: { fontSize: 16, fontWeight: '600', color: theme.textPrimary },
  cardSub: { fontSize: 12, color: theme.textSecondary, marginTop: 1 },
  totalAmount: { fontSize: 18, fontWeight: '700', color: theme.success },
  totalLabel: { fontSize: 10, color: theme.textSecondary, textTransform: 'uppercase' },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.border },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, backgroundColor: theme.backgroundSecondary },
  actionChipText: { fontSize: 12, fontWeight: '600', color: theme.primary },
  pocketCard: { backgroundColor: theme.surface, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  pocketName: { fontSize: 16, fontWeight: '700', color: theme.textPrimary },
  currencyTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: theme.primary + '15' },
  currencyTagText: { fontSize: 11, fontWeight: '600', color: theme.primary },
  pocketStarting: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
  pocketBalance: { fontSize: 20, fontWeight: '700' },
  pocketStats: { flexDirection: 'row', gap: 10, marginTop: 12 },
  pocketStat: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  pocketStatText: { fontSize: 13, fontWeight: '600' },
});
