import React, { useState } from 'react';
import { View, Text, Pressable, Modal, ScrollView, StyleSheet, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '@/constants/theme';

interface SelectionModalProps<T> {
  visible: boolean;
  onClose: () => void;
  title: string;
  items: T[];
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  multiSelect?: boolean;
  isRTL?: boolean;
  searchPlaceholder?: string;
}

export function SelectionModal<T>({ visible, onClose, title, items, selectedIds, onSelect, getId, getLabel, multiSelect = false, isRTL, searchPlaceholder }: SelectionModalProps<T>) {
  const [search, setSearch] = useState('');

  React.useEffect(() => {
    if (!visible) {
      setSearch('');
    }
  }, [visible]);

  if (!visible) return null;

  const filtered = items.filter(item =>
    getLabel(item).toLowerCase().includes(search.toLowerCase())
  );

  const toggleItem = (id: string) => {
    if (multiSelect) {
      const newIds = selectedIds.includes(id)
        ? selectedIds.filter(sid => sid !== id)
        : [...selectedIds, id];
      onSelect(newIds);
    } else {
      onSelect([id]);
      onClose();
    }
  };

  return (
    <Modal visible={true} animationType="slide" transparent statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.title}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <MaterialIcons name="close" size={24} color={theme.textSecondary} />
            </Pressable>
          </View>
          <View style={styles.searchContainer}>
            <MaterialIcons name="search" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, isRTL && { textAlign: 'right' }]}
              value={search}
              onChangeText={setSearch}
              placeholder={searchPlaceholder || 'Search...'}
              placeholderTextColor={theme.textSecondary}
            />
          </View>
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {filtered.map(item => {
              const id = getId(item);
              const selected = selectedIds.includes(id);
              return (
                <Pressable
                  key={id}
                  style={[styles.item, isRTL && { flexDirection: 'row-reverse' }, selected && styles.itemSelected]}
                  onPress={() => toggleItem(id)}
                >
                  <Text style={[styles.itemText, isRTL && { textAlign: 'right' }]}>{getLabel(item)}</Text>
                  {selected && <MaterialIcons name="check-circle" size={22} color={theme.primary} />}
                  {!selected && multiSelect && <MaterialIcons name="radio-button-unchecked" size={22} color={theme.border} />}
                </Pressable>
              );
            })}
            {filtered.length === 0 && (
              <Text style={styles.empty}>No items found</Text>
            )}
          </ScrollView>
          {multiSelect && (
            <View style={styles.footer}>
              <Pressable style={styles.doneBtn} onPress={onClose}>
                <Text style={styles.doneBtnText}>Done ({selectedIds.length})</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' },
  container: { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%', minHeight: '40%' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  title: { fontSize: 18, fontWeight: '700', color: theme.textPrimary },
  searchContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginBottom: 8, backgroundColor: theme.backgroundSecondary, borderRadius: 10, paddingHorizontal: 12, height: 42 },
  searchInput: { flex: 1, fontSize: 15, marginLeft: 8, color: theme.textPrimary },
  list: { flex: 1, paddingHorizontal: 20 },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  itemSelected: { backgroundColor: 'rgba(59,130,246,0.05)' },
  itemText: { fontSize: 15, color: theme.textPrimary, flex: 1 },
  empty: { textAlign: 'center', color: theme.textSecondary, marginTop: 20, fontSize: 15 },
  footer: { padding: 20, borderTopWidth: 1, borderTopColor: theme.border },
  doneBtn: { backgroundColor: theme.primary, borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center' },
  doneBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
