import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants';

// ============================================================
// UUID MANAGEMENT - Each device gets a permanent UUID
// ============================================================
export const getOrCreateUUID = async () => {
  try {
    let uuid = await AsyncStorage.getItem(STORAGE_KEYS.USER_UUID);
    if (!uuid) {
      // Generate UUID v4
      uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
      await AsyncStorage.setItem(STORAGE_KEYS.USER_UUID, uuid);
    }
    return uuid;
  } catch (e) {
    console.error('UUID error:', e);
    return null;
  }
};

// ============================================================
// ELIGIBLE CATEGORIES - Local cache
// ============================================================
export const getEligibleCategories = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.ELIGIBLE_CATEGORIES);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
};

export const saveEligibleCategory = async (categoryId, validUntil) => {
  try {
    const cats = await getEligibleCategories();
    cats[categoryId] = {
      validUntil,
      approvedAt: cats[categoryId]?.approvedAt || new Date().toISOString(),
    };
    await AsyncStorage.setItem(STORAGE_KEYS.ELIGIBLE_CATEGORIES, JSON.stringify(cats));
  } catch (e) {
    console.error('Save eligible error:', e);
  }
};

export const isCategoryEligibleLocally = async (categoryId) => {
  try {
    const cats = await getEligibleCategories();
    const cat = cats[categoryId];
    if (!cat) return false;
    const validUntil = new Date(cat.validUntil);
    return validUntil > new Date();
  } catch {
    return false;
  }
};

export const removeCategoryEligibility = async (categoryId) => {
  try {
    const cats = await getEligibleCategories();
    delete cats[categoryId];
    await AsyncStorage.setItem(STORAGE_KEYS.ELIGIBLE_CATEGORIES, JSON.stringify(cats));
  } catch {}
};

// ============================================================
// PENDING PAYMENTS - Track submitted payments locally
// ============================================================
export const savePendingPayment = async (payment) => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_PAYMENTS);
    const payments = data ? JSON.parse(data) : [];
    payments.push(payment);
    await AsyncStorage.setItem(STORAGE_KEYS.PENDING_PAYMENTS, JSON.stringify(payments));
  } catch {}
};

export const getPendingPayments = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_PAYMENTS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

// ============================================================
// ADMIN TOKEN
// ============================================================
export const saveAdminToken = async (token) => {
  await AsyncStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, token);
};

export const getAdminToken = async () => {
  return AsyncStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN);
};

export const clearAdminToken = async () => {
  await AsyncStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
};
