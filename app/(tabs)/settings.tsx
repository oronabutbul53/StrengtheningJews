import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    trash, language, t, isRTL,
    setLanguage, exportAllData, importAllData,
  } = useApp();

  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');

  const handleExport = async () => {
    try {
      const data = exportAllData();
      if (!data) { Alert.alert('Error', 'Failed to export data'); return; }
      const fileName = `strengthening_jews_backup_${new Date().toISOString().split('T')[0]}.json`;
      const filePath = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(filePath, data);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(filePath, { mimeType: 'application/json', dialogTitle: t('exportData'), UTI: 'public.json' });
      } else {
        await Clipboard.setStringAsync(data);
        Alert.alert(t('exportSuccess'), 'Data copied to clipboard');
      }
    } catch {
      try {
        const data = exportAllData();
        await Clipboard.setStringAsync(data);
        Alert.alert(t('exportSuccess'), 'Data copied to clipboard');
      } catch { Alert.alert('Error', 'Export failed'); }
    }
  };

  const handleImportFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (!result.canceled && result.assets && result.assets[0]) {
        const content = await FileSystem.readAsStringAsync(result.assets[0].uri);
        const success = importAllData(content);
        if (success) Alert.alert(t('importSuccess'));
        else Alert.alert('Error', 'Invalid data format');
      }
    } catch { Alert.alert('Error', 'Could not read file'); }
  };

  const handleImportText = () => {
    if (!importText.trim()) return;
    const success = importAllData(importText.trim());
    if (success) { Alert.alert(t('importSuccess')); setImportText(''); setShowImport(false); }
    else Alert.alert('Error', 'Invalid JSON data');
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.headerTitle}>{t('settings')}</Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Language */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isRTL && { textAlign: 'right' }]}>{t('language')}</Text>
            <View style={styles.langRow}>
              <Pressable style={[styles.langBtn, language === 'en' && styles.langBtnActive]} onPress={() => setLanguage('en')}>
                <Text style={[styles.langBtnText, language === 'en' && styles.langBtnTextActive]}>English</Text>
              </Pressable>
              <Pressable style={[styles.langBtn, language === 'he' && styles.langBtnActive]} onPress={() => setLanguage('he')}>
                <Text style={[styles.langBtnText, language === 'he' && styles.langBtnTextActive]}>עברית</Text>
              </Pressable>
            </View>
          </View>

          {/* Import/Export */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isRTL && { textAlign: 'right' }]}>{t('importData')} / {t('exportData')}</Text>
            <Pressable style={styles.menuItem} onPress={handleExport}>
              <View style={[styles.menuItemContent, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.menuIcon, { backgroundColor: theme.success + '15' }]}>
                  <MaterialIcons name="file-upload" size={20} color={theme.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuItemText, isRTL && { textAlign: 'right' }]}>{t('exportData')}</Text>
                  <Text style={[styles.menuItemSub, isRTL && { textAlign: 'right' }]}>
                    {language === 'he' ? 'ייצוא כקובץ JSON' : 'Export as JSON file'}
                  </Text>
                </View>
                <MaterialIcons name={isRTL ? 'chevron-left' : 'chevron-right'} size={22} color={theme.textSecondary} />
              </View>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={handleImportFile}>
              <View style={[styles.menuItemContent, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.menuIcon, { backgroundColor: theme.primary + '15' }]}>
                  <MaterialIcons name="file-download" size={20} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuItemText, isRTL && { textAlign: 'right' }]}>{t('importData')}</Text>
                  <Text style={[styles.menuItemSub, isRTL && { textAlign: 'right' }]}>
                    {language === 'he' ? 'ייבוא מקובץ' : 'Import from file'}
                  </Text>
                </View>
                <MaterialIcons name={isRTL ? 'chevron-left' : 'chevron-right'} size={22} color={theme.textSecondary} />
              </View>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={() => setShowImport(!showImport)}>
              <View style={[styles.menuItemContent, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.menuIcon, { backgroundColor: theme.info + '15' }]}>
                  <MaterialIcons name="content-paste" size={20} color={theme.info} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuItemText, isRTL && { textAlign: 'right' }]}>{t('importData')}</Text>
                  <Text style={[styles.menuItemSub, isRTL && { textAlign: 'right' }]}>
                    {language === 'he' ? 'ייבוא מטקסט' : 'Import from text/paste'}
                  </Text>
                </View>
                <MaterialIcons name={isRTL ? 'chevron-left' : 'chevron-right'} size={22} color={theme.textSecondary} />
              </View>
            </Pressable>
            {showImport && (
              <View style={{ marginTop: 12 }}>
                <TextInput
                  style={[styles.importInput, isRTL && { textAlign: 'right' }]}
                  multiline
                  value={importText}
                  onChangeText={setImportText}
                  placeholder={language === 'he' ? 'הדבק נתוני JSON כאן...' : 'Paste JSON data here...'}
                  placeholderTextColor={theme.textSecondary}
                />
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <Pressable style={[styles.importBtn, { backgroundColor: theme.backgroundSecondary }]} onPress={() => { setShowImport(false); setImportText(''); }}>
                    <Text style={{ color: theme.textPrimary, fontWeight: '600' }}>{t('cancel')}</Text>
                  </Pressable>
                  <Pressable style={[styles.importBtn, { backgroundColor: theme.primary }]} onPress={handleImportText}>
                    <Text style={{ color: '#FFF', fontWeight: '600' }}>{t('importData')}</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* JSON Editor */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isRTL && { textAlign: 'right' }]}>
              {language === 'he' ? 'עריכת נתונים' : 'Data Editor'}
            </Text>
            <Pressable style={styles.menuItem} onPress={() => router.push('/data-editor' as any)}>
              <View style={[styles.menuItemContent, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.menuIcon, { backgroundColor: theme.warning + '15' }]}>
                  <MaterialIcons name="code" size={20} color={theme.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuItemText, isRTL && { textAlign: 'right' }]}>
                    {language === 'he' ? 'עורך JSON' : 'JSON Editor'}
                  </Text>
                  <Text style={[styles.menuItemSub, isRTL && { textAlign: 'right' }]}>
                    {language === 'he' ? 'עריכה ישירה של כל הנתונים' : 'Directly edit all project data'}
                  </Text>
                </View>
                <MaterialIcons name={isRTL ? 'chevron-left' : 'chevron-right'} size={22} color={theme.textSecondary} />
              </View>
            </Pressable>
          </View>

          {/* Assign Media */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isRTL && { textAlign: 'right' }]}>
              {language === 'he' ? '\u05E9\u05D9\u05D9\u05DA \u05DE\u05D3\u05D9\u05D4' : 'Assign Media'}
            </Text>
            <Pressable style={styles.menuItem} onPress={async () => {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.All,
                quality: 0.7,
              });
              if (!result.canceled && result.assets && result.assets[0]) {
                const asset = result.assets[0];
                const type = asset.type === 'video' ? 'video' : 'image';
                router.push({ pathname: '/media-assign', params: { uri: asset.uri, type } } as any);
              }
            }}>
              <View style={[styles.menuItemContent, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.menuIcon, { backgroundColor: theme.primary + '15' }]}>
                  <MaterialIcons name="add-photo-alternate" size={20} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuItemText, isRTL && { textAlign: 'right' }]}>
                    {language === 'he' ? '\u05E9\u05D9\u05D9\u05DA \u05EA\u05DE\u05D5\u05E0\u05D4 \u05D0\u05D5 \u05E1\u05E8\u05D8\u05D5\u05DF' : 'Assign Image or Video'}
                  </Text>
                  <Text style={[styles.menuItemSub, isRTL && { textAlign: 'right' }]}>
                    {language === 'he' ? '\u05D1\u05D7\u05E8 \u05DE\u05D3\u05D9\u05D4 \u05D5\u05E9\u05D9\u05D9\u05DA \u05DC\u05EA\u05DC\u05DE\u05D9\u05D3, \u05DE\u05D5\u05E8\u05D4, \u05EA\u05D5\u05E8\u05DD \u05D0\u05D5 \u05D0\u05D9\u05E8\u05D5\u05E2' : 'Pick media and assign to student, teacher, donor or event'}
                  </Text>
                </View>
                <MaterialIcons name={isRTL ? 'chevron-left' : 'chevron-right'} size={22} color={theme.textSecondary} />
              </View>
            </Pressable>
          </View>

          {/* Trash */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isRTL && { textAlign: 'right' }]}>{t('trashBin')}</Text>
            <Pressable style={styles.menuItem} onPress={() => router.push('/trash' as any)}>
              <View style={[styles.menuItemContent, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.menuIcon, { backgroundColor: theme.error + '15' }]}>
                  <MaterialIcons name="delete" size={20} color={theme.error} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuItemText, isRTL && { textAlign: 'right' }]}>{t('trashBin')}</Text>
                  <Text style={[styles.menuItemSub, isRTL && { textAlign: 'right' }]}>
                    {trash.length} {language === 'he' ? 'פריטים' : 'items'}
                  </Text>
                </View>
                <MaterialIcons name={isRTL ? 'chevron-left' : 'chevron-right'} size={22} color={theme.textSecondary} />
              </View>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.background },
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: theme.textPrimary },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  langRow: { flexDirection: 'row', gap: 10 },
  langBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: theme.backgroundSecondary, borderWidth: 2, borderColor: theme.border, alignItems: 'center' },
  langBtnActive: { borderColor: theme.primary, backgroundColor: theme.primary + '10' },
  langBtnText: { fontSize: 15, fontWeight: '600', color: theme.textPrimary },
  langBtnTextActive: { color: theme.primary },
  menuItem: { backgroundColor: theme.surface, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: theme.border },
  menuItemContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  menuItemText: { fontSize: 15, fontWeight: '600', color: theme.textPrimary },
  menuItemSub: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
  importInput: { backgroundColor: theme.backgroundSecondary, borderRadius: 12, padding: 14, fontSize: 13, color: theme.textPrimary, minHeight: 120, textAlignVertical: 'top', borderWidth: 1, borderColor: theme.border, fontFamily: 'monospace' },
  importBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
});
