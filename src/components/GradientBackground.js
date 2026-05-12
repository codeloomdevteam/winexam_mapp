import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../constants';

// White theme — simple solid background, no gradient needed
const GradientBackground = ({ children, style }) => (
  <View style={[styles.container, style]}>
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPage,
  },
});

export default GradientBackground;
