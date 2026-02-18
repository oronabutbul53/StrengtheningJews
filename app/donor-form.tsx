import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormField, Button } from '@/components/ui/FormElements';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function DonorFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { donors, t, isRTL, addDonor, updateDonor } = useApp();
  const editing = params.id ? donors.find(d => d.id === params.id) : null;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setPhone(editing.phone || '');
      setEmail(editing.email || '');
      setPhoto(editing.photo);
    }
  }, [editing?.id]);

  const handleSave = () => {
    if (!name.trim()) { Alert.alert('Error', 'Name is required'); return; }
    const data = { name: name.trim(), phone: phone.trim() || undefined, email: email.trim() || undefined, photo };
    if (editing) updateDonor(editing.id, data);
    else addDonor(data);
    router.back();
  };

  const handlePickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.5 });
    if (!result.canceled && result.assets[0]) setPhoto(result.assets[0].uri);
  };

  return (
    <View style={styles.container}>
      <PageHeader title={editing ? t('editDonor') : t('addDonor')} isRTL={isRTL} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.photoSection}>
          {photo ? (
            <Pressable onPress={handlePickPhoto}>
              <Image source={{ uri: photo }} style={styles.photoPreview} />
              <Pressable onPress={() => setPhoto(undefined)} style={styles.removePhotoBtn}>
                <MaterialIcons name="close" size={16} color="#FFF" />
              </Pressable>
            </Pressable>
          ) : (
            <Pressable onPress={handlePickPhoto} style={styles.addPhotoBtn}>
              <MaterialIcons name="add-a-photo" size={28} color={theme.textSecondary} />
            </Pressable>
          )}
        </View>
        <FormField label={t('donorName')} value={name} onChangeText={setName} isRTL={isRTL} required />
        <FormField label={t('phoneNumber')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" isRTL={isRTL} />
        <FormField label={t('email')} value={email} onChangeText={setEmail} keyboardType="email-address" isRTL={isRTL} />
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
});
