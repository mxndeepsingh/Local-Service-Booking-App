import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

const extractHost = (urlOrHost) => {
  if (!urlOrHost || typeof urlOrHost !== 'string') return null;
  const cleaned = urlOrHost.replace(/^[a-zA-Z+.-]+:\/\//, '');
  const host = cleaned.split(':')[0]?.split('/')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;
  return host;
};

const getAutoBaseOrigin = () => {
  // 1. Check Expo manifest hostUri (Expo Go & EAS/Dev builds)
  const manifestHost =
    extractHost(Constants.expoConfig?.hostUri) ||
    extractHost(Constants.expoGoConfig?.debuggerHost);
  if (manifestHost) {
    return `http://${manifestHost}:4000`;
  }

  // 2. Check React Native Metro bundle scriptURL (reliable in expo-dev-client)
  const scriptURL =
    NativeModules?.SourceCode?.getConstants?.()?.scriptURL ||
    NativeModules?.SourceCode?.scriptURL;
  const bundleHost = extractHost(scriptURL);
  if (bundleHost) {
    return `http://${bundleHost}:4000`;
  }

  // 3. Simulator / Emulator fallbacks
  return Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
};

const autoOrigin = getAutoBaseOrigin();

export const API_URL = process.env.EXPO_PUBLIC_API_URL || `${autoOrigin}/api`;
export const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || API_URL.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('servicehub_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getErrorMessage = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message || error?.message || fallback;

export default api;
