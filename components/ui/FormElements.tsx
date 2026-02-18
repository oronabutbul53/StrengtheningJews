import React from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { theme } from '@/constants/theme';

interface FormFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'numeric';
  multiline?: boolean;
  isRTL?: boolean;
  required?: boolean;
  style?: ViewStyle;
  editable?: boolean;
}

export function FormField({ label, value, onChangeText, placeholder, keyboardType, multiline, isRTL, required, style, editable = true }: FormFieldProps) {
  return (
    <View style={[styles.container, style]}>
      <Text style={[styles.label, isRTL && styles.textRTL]}>
        {label}{required ? ' *' : ''}
      </Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.multiline,
          isRTL && styles.inputRTL,
          !editable && styles.disabled,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={theme.textSecondary}
        keyboardType={keyboardType}
        multiline={multiline}
        editable={editable}
        textAlign={isRTL ? 'right' : 'left'}
      />
    </View>
  );
}

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  icon?: string;
  disabled?: boolean;
  style?: ViewStyle;
  isRTL?: boolean;
}

export function Button({ title, onPress, variant = 'primary', size = 'medium', icon, disabled, style, isRTL }: ButtonProps) {
  const bgColor = variant === 'primary' ? theme.primary
    : variant === 'danger' ? theme.error
    : variant === 'secondary' ? theme.backgroundSecondary
    : variant === 'outline' ? 'transparent'
    : 'transparent';

  const textColor = variant === 'primary' || variant === 'danger' ? '#FFF'
    : variant === 'ghost' ? theme.primary
    : theme.textPrimary;

  const borderColor = variant === 'outline' ? theme.border : 'transparent';

  const heightMap = { small: 36, medium: 44, large: 52 };
  const fontMap = { small: 13, medium: 15, large: 16 };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        {
          backgroundColor: bgColor,
          height: heightMap[size],
          borderColor,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <View style={[styles.buttonContent, isRTL && styles.buttonContentRTL]}>
        {icon && (
          <MaterialIcons name={icon as any} size={size === 'small' ? 16 : 20} color={textColor} style={{ marginRight: isRTL ? 0 : 6, marginLeft: isRTL ? 6 : 0 }} />
        )}
        <Text style={[styles.buttonText, { color: textColor, fontSize: fontMap[size] }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

import { MaterialIcons } from '@expo/vector-icons';

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  textRTL: {
    textAlign: 'right',
  },
  input: {
    backgroundColor: theme.backgroundSecondary,
    borderRadius: theme.borderRadius.medium,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.textPrimary,
    borderWidth: 1,
    borderColor: theme.border,
  },
  inputRTL: {
    textAlign: 'right',
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  disabled: {
    opacity: 0.6,
  },
  button: {
    borderRadius: theme.borderRadius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonContentRTL: {
    flexDirection: 'row-reverse',
  },
  buttonText: {
    fontWeight: '600',
  },
});
