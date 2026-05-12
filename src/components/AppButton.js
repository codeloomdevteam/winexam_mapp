import React from 'react';
import {
  TouchableOpacity, Text, StyleSheet,
  ActivityIndicator, View,
} from 'react-native';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../constants';

const AppButton = ({
  title, onPress,
  variant = 'primary', // 'primary'|'secondary'|'outline'|'ghost'|'danger'|'success'
  size = 'md',
  loading = false, disabled = false,
  icon, iconRight, style, textStyle, fullWidth = true,
}) => {
  const sz = {
    sm: { py: SPACING.sm,   px: SPACING.md,   fs: FONT_SIZES.sm },
    md: { py: SPACING.md,   px: SPACING.lg,   fs: FONT_SIZES.base },
    lg: { py: SPACING.base, px: SPACING.xl,   fs: FONT_SIZES.lg },
  }[size];

  const V = {
    primary:   { bg: COLORS.primary,   border: COLORS.primary,   text: '#fff' },
    secondary: { bg: COLORS.secondary, border: COLORS.secondary, text: '#fff' },
    outline:   { bg: 'transparent',    border: COLORS.primary,   text: COLORS.primary },
    ghost:     { bg: COLORS.primaryBg, border: 'transparent',    text: COLORS.primary },
    danger:    { bg: COLORS.error,     border: COLORS.error,     text: '#fff' },
    success:   { bg: COLORS.success,   border: COLORS.success,   text: '#fff' },
  }[variant] || { bg: COLORS.primary, border: COLORS.primary, text: '#fff' };

  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[
        styles.btn,
        {
          backgroundColor: isDisabled ? COLORS.textLight : V.bg,
          borderColor:      isDisabled ? COLORS.textLight : V.border,
          paddingVertical:   sz.py,
          paddingHorizontal: sz.px,
        },
        fullWidth && styles.full,
        style,
      ]}
    >
      {loading
        ? <ActivityIndicator color={V.text} size="small" />
        : (
          <View style={styles.row}>
            {icon      && <View style={styles.iconL}>{icon}</View>}
            <Text style={[styles.label, { fontSize: sz.fs, color: V.text }, textStyle]}>
              {title}
            </Text>
            {iconRight && <View style={styles.iconR}>{iconRight}</View>}
          </View>
        )
      }
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn:    { borderRadius: RADIUS.lg, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  full:   { width: '100%' },
  row:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  label:  { fontFamily: FONTS.semiBold, letterSpacing: 0.2 },
  iconL:  { marginRight: SPACING.sm },
  iconR:  { marginLeft:  SPACING.sm },
});

export default AppButton;
