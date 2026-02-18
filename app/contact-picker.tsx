import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, FlatList, StyleSheet, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useRouter } from 'expo-router';

export default function ContactPickerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, isRTL } = useApp();
  const [contacts, setContacts] = useState<Contacts.Contact[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        router.back();
        return;
      }
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.FirstName, Contacts.Fields.LastName, Contacts.Fields.PhoneNumbers, Contacts.Fields.Nickname],
        sort: Contacts.SortTypes.FirstName,
      });
      setContacts(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const filtered = search
    ? contacts.filter(c => {
        const name = `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase();
        return name.includes(search.toLowerCase());
      })
    : contacts;

  const selectContact = (contact: Contacts.Contact) => {
    // Use global event to pass data back
    const data = {
      firstName: contact.firstName || '',
      lastName: contact.lastName || '',
      nickname: (contact as any).nickname || '',
      phone: contact.phoneNumbers?.[0]?.number || '',
    };
    // Store in global for parent to read
    (global as any).__selectedContact = data;
    router.back();
  };

  return (
    <View style={styles.container}>
      <PageHeader title={t('selectContact')} isRTL={isRTL} />
      <View style={styles.searchBar}>
        <MaterialIcons name="search" size={20} color={theme.textSecondary} />
        <TextInput
          style={[styles.searchInput, isRTL && { textAlign: 'right' }]}
          value={search}
          onChangeText={setSearch}
          placeholder={t('search')}
          placeholderTextColor={theme.textSecondary}
          autoFocus
        />
      </View>
      {loading ? (
        <View style={styles.center}>
          <Text style={styles.loadingText}>Loading contacts...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => item.id || String(idx)}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          renderItem={({ item }) => (
            <Pressable style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]} onPress={() => selectContact(item)}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(item.firstName?.[0] || '?').toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, isRTL && { textAlign: 'right' }]}>
                  {`${item.firstName || ''} ${item.lastName || ''}`.trim() || 'Unknown'}
                </Text>
                {item.phoneNumbers?.[0] && (
                  <Text style={[styles.phone, isRTL && { textAlign: 'right' }]}>{item.phoneNumbers[0].number}</Text>
                )}
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.loadingText}>{t('noData')}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  searchBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 12, paddingHorizontal: 12, height: 42, backgroundColor: theme.backgroundSecondary, borderRadius: 10 },
  searchInput: { flex: 1, fontSize: 15, marginLeft: 8, color: theme.textPrimary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  loadingText: { fontSize: 15, color: theme.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  name: { fontSize: 15, fontWeight: '600', color: theme.textPrimary },
  phone: { fontSize: 13, color: theme.textSecondary, marginTop: 2 },
});
