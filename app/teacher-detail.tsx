import React, { useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function TeacherDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const { teachers, t, isRTL, language, getTeacherStats, getTeacherHistory } = useApp();

  const teacher = teachers.find(tc => tc.id === params.id);
  if (!teacher) {
    return (
      <View style={styles.container}>
        <PageHeader title={t('teacherDetail')} isRTL={isRTL} />
        <View style={styles.empty}><Text style={styles.emptyText}>{t('noData')}</Text></View>
      </View>
    );
  }

  const stats = getTeacherStats(teacher.id);
  const history = getTeacherHistory(teacher.id);
  const lastEvent = history.length > 0 ? history[0] : null;

  return (
    <View style={styles.container}>
      <PageHeader
        title={teacher.name}
        isRTL={isRTL}
        rightAction={
          <Pressable onPress={() => router.push({ pathname: '/teacher-form', params: { id: teacher.id } } as any)} hitSlop={8}>
            <MaterialIcons name="edit" size={22} color={theme.primary} />
          </Pressable>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          {teacher.photo && teacher.photo.trim() ? (
            <Image source={{ uri: teacher.photo }} style={{ width: 80, height: 80, borderRadius: 40 }} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{teacher.name[0]?.toUpperCase()}</Text>
            </View>
          )}
          {teacher.phoneNumber ? (
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
              <Pressable onPress={() => Linking.openURL(`tel:${teacher.phoneNumber}`).catch(() => {})} style={styles.contactBtn}>
                <MaterialIcons name="call" size={20} color={theme.success} />
              </Pressable>
              <Pressable onPress={() => Linking.openURL(`sms:${teacher.phoneNumber}`).catch(() => {})} style={styles.contactBtn}>
                <MaterialIcons name="message" size={20} color={theme.primary} />
              </Pressable>
              {teacher.hasWhatsapp ? (
                <Pressable onPress={() => Linking.openURL(`https://wa.me/${teacher.phoneNumber?.replace(/[^0-9+]/g, '')}`).catch(() => {})} style={[styles.contactBtn, { backgroundColor: '#25D36620' }]}>
                  <MaterialIcons name="chat" size={20} color="#25D366" />
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={styles.statGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.eventsCount}</Text>
            <Text style={styles.statLabel}>{t('eventsAttended')}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.learnedWith.length}</Text>
            <Text style={styles.statLabel}>{t('learnedWith')}</Text>
          </View>
        </View>

        {/* Last Event */}
        {lastEvent ? (
          <View style={{ marginTop: 16 }}>
            <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('lastEvent')}</Text>
            <Pressable style={styles.lastEventCard} onPress={() => router.push({ pathname: '/event-history-detail', params: { id: lastEvent.id } } as any)}>
              <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, isRTL && { flexDirection: 'row-reverse' }]}>
                <MaterialIcons name="event" size={20} color={theme.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.lastEventName}>{lastEvent.eventName}</Text>
                  <Text style={styles.lastEventDate}>{lastEvent.date}{lastEvent.time ? ` ${lastEvent.time}` : ''}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
              </View>
            </Pressable>
          </View>
        ) : null}

        {/* View Full History Button */}
        <Pressable
          style={styles.viewHistoryBtn}
          onPress={() => router.push({ pathname: '/person-history', params: { id: teacher.id, type: 'teacher' } } as any)}
        >
          <MaterialIcons name="history" size={18} color={theme.primary} />
          <Text style={styles.viewHistoryText}>{t('viewHistory')} ({history.length})</Text>
        </Pressable>

        {stats.learnedWith.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 16 }, isRTL && { textAlign: 'right' }]}>{t('learnedWith')}</Text>
            {stats.learnedWith.map((name, i) => (
              <Text key={i} style={styles.dateItem}>{name}</Text>
            ))}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, color: theme.textSecondary },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#FFF' },
  contactBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  statGrid: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, alignItems: 'center' },
  statValue: { fontSize: 28, fontWeight: '700', color: theme.primary },
  statLabel: { fontSize: 11, color: theme.textSecondary, textTransform: 'uppercase', marginTop: 4 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  dateItem: { fontSize: 14, color: theme.textPrimary, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: theme.border },
  lastEventCard: { backgroundColor: theme.surface, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: theme.border },
  lastEventName: { fontSize: 15, fontWeight: '600', color: theme.textPrimary },
  lastEventDate: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
  viewHistoryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, marginTop: 16, backgroundColor: theme.primary + '10', borderRadius: 12 },
  viewHistoryText: { fontSize: 14, fontWeight: '600', color: theme.primary },
});
