import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, TextInput, Alert, Modal, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { useRouter } from 'expo-router';

export default function DataEditorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { exportAllData, importAllData, t, isRTL, language } = useApp();
  const scrollRef = useRef<ScrollView>(null);

  const [jsonText, setJsonText] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const data = exportAllData();
    try {
      const parsed = JSON.parse(data);
      setJsonText(JSON.stringify(parsed, null, '\t'));
    } catch {
      setJsonText(data);
    }
    setHasChanges(false);
    // Scroll to top after loading
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, 100);
  }, []);

  const handleTextChange = (text: string) => {
    setJsonText(text);
    setHasChanges(true);
  };

  const handleSave = () => {
    try {
      JSON.parse(jsonText);
    } catch {
      Alert.alert(language === 'he' ? '\u05E9\u05D2\u05D9\u05D0\u05D4' : 'Error', language === 'he' ? 'JSON \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF' : 'Invalid JSON format');
      return;
    }
    const success = importAllData(jsonText);
    if (success) {
      setHasChanges(false);
      Alert.alert(language === 'he' ? '\u05E0\u05E9\u05DE\u05E8' : 'Saved', language === 'he' ? '\u05D4\u05E0\u05EA\u05D5\u05E0\u05D9\u05DD \u05E2\u05D5\u05D3\u05DB\u05E0\u05D5 \u05D1\u05D4\u05E6\u05DC\u05D7\u05D4' : 'Data updated successfully');
    } else {
      Alert.alert(language === 'he' ? '\u05E9\u05D2\u05D9\u05D0\u05D4' : 'Error', language === 'he' ? '\u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05D9\u05D9\u05D1\u05D0 \u05D0\u05EA \u05D4\u05E0\u05EA\u05D5\u05E0\u05D9\u05DD' : 'Could not import data');
    }
  };

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonText(JSON.stringify(parsed, null, '\t'));
      setHasChanges(true);
    } catch {
      Alert.alert(language === 'he' ? '\u05E9\u05D2\u05D9\u05D0\u05D4' : 'Error', language === 'he' ? 'JSON \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF - \u05DC\u05D0 \u05E0\u05D9\u05EA\u05DF \u05DC\u05E4\u05E8\u05DE\u05D8' : 'Invalid JSON - cannot format');
    }
  };

  const handleRefresh = () => {
    if (hasChanges) {
      Alert.alert(
        language === 'he' ? '\u05D9\u05E9 \u05E9\u05D9\u05E0\u05D5\u05D9\u05D9\u05DD \u05E9\u05DC\u05D0 \u05E0\u05E9\u05DE\u05E8\u05D5' : 'Unsaved changes',
        language === 'he' ? '\u05DC\u05D8\u05E2\u05D5\u05DF \u05DE\u05D7\u05D3\u05E9? \u05D4\u05E9\u05D9\u05E0\u05D5\u05D9\u05D9\u05DD \u05D9\u05D0\u05D1\u05D3\u05D5' : 'Reload? Changes will be lost',
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('yes'), onPress: () => {
            const data = exportAllData();
            try {
              const parsed = JSON.parse(data);
              setJsonText(JSON.stringify(parsed, null, '\t'));
            } catch { setJsonText(data); }
            setHasChanges(false);
            setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: false }), 100);
          }},
        ]
      );
    } else {
      const data = exportAllData();
      try {
        const parsed = JSON.parse(data);
        setJsonText(JSON.stringify(parsed, null, '\t'));
      } catch { setJsonText(data); }
      setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: false }), 100);
    }
  };

  const fullscreenScrollRef = useRef<ScrollView>(null);

  const editorContent = (ref: React.RefObject<ScrollView>) => (
    <ScrollView ref={ref} style={{ flex: 1 }} showsVerticalScrollIndicator={true} keyboardShouldPersistTaps="handled">
      <TextInput
        style={styles.editor}
        value={jsonText}
        onChangeText={handleTextChange}
        multiline
        textAlignVertical="top"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        scrollEnabled={false}
      />
    </ScrollView>
  );

  if (isFullscreen) {
    return (
      <Modal visible transparent animationType="slide" onRequestClose={() => setIsFullscreen(false)}>
        <SafeAreaView style={styles.fullscreenContainer}>
          <View style={styles.fullscreenHeader}>
            <Pressable onPress={() => setIsFullscreen(false)} style={styles.fullscreenCloseBtn} hitSlop={8}>
              <MaterialIcons name="fullscreen-exit" size={26} color={theme.primary} />
            </Pressable>
            <Text style={styles.fullscreenTitle}>{language === 'he' ? '\u05E2\u05D5\u05E8\u05DA JSON' : 'JSON Editor'}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={handleFormat} style={styles.toolbarBtn} hitSlop={4}>
                <MaterialIcons name="auto-fix-high" size={20} color="#666" />
              </Pressable>
              <Pressable onPress={handleSave} style={[styles.toolbarBtn, hasChanges && styles.toolbarBtnActive]} hitSlop={4}>
                <MaterialIcons name="save" size={20} color={hasChanges ? '#FFF' : '#666'} />
              </Pressable>
            </View>
          </View>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            {editorContent(fullscreenScrollRef)}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <View style={styles.container}>
      <PageHeader
        title={language === 'he' ? '\u05E2\u05D5\u05E8\u05DA JSON' : 'JSON Editor'}
        isRTL={isRTL}
        rightAction={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable onPress={handleRefresh} style={styles.headerBtn} hitSlop={6}>
              <MaterialIcons name="refresh" size={20} color={theme.textSecondary} />
            </Pressable>
            <Pressable onPress={handleFormat} style={styles.headerBtn} hitSlop={6}>
              <MaterialIcons name="auto-fix-high" size={20} color={theme.textSecondary} />
            </Pressable>
            <Pressable onPress={() => setIsFullscreen(true)} style={styles.headerBtn} hitSlop={6}>
              <MaterialIcons name="fullscreen" size={20} color={theme.primary} />
            </Pressable>
          </View>
        }
      />
      {hasChanges ? (
        <View style={styles.changesBanner}>
          <MaterialIcons name="info" size={16} color={theme.warning} />
          <Text style={styles.changesText}>{language === 'he' ? '\u05D9\u05E9 \u05E9\u05D9\u05E0\u05D5\u05D9\u05D9\u05DD \u05E9\u05DC\u05D0 \u05E0\u05E9\u05DE\u05E8\u05D5' : 'Unsaved changes'}</Text>
        </View>
      ) : null}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {editorContent(scrollRef)}
      </KeyboardAvoidingView>
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.bottomBtnOutline}>
          <Text style={styles.bottomBtnOutlineText}>{t('cancel')}</Text>
        </Pressable>
        <Pressable onPress={handleSave} style={[styles.bottomBtnPrimary, !hasChanges && { opacity: 0.5 }]} disabled={!hasChanges}>
          <MaterialIcons name="save" size={18} color="#FFF" />
          <Text style={styles.bottomBtnPrimaryText}>{t('save')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  editor: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#333',
    backgroundColor: '#FFFFFF',
    padding: 14,
    lineHeight: 18,
    textAlign: 'left',
    writingDirection: 'ltr',
    minHeight: 500,
  },
  changesBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: theme.warning + '15' },
  changesText: { fontSize: 12, color: theme.warning, fontWeight: '600' },
  headerBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: theme.backgroundSecondary, alignItems: 'center', justifyContent: 'center' },
  bottomBar: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12, backgroundColor: theme.background, borderTopWidth: 1, borderTopColor: theme.border },
  bottomBtnOutline: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: theme.backgroundSecondary, alignItems: 'center' },
  bottomBtnOutlineText: { fontSize: 15, fontWeight: '600', color: theme.textPrimary },
  bottomBtnPrimary: { flex: 1, flexDirection: 'row', gap: 6, paddingVertical: 14, borderRadius: 12, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
  bottomBtnPrimaryText: { fontSize: 15, fontWeight: '600', color: '#FFF' },
  fullscreenContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  fullscreenHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#F5F5F5', borderBottomWidth: 1, borderBottomColor: '#DDD' },
  fullscreenCloseBtn: { padding: 4 },
  fullscreenTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  toolbarBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: '#E8E8E8', alignItems: 'center', justifyContent: 'center' },
  toolbarBtnActive: { backgroundColor: theme.primary },
});
