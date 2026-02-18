import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocalSearchParams, useRouter } from 'expo-router';

type TargetType = 'student' | 'teacher' | 'donor' | 'history';

export default function MediaAssignScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ uri: string; type: string }>();
  const {
    students, teachers, donors, eventHistory, t, isRTL, language,
    updateStudent, updateTeacher, updateDonor, addEventMedia, getStudentDisplayName,
  } = useApp();

  const mediaUri = params.uri;
  const mediaType = params.type as 'image' | 'video';
  const [search, setSearch] = useState('');
  const [targetType, setTargetType] = useState<TargetType>(mediaType === 'video' ? 'history' : 'student');

  const isVideoOnly = mediaType === 'video';

  const targets = useMemo(() => {
    let list: { id: string; label: string; sub?: string }[] = [];
    if (targetType === 'student') {
      list = students.filter(s => !s.archived).map(s => ({ id: s.id, label: s.displayName, sub: s.phoneNumber }));
    } else if (targetType === 'teacher') {
      list = teachers.filter(tc => !tc.archived).map(tc => ({ id: tc.id, label: tc.name, sub: tc.phoneNumber }));
    } else if (targetType === 'donor') {
      list = donors.map(d => ({ id: d.id, label: d.name, sub: d.phone }));
    } else if (targetType === 'history') {
      list = eventHistory.sort((a, b) => new Date(b.confirmedAt).getTime() - new Date(a.confirmedAt).getTime())
        .map(eh => ({ id: eh.id, label: eh.eventName, sub: eh.date }));
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(i => i.label.toLowerCase().includes(q) || (i.sub && i.sub.toLowerCase().includes(q)));
    }
    return list;
  }, [targetType, students, teachers, donors, eventHistory, search]);

  const handleAssign = (targetId: string) => {
    if (targetType === 'student') {
      updateStudent(targetId, { photo: mediaUri });
    } else if (targetType === 'teacher') {
      updateTeacher(targetId, { photo: mediaUri });
    } else if (targetType === 'donor') {
      updateDonor(targetId, { photo: mediaUri });
    } else if (targetType === 'history') {
      addEventMedia(targetId, { type: mediaType, uri: mediaUri });
    }
    Alert.alert(
      language === 'he' ? '\u05E0\u05E9\u05DE\u05E8' : 'Saved',
      language === 'he' ? '\u05D4\u05DE\u05D3\u05D9\u05D4 \u05E9\u05D5\u05D9\u05DB\u05D4 \u05D1\u05D4\u05E6\u05DC\u05D7\u05D4' : 'Media assigned successfully',
      [{ text: t('ok'), onPress: () => router.back() }]
    );
  };

  const typeOptions: { type: TargetType; icon: string; label: string }[] = isVideoOnly
    ? [{ type: 'history', icon: 'history', label: t('eventHistory') }]
    : [
        { type: 'student', icon: 'person', label: t('students') },
        { type: 'teacher', icon: 'school', label: t('teachers') },
        { type: 'donor', icon: 'volunteer-activism', label: t('donors') },
        { type: 'history', icon: 'history', label: t('eventHistory') },
      ];

  return (
    <View style={styles.container}>
      <PageHeader title={t('assignMedia')} isRTL={isRTL} />
      <View style={styles.previewSection}>
        {mediaType === 'image' && mediaUri ? (
          <Image source={{ uri: mediaUri }} style={styles.preview} contentFit="cover" transition={200} />
        ) : (
          <View style={[styles.preview, { backgroundColor: '#1A1A2E', alignItems: 'center', justifyContent: 'center' }]}>
            <MaterialIcons name="videocam" size={32} color="#FFF" />
            <Text style={{ color: '#FFF', fontSize: 12, marginTop: 4 }}>{t('videoPlayback')}</Text>
          </View>
        )}
      </View>

      {/* Target Type Selection */}
      {!isVideoOnly ? (
        <View style={styles.typeRow}>
          {typeOptions.map(opt => (
            <Pressable key={opt.type} style={[styles.typeBtn, targetType === opt.type && styles.typeBtnActive]} onPress={() => setTargetType(opt.type)}>
              <MaterialIcons name={opt.icon as any} size={18} color={targetType === opt.type ? '#FFF' : theme.textSecondary} />
              <Text style={[styles.typeBtnText, targetType === opt.type && styles.typeBtnTextActive]}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.searchBar}>
        <MaterialIcons name="search" size={20} color={theme.textSecondary} />
        <TextInput style={[styles.searchInput, isRTL && { textAlign: 'right' }]} value={search} onChangeText={setSearch} placeholder={t('search')} placeholderTextColor={theme.textSecondary} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false}>
        {targets.length === 0 ? (
          <View style={{ paddingTop: 40, alignItems: 'center' }}>
            <Text style={{ color: theme.textSecondary }}>{t('noData')}</Text>
          </View>
        ) : targets.map(item => (
          <Pressable key={item.id} style={styles.itemRow} onPress={() => handleAssign(item.id)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemLabel}>{item.label}</Text>
              {item.sub ? <Text style={styles.itemSub}>{item.sub}</Text> : null}
            </View>
            <MaterialIcons name="add-circle" size={22} color={theme.primary} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  previewSection: { alignItems: 'center', padding: 16 },
  preview: { width: 100, height: 100, borderRadius: 12 },
  typeRow: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, gap: 6 },
  typeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10, borderRadius: 10, backgroundColor: theme.backgroundSecondary },
  typeBtnActive: { backgroundColor: theme.primary },
  typeBtnText: { fontSize: 11, fontWeight: '600', color: theme.textSecondary },
  typeBtnTextActive: { color: '#FFF' },
  searchBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 12, paddingHorizontal: 12, height: 42, backgroundColor: theme.backgroundSecondary, borderRadius: 10 },
  searchInput: { flex: 1, fontSize: 15, marginLeft: 8, color: theme.textPrimary },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  itemLabel: { fontSize: 15, fontWeight: '600', color: theme.textPrimary },
  itemSub: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
});
