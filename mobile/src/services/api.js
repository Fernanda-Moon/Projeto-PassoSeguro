import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const api = axios.create({
  baseURL: 'http://192.168.0.4:3333/api', //Colocar a do teu próprio computador
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('@passo:token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});