import React, { useState } from 'react';
import { View, Text, Pressable, FlatList, StyleSheet, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/FormElements';

export default function StudentAttributesScreen() {
  const insets = useSafeAreaInsets();
  const { dynamicAttributes, t, isRTL, addDynamicAttribute, deleteDynamicAttribute } = useApp();
  const studentAttrs = dynamicAttributes.filter(a => a.forType === 'student');
  const [newAttrName, setNewAttrName] = useState('');

  return (
    <View style={styles.container}>
      <PageHeader title={t('generalAttributes')} isRTL={isRTL} />
      <View style={{ padding: 16 }}>
        <View style={[styles.addRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <TextInput
            style={[styles.input, { flex: 1 }, isRTL && { textAlign: 'right' }]}
            value={newAttrName}
            onChangeText={setNewAttrName}
            placeholder={t('attributeName')}
            placeholderTextColor={theme.textSecondary}
          />
          <Button
            title={t('addAttribute')}
            onPress={() => {
              if (newAttrName.trim()) {
                addDynamicAttribute({ name: newAttrName.trim(), forType: 'student' });
                setNewAttrName('');
              }
            }}
            size="small"
          />
        </View>
      </View>
      <FlatList
        data={studentAttrs}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        renderItem={({ item }) => (
          <View style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.name, { flex: 1 }, isRTL && { textAlign: 'right' }]}>{item.name}</Text>
            <Pressable onPress={() => deleteDynamicAttribute(item.id)} hitSlop={8}>
              <MaterialIcons name="delete" size={18} color={theme.error} />
            </Pressable>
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
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { backgroundColor: theme.backgroundSecondary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: theme.textPrimary, borderWidth: 1, borderColor: theme.border },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  name: { fontSize: 15, color: theme.textPrimary },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: theme.textSecondary, fontSize: 15 },
});
