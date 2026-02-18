import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormField, Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function LinkFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { dynamicLinks, events, dynamicAttributes, students, t, isRTL, language, addDynamicLink, updateDynamicLink } = useApp();

  const editingLink = params.id ? dynamicLinks.find(l => l.id === params.id) : null;
  const studentDynamicAttrs = dynamicAttributes.filter(a => a.forType === 'student');

  const [linkTitle, setLinkTitle] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [queryParams, setQueryParams] = useState('');
  const [linkEventId, setLinkEventId] = useState<string | undefined>();
  const [activeField, setActiveField] = useState<'url' | 'query'>('url');

  const availableParams = useMemo(() => {
    const base = ['firstName', 'lastName', 'displayName', 'phoneNumber', 'nickname', 'lastTeacher'];
    const dynamic = studentDynamicAttrs.map(a => a.name);
    const personalKeys = new Set<string>();
    students.forEach(s => {
      if (s.personalAttributes) {
        Object.keys(s.personalAttributes).forEach(k => personalKeys.add(k));
      }
    });
    return [...base, ...dynamic, ...Array.from(personalKeys)];
  }, [studentDynamicAttrs, students]);

  useEffect(() => {
    if (editingLink) {
      setLinkTitle(editingLink.title);
      const template = editingLink.urlTemplate || '';
      const qIndex = template.indexOf('?');
      if (qIndex >= 0) {
        setBaseUrl(template.substring(0, qIndex));
        setQueryParams(template.substring(qIndex + 1));
      } else {
        setBaseUrl(template);
        setQueryParams('');
      }
      setLinkEventId(editingLink.eventId);
    }
  }, [editingLink?.id]);

  const handleInsertParam = (param: string) => {
    const token = `{${param}}`;
    if (activeField === 'url') {
      setBaseUrl(prev => prev + token);
    } else {
      setQueryParams(prev => prev + token);
    }
  };

  const handleSave = () => {
    if (!linkTitle.trim() || !baseUrl.trim()) return;
    // Store the raw template - encoding happens at generation time
    const fullUrl = queryParams.trim() ? `${baseUrl.trim()}?${queryParams.trim()}` : baseUrl.trim();
    if (editingLink) {
      updateDynamicLink(editingLink.id, { title: linkTitle.trim(), urlTemplate: fullUrl, eventId: linkEventId });
    } else {
      addDynamicLink({ title: linkTitle.trim(), urlTemplate: fullUrl, eventId: linkEventId });
    }
    router.back();
  };

  // Show the raw template (not URL-encoded) for editing
  const previewUrl = queryParams.trim() ? `${baseUrl}?${queryParams}` : baseUrl;

  return (
    <View style={styles.container}>
      <PageHeader title={editingLink ? t('editLink') : t('addLink')} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <FormField label={t('linkTitle')} value={linkTitle} onChangeText={setLinkTitle} isRTL={isRTL} required />

        <View style={{ marginBottom: 16 }}>
          <View style={[styles.fieldLabelRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.fieldLabel}>{t('baseUrl')} *</Text>
            {activeField === 'url' ? (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>{language === 'he' ? '\u05E4\u05E2\u05D9\u05DC' : 'Active'}</Text>
              </View>
            ) : null}
          </View>
          <Pressable onPress={() => setActiveField('url')}>
            <TextInput
              style={[styles.textArea, isRTL && { textAlign: 'right' }, activeField === 'url' && styles.textAreaActive]}
              value={baseUrl}
              onChangeText={setBaseUrl}
              onFocus={() => setActiveField('url')}
              placeholder="https://example.com/path/{firstName}"
              placeholderTextColor={theme.textSecondary}
              multiline numberOfLines={3} textAlignVertical="top" autoCapitalize="none" autoCorrect={false}
            />
          </Pressable>
        </View>

        <View style={{ marginBottom: 16 }}>
          <View style={[styles.fieldLabelRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.fieldLabel}>{t('queryParams')}</Text>
            {activeField === 'query' ? (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>{language === 'he' ? '\u05E4\u05E2\u05D9\u05DC' : 'Active'}</Text>
              </View>
            ) : null}
          </View>
          <Pressable onPress={() => setActiveField('query')}>
            <TextInput
              style={[styles.textArea, isRTL && { textAlign: 'right' }, activeField === 'query' && styles.textAreaActive]}
              value={queryParams}
              onChangeText={setQueryParams}
              onFocus={() => setActiveField('query')}
              placeholder="name={displayName}&phone={phoneNumber}"
              placeholderTextColor={theme.textSecondary}
              multiline numberOfLines={3} textAlignVertical="top" autoCapitalize="none" autoCorrect={false}
            />
          </Pressable>
        </View>

        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>
            {t('insertParam')} \u2192 {activeField === 'url' ? t('baseUrl') : t('queryParams')}
          </Text>
          <View style={styles.paramGrid}>
            {availableParams.map(attr => (
              <Pressable key={attr} style={styles.paramChip} onPress={() => handleInsertParam(attr)}>
                <Text style={styles.paramChipText}>{`{${attr}}`}</Text>
                <MaterialIcons name="add-circle-outline" size={14} color={theme.primary} />
              </Pressable>
            ))}
          </View>
        </View>

        {previewUrl ? (
          <View style={styles.previewCard}>
            <Text style={[styles.previewLabel, isRTL && { textAlign: 'right' }]}>
              {language === 'he' ? '\u05EA\u05E6\u05D5\u05D2\u05D4 \u05DE\u05E7\u05D3\u05D9\u05DE\u05D4' : 'Preview (raw template)'}
            </Text>
            <Text style={styles.previewUrl} numberOfLines={4}>{previewUrl}</Text>
          </View>
        ) : null}

        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('eventSpecificLink')}</Text>
          <View style={styles.chipRow}>
            <Pressable style={[styles.chip, !linkEventId && styles.chipActive]} onPress={() => setLinkEventId(undefined)}>
              <Text style={[styles.chipText, !linkEventId && styles.chipTextActive]}>{t('general')}</Text>
            </Pressable>
            {events.map(ev => (
              <Pressable key={ev.id} style={[styles.chip, linkEventId === ev.id && styles.chipActive]} onPress={() => setLinkEventId(ev.id)}>
                <Text style={[styles.chipText, linkEventId === ev.id && styles.chipTextActive]}>{ev.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 12, paddingBottom: 40 }}>
          <Button title={t('cancel')} onPress={() => router.back()} variant="outline" style={{ flex: 1 }} />
          <Button title={t('save')} onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: 20 },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  activeBadge: { backgroundColor: theme.primary + '20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  activeBadgeText: { fontSize: 10, color: theme.primary, fontWeight: '700', textTransform: 'uppercase' },
  textArea: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, borderWidth: 1, borderColor: theme.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: theme.textPrimary, minHeight: 80, fontFamily: 'monospace' },
  textAreaActive: { borderColor: theme.primary, borderWidth: 2 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  paramGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  paramChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: theme.backgroundSecondary, borderRadius: 16, borderWidth: 1, borderColor: theme.border },
  paramChipText: { fontSize: 12, color: theme.primary, fontWeight: '600', fontFamily: 'monospace' },
  previewCard: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  previewLabel: { fontSize: 11, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', marginBottom: 6 },
  previewUrl: { fontSize: 12, color: theme.textPrimary, fontFamily: 'monospace', lineHeight: 18 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 13, color: theme.textPrimary, fontWeight: '500' },
  chipTextActive: { color: '#FFF' },
});
