import React, { useState } from 'react';
import { View, Text, Pressable, FlatList, StyleSheet, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useRouter } from 'expo-router';

export default function DynamicLinksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { dynamicLinks, events, t, isRTL, language, deleteDynamicLink, archiveDynamicLink, unarchiveDynamicLink } = useApp();
  const [showArchived, setShowArchived] = useState(false);

  const activeLinks = dynamicLinks.filter(l => !l.archived);
  const archivedLinks = dynamicLinks.filter(l => l.archived);
  const displayLinks = showArchived ? archivedLinks : activeLinks;

  return (
    <View style={styles.container}>
      <PageHeader
        title={t('dynamicLinks')}
        isRTL={isRTL}
        rightAction={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => setShowArchived(!showArchived)} style={[styles.archiveToggle, showArchived && { backgroundColor: theme.warning + '20' }]}>
              <MaterialIcons name="archive" size={18} color={showArchived ? theme.warning : theme.textSecondary} />
            </Pressable>
            <Pressable onPress={() => router.push('/link-form' as any)} style={styles.addBtn}>
              <MaterialIcons name="add" size={20} color="#FFF" />
            </Pressable>
          </View>
        }
      />
      <Text style={[styles.hint, isRTL && { textAlign: 'right' }]}>
        {language === 'he'
          ? '\u05D4\u05E9\u05EA\u05DE\u05E9 \u05D1-{firstName}, {lastName}, {displayName}, {phoneNumber}, {lastTeacher}'
          : 'Use {firstName}, {lastName}, {displayName}, {phoneNumber}, {lastTeacher} in URL'}
      </Text>
      {showArchived ? (
        <View style={styles.archivedBanner}>
          <MaterialIcons name="archive" size={16} color={theme.warning} />
          <Text style={styles.archivedBannerText}>{t('archivedLinks')} ({archivedLinks.length})</Text>
        </View>
      ) : null}
      <FlatList
        data={displayLinks}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }}
        renderItem={({ item }) => (
          <View style={[styles.linkCard, item.archived && { opacity: 0.7 }]}>
            <View style={[styles.linkHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.linkTitle, isRTL && { textAlign: 'right' }]}>{item.title}</Text>
                <Text style={[styles.linkUrl, isRTL && { textAlign: 'right' }]} numberOfLines={1}>{item.urlTemplate}</Text>
                {item.eventId ? (
                  <Text style={[styles.linkEvent, isRTL && { textAlign: 'right' }]}>
                    {events.find(e => e.id === item.eventId)?.name || 'Event'}
                  </Text>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => router.push({ pathname: '/link-form', params: { id: item.id } } as any)} hitSlop={8}>
                  <MaterialIcons name="edit" size={18} color={theme.primary} />
                </Pressable>
                <Pressable onPress={() => item.archived ? unarchiveDynamicLink(item.id) : archiveDynamicLink(item.id)} hitSlop={8}>
                  <MaterialIcons name={item.archived ? 'unarchive' : 'archive'} size={18} color={theme.warning} />
                </Pressable>
                <Pressable onPress={() => {
                  Alert.alert(t('confirmDelete'), '', [
                    { text: t('cancel'), style: 'cancel' },
                    { text: t('yes'), onPress: () => deleteDynamicLink(item.id), style: 'destructive' },
                  ]);
                }} hitSlop={8}>
                  <MaterialIcons name="delete" size={18} color={theme.error} />
                </Pressable>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  addBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
  archiveToggle: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 12, color: theme.textSecondary, paddingHorizontal: 16, paddingTop: 12, fontStyle: 'italic' },
  archivedBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 16, marginTop: 8, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: theme.warning + '10', borderRadius: 8 },
  archivedBannerText: { fontSize: 13, fontWeight: '600', color: theme.warning },
  linkCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 10 },
  linkHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  linkTitle: { fontSize: 15, fontWeight: '600', color: theme.textPrimary, marginBottom: 4 },
  linkUrl: { fontSize: 12, color: theme.textSecondary },
  linkEvent: { fontSize: 11, color: theme.primary, marginTop: 4, fontWeight: '500' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: theme.textSecondary, fontSize: 15 },
});
