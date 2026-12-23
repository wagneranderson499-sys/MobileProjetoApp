
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const api = axios.create({
  baseURL: 'https://financecontrol-5bg3.onrender.com/api/usuarios',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Envia o token do login em todas as chamadas, para o servidor saber quem está pedindo.
api.interceptors.request.use(async (config) => {
  try {
    const salvo = await AsyncStorage.getItem('@usuario_logado');
    const token = salvo ? JSON.parse(salvo)?.token : null;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (erro) {
    console.warn('Não foi possível ler a sessão:', erro);
  }
  return config;
});

export default api;
