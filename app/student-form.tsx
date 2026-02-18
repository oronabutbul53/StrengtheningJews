import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Contacts from 'expo-contacts';
import * as ImagePicker from 'expo-image-picker';
import { useApp, Student } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormField, Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function StudentFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const {
    students, events, teachers, dynamicAttributes, t, isRTL, language,
    addStudent, updateStudent, getStudentDisplayName, getTeacherName,
    addStudentToExistingEvents,
  } = useApp();

  const editingStudent = params.id ? students.find(s => s.id === params.id) : null;
  const studentDynamicAttrs = dynamicAttributes.filter(a => a.forType === 'student');

  const [formFirstName, setFormFirstName] = useState('');
  const [formLastName, setFormLastName] = useState('');
  const [formNickname, setFormNickname] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formTableDisplayName, setFormTableDisplayName] = useState('');
  const [formPhoto, setFormPhoto] = useState<string | undefined>();
  const [formReferredByType, setFormReferredByType] = useState<'student' | 'teacher' | 'text' | 'dontKnow' | undefined>();
  const [formReferredById, setFormReferredById] = useState<string | undefined>();
  const [formReferredByText, setFormReferredByText] = useState('');
  const [formDynamicAttrs, setFormDynamicAttrs] = useState<Record<string, string>>({});
  const [formPersonalAttrs, setFormPersonalAttrs] = useState<Record<string, string>>({});
  const [newPersonalAttrName, setNewPersonalAttrName] = useState('');
  const [newPersonalAttrValue, setNewPersonalAttrValue] = useState('');
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);

  useEffect(() => {
    if (editingStudent) {
      setFormFirstName(editingStudent.firstName || '');
      setFormLastName(editingStudent.lastName || '');
      setFormNickname(editingStudent.nickname || '');
      setFormPhone(editingStudent.phoneNumber || '');
      setFormTableDisplayName(editingStudent.tableDisplayName || '');
      setFormPhoto(editingStudent.photo);
      setFormReferredByType(editingStudent.referredByType);
      setFormReferredById(editingStudent.referredById);
      setFormReferredByText(editingStudent.referredByText || '');
      setFormDynamicAttrs(editingStudent.dynamicAttributes || {});
      setFormPersonalAttrs(editingStudent.personalAttributes || {});
    }
  }, [editingStudent?.id]);

  // Listen for selection results from select-list page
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

  // Listen for contact picker results
  useEffect(() => {
    const interval = setInterval(() => {
      if ((global as any).__selectedContact) {
        const data = (global as any).__selectedContact;
        delete (global as any).__selectedContact;
        if (data.firstName) setFormFirstName(data.firstName);
        if (data.lastName) setFormLastName(data.lastName);
        if (data.nickname) setFormNickname(data.nickname);
        if (data.phone) setFormPhone(data.phone);
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const handleSave = () => {
    if (!formFirstName.trim()) {
      Alert.alert('Error', 'First name is required');
      return;
    }
    const displayName = formNickname.trim() || formFirstName.trim();
    const data = {
      firstName: formFirstName.trim(),
      lastName: formLastName.trim(),
      nickname: formNickname.trim() || undefined,
      phoneNumber: formPhone.trim(),
      displayName,
      tableDisplayName: formTableDisplayName.trim() || undefined,
      photo: formPhoto,
      referredByType: formReferredByType,
      referredById: formReferredById,
      referredByText: formReferredByText.trim() || undefined,
      dynamicAttributes: formDynamicAttrs,
      personalAttributes: formPersonalAttrs,
    };
    if (editingStudent) {
      updateStudent(editingStudent.id, data);
    } else {
      const newS = addStudent(data);
      if (selectedEventIds.length > 0) {
        addStudentToExistingEvents(newS.id, selectedEventIds);
      }
    }
    router.back();
  };

  const handlePickContact = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('contactPermissionTitle'), t('contactPermissionMsg'));
        return;
      }
      if (typeof Contacts.presentContactPickerAsync === 'function') {
        try {
          const result = await Contacts.presentContactPickerAsync();
          if (result) {
            const contact = result as any;
            if (contact.firstName) setFormFirstName(contact.firstName);
            if (contact.lastName) setFormLastName(contact.lastName);
            if (contact.nickname) setFormNickname(contact.nickname);
            if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
              setFormPhone(contact.phoneNumbers[0].number || '');
            }
            return;
          }
        } catch {}
      }
      router.push('/contact-picker' as any);
    } catch {
      router.push('/contact-picker' as any);
    }
  };

  const handlePickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled && result.assets[0]) {
      setFormPhoto(result.assets[0].uri);
    }
  };

  return (
    <View style={styles.container}>
      <PageHeader title={editingStudent ? t('editStudent') : t('addStudent')} isRTL={isRTL} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!editingStudent && (
          <Button
            title={t('selectContact')}
            onPress={handlePickContact}
            variant="outline"
            icon="contacts"
            style={{ marginBottom: 16 }}
            isRTL={isRTL}
          />
        )}

        <View style={styles.photoSection}>
          {formPhoto ? (
            <Pressable onPress={handlePickPhoto}>
              <Image source={{ uri: formPhoto }} style={styles.photoPreview} />
              <Pressable onPress={() => setFormPhoto(undefined)} style={styles.removePhotoBtn}>
                <MaterialIcons name="close" size={16} color="#FFF" />
              </Pressable>
            </Pressable>
          ) : (
            <Pressable onPress={handlePickPhoto} style={styles.addPhotoBtn}>
              <MaterialIcons name="add-a-photo" size={28} color={theme.textSecondary} />
              <Text style={styles.addPhotoText}>{t('addPhoto')}</Text>
            </Pressable>
          )}
        </View>

        <FormField label={t('firstName')} value={formFirstName} onChangeText={setFormFirstName} isRTL={isRTL} required />
        <FormField label={t('lastName')} value={formLastName} onChangeText={setFormLastName} isRTL={isRTL} />
        <FormField label={t('nickname')} value={formNickname} onChangeText={setFormNickname} isRTL={isRTL} />
        <FormField label={t('phoneNumber')} value={formPhone} onChangeText={setFormPhone} keyboardType="phone-pad" isRTL={isRTL} />
        <FormField label={t('tableDisplayName')} value={formTableDisplayName} onChangeText={setFormTableDisplayName} isRTL={isRTL} />

        {/* Referred By */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('referredBy')}</Text>
          <View style={styles.chipRow}>
            {(['student', 'teacher', 'text', 'dontKnow'] as const).map(opt => (
              <Pressable
                key={opt}
                style={[styles.chip, formReferredByType === opt && styles.chipActive]}
                onPress={() => { setFormReferredByType(opt); setFormReferredById(undefined); setFormReferredByText(''); }}
              >
                <Text style={[styles.chipText, formReferredByType === opt && styles.chipTextActive]}>
                  {t(opt === 'dontKnow' ? 'dontKnow' : opt === 'text' ? 'customText' : opt)}
                </Text>
              </Pressable>
            ))}
          </View>
          {formReferredByType === 'student' && (
            <Pressable
              style={styles.selectBtn}
              onPress={() => router.push({ pathname: '/select-list', params: { mode: 'student', selectedId: formReferredById || '', excludeId: editingStudent?.id || '' } } as any)}
            >
              <Text style={styles.selectBtnText}>
                {formReferredById ? getStudentDisplayName(formReferredById) : t('selectOption')}
              </Text>
              <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
            </Pressable>
          )}
          {formReferredByType === 'teacher' && (
            <Pressable
              style={styles.selectBtn}
              onPress={() => router.push({ pathname: '/select-list', params: { mode: 'teacher', selectedId: formReferredById || '' } } as any)}
            >
              <Text style={styles.selectBtnText}>
                {formReferredById ? getTeacherName(formReferredById) : t('selectOption')}
              </Text>
              <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
            </Pressable>
          )}
          {formReferredByType === 'text' && (
            <FormField label="" value={formReferredByText} onChangeText={setFormReferredByText} placeholder={t('customText')} isRTL={isRTL} />
          )}
        </View>

        {/* Dynamic Attributes */}
        {studentDynamicAttrs.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('generalAttributes')}</Text>
            {studentDynamicAttrs.map(attr => (
              <FormField
                key={attr.id}
                label={attr.name}
                value={formDynamicAttrs[attr.name] || ''}
                onChangeText={v => setFormDynamicAttrs(prev => ({ ...prev, [attr.name]: v }))}
                isRTL={isRTL}
              />
            ))}
          </View>
        )}

        {/* Personal Attributes */}
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('personalAttributes')}</Text>
          {Object.entries(formPersonalAttrs).map(([key, val]) => (
            <View key={key} style={[styles.attrRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={{ flex: 1 }}>
                <FormField label={key} value={val} onChangeText={v => setFormPersonalAttrs(prev => ({ ...prev, [key]: v }))} isRTL={isRTL} />
              </View>
              <Pressable onPress={() => { const cp = { ...formPersonalAttrs }; delete cp[key]; setFormPersonalAttrs(cp); }} style={{ paddingTop: 24, paddingLeft: 8 }}>
                <MaterialIcons name="remove-circle" size={20} color={theme.error} />
              </Pressable>
            </View>
          ))}
          <View style={[styles.addAttrRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <TextInput style={[styles.attrInput, isRTL && { textAlign: 'right' }]} value={newPersonalAttrName} onChangeText={setNewPersonalAttrName} placeholder={t('attributeName')} placeholderTextColor={theme.textSecondary} />
            <TextInput style={[styles.attrInput, isRTL && { textAlign: 'right' }]} value={newPersonalAttrValue} onChangeText={setNewPersonalAttrValue} placeholder={t('attributeValue')} placeholderTextColor={theme.textSecondary} />
            <Pressable onPress={() => { if (newPersonalAttrName.trim()) { setFormPersonalAttrs(prev => ({ ...prev, [newPersonalAttrName.trim()]: newPersonalAttrValue })); setNewPersonalAttrName(''); setNewPersonalAttrValue(''); } }} style={styles.addAttrBtn}>
              <MaterialIcons name="add" size={20} color={theme.primary} />
            </Pressable>
          </View>
        </View>

        {/* Add to existing events (only for new students) */}
        {!editingStudent && events.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <Text style={[styles.sectionLabel, isRTL && { textAlign: 'right' }]}>{t('addToExisting')}</Text>
            {events.map(ev => {
              const selected = selectedEventIds.includes(ev.id);
              return (
                <Pressable key={ev.id} style={[styles.eventCheckRow, isRTL && { flexDirection: 'row-reverse' }]} onPress={() => {
                  setSelectedEventIds(prev => selected ? prev.filter(id => id !== ev.id) : [...prev, ev.id]);
                }}>
                  <MaterialIcons name={selected ? 'check-box' : 'check-box-outline-blank'} size={22} color={selected ? theme.primary : theme.textSecondary} />
                  <Text style={styles.eventCheckText}>{ev.name}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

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
  sectionLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  photoSection: { alignItems: 'center', marginBottom: 20 },
  photoPreview: { width: 100, height: 100, borderRadius: 50 },
  removePhotoBtn: { position: 'absolute', top: -4, right: -4, width: 24, height: 24, borderRadius: 12, backgroundColor: theme.error, alignItems: 'center', justifyContent: 'center' },
  addPhotoBtn: { width: 100, height: 100, borderRadius: 50, backgroundColor: theme.backgroundSecondary, borderWidth: 2, borderColor: theme.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { fontSize: 11, color: theme.textSecondary, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 13, color: theme.textPrimary, fontWeight: '500' },
  chipTextActive: { color: '#FFF' },
  selectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, backgroundColor: theme.backgroundSecondary, borderRadius: 12, borderWidth: 1, borderColor: theme.border },
  selectBtnText: { fontSize: 15, color: theme.textPrimary },
  attrRow: { flexDirection: 'row', alignItems: 'flex-start' },
  addAttrRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  attrInput: { flex: 1, backgroundColor: theme.backgroundSecondary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: theme.textPrimary, borderWidth: 1, borderColor: theme.border },
  addAttrBtn: { padding: 8, borderRadius: 8, backgroundColor: theme.backgroundSecondary },
  eventCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
  eventCheckText: { fontSize: 15, color: theme.textPrimary },
});
