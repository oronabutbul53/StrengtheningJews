import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useApp, Teacher } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormField, Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function TeacherFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const {
    teachers, students, t, isRTL,
    addTeacher, updateTeacher, getStudentDisplayName, getTeacherName,
  } = useApp();

  const editing = params.id ? teachers.find(tc => tc.id === params.id) : null;

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formWhatsapp, setFormWhatsapp] = useState(false);
  const [formPhoto, setFormPhoto] = useState<string | undefined>();
  const [formReferredByType, setFormReferredByType] = useState<'student' | 'teacher' | 'text' | 'dontKnow' | undefined>();
  const [formReferredById, setFormReferredById] = useState<string | undefined>();
  const [formReferredByText, setFormReferredByText] = useState('');

  useEffect(() => {
    if (editing) {
      setFormName(editing.name);
      setFormPhone(editing.phoneNumber || '');
      setFormWhatsapp(editing.hasWhatsapp);
      setFormPhoto(editing.photo);
      setFormReferredByType(editing.referredByType);
      setFormReferredById(editing.referredById);
      setFormReferredByText(editing.referredByText || '');
    }
  }, [editing?.id]);

  // Listen for selection results
  useEffect(() => {
    const interval = setInterval(() => {
      if ((global as any).__selectedListResult) {
        const result: string[] = (global as any).__selectedListResult;
        delete (global as any).__selectedListResult;
        setFormReferredById(result[0]);
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const handleSave = () => {
    if (!formName.trim()) { Alert.alert('Error', 'Name required'); return; }
    const data = {
      name: formName.trim(),
      phoneNumber: formPhone.trim() || undefined,
      hasWhatsapp: formWhatsapp,
      photo: formPhoto && formPhoto.trim() ? formPhoto : undefined,
      referredByType: formReferredByType,
      referredById: formReferredById,
      referredByText: formReferredByText.trim() || undefined,
    };
    if (editing) { updateTeacher(editing.id, data); }
    else { addTeacher(data); }
    router.back();
  };

  const handlePickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [1, 1], quality: 0.5,
    });
    if (!result.canceled && result.assets[0]) setFormPhoto(result.assets[0].uri);
  };

  return (
    <View style={styles.container}>
      <PageHeader title={editing ? t('editTeacher') : t('addTeacher')} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.photoSection}>
          {formPhoto && formPhoto.trim() ? (
            <Pressable onPress={handlePickPhoto}>
              <Image source={{ uri: formPhoto }} style={styles.photoPreview} />
              <Pressable onPress={() => setFormPhoto(undefined)} style={styles.removePhotoBtn}>
                <MaterialIcons name="close" size={16} color="#FFF" />
              </Pressable>
            </Pressable>
          ) : (
            <Pressable onPress={handlePickPhoto} style={styles.addPhotoBtn}>
              <MaterialIcons name="add-a-photo" size={28} color={theme.textSecondary} />
            </Pressable>
          )}
        </View>

        <FormField label={t('teacherName')} value={formName} onChangeText={setFormName} isRTL={isRTL} required />
        <FormField label={t('phoneNumber')} value={formPhone} onChangeText={setFormPhone} keyboardType="phone-pad" isRTL={isRTL} />

        <Pressable style={[styles.toggleRow, isRTL && { flexDirection: 'row-reverse' }]} onPress={() => setFormWhatsapp(!formWhatsapp)}>
          <Text style={styles.toggleLabel}>{t('hasWhatsapp')}</Text>
          <MaterialIcons name={formWhatsapp ? 'check-box' : 'check-box-outline-blank'} size={24} color={formWhatsapp ? '#25D366' : theme.textSecondary} />
        </Pressable>

        {/* Referred By */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('referredBy')}</Text>
          <View style={styles.chipRow}>
            {(['student', 'teacher', 'text', 'dontKnow'] as const).map(opt => (
              <Pressable key={opt} style={[styles.chip, formReferredByType === opt && styles.chipActive]}
                onPress={() => { setFormReferredByType(opt); setFormReferredById(undefined); setFormReferredByText(''); }}>
                <Text style={[styles.chipText, formReferredByType === opt && styles.chipTextActive]}>
                  {t(opt === 'dontKnow' ? 'dontKnow' : opt === 'text' ? 'customText' : opt)}
                </Text>
              </Pressable>
            ))}
          </View>
          {formReferredByType === 'student' && (
            <Pressable style={styles.selectBtn} onPress={() => router.push({ pathname: '/select-list', params: { mode: 'student', selectedId: formReferredById || '' } } as any)}>
              <Text style={styles.selectBtnText}>{formReferredById ? getStudentDisplayName(formReferredById) : t('selectOption')}</Text>
              <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
            </Pressable>
          )}
          {formReferredByType === 'teacher' && (
            <Pressable style={styles.selectBtn} onPress={() => router.push({ pathname: '/select-list', params: { mode: 'teacher', selectedId: formReferredById || '', excludeId: editing?.id || '' } } as any)}>
              <Text style={styles.selectBtnText}>{formReferredById ? getTeacherName(formReferredById) : t('selectOption')}</Text>
              <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
            </Pressable>
          )}
          {formReferredByType === 'text' && (
            <FormField label="" value={formReferredByText} onChangeText={setFormReferredByText} placeholder={t('customText')} isRTL={isRTL} />
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 8, paddingBottom: 40 }}>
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
  photoSection: { alignItems: 'center', marginBottom: 20 },
  photoPreview: { width: 80, height: 80, borderRadius: 40 },
  removePhotoBtn: { position: 'absolute', top: -2, right: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: theme.error, alignItems: 'center', justifyContent: 'center' },
  addPhotoBtn: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.backgroundSecondary, borderWidth: 2, borderColor: theme.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border, marginBottom: 16 },
  toggleLabel: { fontSize: 15, color: theme.textPrimary },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 13, color: theme.textPrimary, fontWeight: '500' },
  chipTextActive: { color: '#FFF' },
  selectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, backgroundColor: theme.backgroundSecondary, borderRadius: 12, borderWidth: 1, borderColor: theme.border },
  selectBtnText: { fontSize: 15, color: theme.textPrimary },
});
