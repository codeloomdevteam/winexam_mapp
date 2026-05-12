import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../constants';

const AppInput = ({
  label, value, onChangeText, placeholder,
  secureTextEntry, keyboardType = 'default',
  autoCapitalize = 'sentences', error, icon,
  multiline = false, numberOfLines = 1,
  style, inputStyle, editable = true, maxLength,
}) => {
  const [focused,      setFocused]      = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={[styles.wrap, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.field,
        focused && styles.focused,
        error   && styles.errBorder,
        !editable && styles.disabled,
      ]}>
        {icon && <View style={styles.iconWrap}>{icon}</View>}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, icon && { paddingLeft: 0 }, multiline && styles.multi, inputStyle]}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          maxLength={maxLength}
        />
        {secureTextEntry && (
          <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eye}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.err}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap:      { marginBottom: SPACING.md },
  label:     { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  field:     {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.bgInput,
    borderRadius: RADIUS.md, borderWidth: 1.5,
    borderColor: COLORS.border, paddingHorizontal: SPACING.md,
  },
  focused:   { borderColor: COLORS.primary, backgroundColor: COLORS.primaryBg },
  errBorder: { borderColor: COLORS.error },
  disabled:  { opacity: 0.6 },
  iconWrap:  { marginRight: SPACING.sm },
  input:     {
    flex: 1, fontFamily: FONTS.regular,
    fontSize: FONT_SIZES.base, color: COLORS.textPrimary,
    paddingVertical: SPACING.md,
  },
  multi:     { textAlignVertical: 'top', paddingTop: SPACING.md },
  eye:       { padding: SPACING.xs },
  err:       { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.error, marginTop: SPACING.xs },
});

export default AppInput;
