const fs = require('fs');
const path = require('path');

const files = {
  'package.json': JSON.stringify({
    name: "passoseguro-mobile",
    version: "1.0.0",
    main: "node_modules/expo/AppEntry.js",
    scripts: {
      start: "expo start",
      android: "expo run:android",
      ios: "expo run:ios"
    },
    dependencies: {
      "@react-native-async-storage/async-storage": "^1.23.1",
      "@react-navigation/bottom-tabs": "^6.5.20",
      "@react-navigation/native": "^6.1.17",
      "@react-navigation/native-stack": "^6.9.26",
      "axios": "^1.7.2",
      "expo": "~51.0.0",
      "expo-dev-client": "~4.0.14",
      "expo-notifications": "~0.28.9",
      "expo-status-bar": "~1.12.1",
      "react": "18.2.0",
      "react-native": "0.74.2",
      "react-native-ble-plx": "^3.1.2",
      "react-native-gesture-handler": "~2.16.1",
      "react-native-permissions": "^4.1.5",
      "react-native-safe-area-context": "4.10.5",
      "react-native-screens": "~3.31.1"
    },
    devDependencies: {
      "@babel/core": "^7.24.0"
    }
  }, null, 2),

  'app.json': JSON.stringify({
    expo: {
      name: "PassoSeguro",
      slug: "passoseguro",
      version: "1.0.0",
      orientation: "portrait",
      userInterfaceStyle: "light",
      splash: {
        resizeMode: "contain",
        backgroundColor: "#ffffff"
      },
      assetBundlePatterns: ["**/*"],
      ios: {
        supportsTablet: true,
        infoPlist: {
          NSBluetoothAlwaysUsageDescription: "Usamos Bluetooth para localizar os iBeacons das crianças.",
          UIBackgroundModes: ["bluetooth-central"]
        }
      },
      android: {
        permissions: ["BLUETOOTH", "BLUETOOTH_SCAN", "BLUETOOTH_CONNECT", "ACCESS_FINE_LOCATION"]
      },
      plugins: [
        ["react-native-ble-plx", {
          isBackgroundEnabled: true,
          modes: ["peripheral", "central"],
          bluetoothAlwaysPermission: "O PassoSeguro usa Bluetooth para identificar os beacons."
        }],
        ["expo-notifications", { icon: "./assets/icon.png" }]
      ]
    }
  }, null, 2),

  'App.js': `import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <AppNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}`,

  'src/theme/colors.js': `export const colors = {
  primary: '#1B5E9B',
  primaryDark: '#0D3B66',
  accent: '#F4A261',
  success: '#2A9D8F',
  danger: '#E63946',
  warning: '#F4A261',
  bg: '#F7F9FC',
  card: '#FFFFFF',
  text: '#1B263B',
  muted: '#778DA9',
  border: '#E0E6ED',
};`,

  'src/services/api.js': `import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const api = axios.create({
  baseURL: 'http://192.168.0.10:3333/api', // Troque pelo IP da sua máquina
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('@passo:token');
  if (token) config.headers.Authorization = \`Bearer \${token}\`;
  return config;
});`,

  'src/services/ble.js': `import { BleManager } from 'react-native-ble-plx';
import { PermissionsAndroid, Platform } from 'react-native';

export const bleManager = new BleManager();

export async function pedirPermissoesBLE() {
  if (Platform.OS === 'android') {
    await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ]);
  }
}

export function escanearBeacons({ onBeacon, onErro }) {
  bleManager.startDeviceScan(null, { allowDuplicates: true }, (error, device) => {
    if (error) { onErro && onErro(error); return; }
    if (!device || !device.manufacturerData) return;

    const decoded = decodeIBeacon(device.manufacturerData);
    if (!decoded) return;

    onBeacon && onBeacon({
      uuid: decoded.uuid,
      major: decoded.major,
      minor: decoded.minor,
      rssi: device.rssi,
      id: device.id,
    });
  });

  return () => bleManager.stopDeviceScan();
}

function decodeIBeacon(base64) {
  try {
    const bin = atob(base64);
    if (bin.length < 25 || bin.charCodeAt(0) !== 0x4c) return null;
    const hex = [...bin.slice(4, 20)].map(c => c.charCodeAt(0).toString(16).padStart(2, '0'));
    const uuid = \`\${hex.slice(0,4).join('')}-\${hex.slice(4,6).join('')}-\${hex.slice(6,8).join('')}-\${hex.slice(8,10).join('')}-\${hex.slice(10,16).join('')}\`.toUpperCase();
    const major = (bin.charCodeAt(20) << 8) | bin.charCodeAt(21);
    const minor = (bin.charCodeAt(22) << 8) | bin.charCodeAt(23);
    return { uuid, major, minor };
  } catch { return null; }
}

export function rssiParaProximidade(rssi) {
  if (rssi > -55) return 'imediato';
  if (rssi > -70) return 'proximo';
  if (rssi > -85) return 'distante';
  return 'longe';
}`,

  'src/services/notifications.js': `import * as Notifications from 'expo-notifications';
import { api } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function registrarPushToken() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return null;

  const token = (await Notifications.getExpoPushTokenAsync({
    projectId: 'seu-project-id-expo', 
  })).data;

  await api.post('/auth/push-token', { pushToken: token });
  return token;
}`,

  'src/context/AuthContext.js': `import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem('@passo:user');
      if (raw) setUser(JSON.parse(raw));
      setLoading(false);
    })();
  }, []);

  async function login(email, senha) {
    const { data } = await api.post('/auth/login', { email, senha });
    await AsyncStorage.setItem('@passo:token', data.token);
    await AsyncStorage.setItem('@passo:user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    await AsyncStorage.multiRemove(['@passo:token', '@passo:user']);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);`,

  'src/navigation/AppNavigator.js': `import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

import LoginScreen from '../screens/LoginScreen';
import ResponsavelHome from '../screens/ResponsavelHome';
import MotoristaRota from '../screens/MotoristaRota';
import ProfessorChamada from '../screens/ProfessorChamada';
import AdminBeacon from '../screens/AdminBeacon';
import { Ionicons } from '@expo/vector-icons';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  const { user, loading } = useAuth();
  if (loading) return null;

  if (!user) return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
    </Stack.Navigator>
  );

  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary, headerShown: false }}>
      {user.role === 'responsavel' && (
        <Tab.Screen name="Início" component={ResponsavelHome} options={{ tabBarIcon: ({color}) => <Ionicons name="home" color={color} size={24} /> }} />
      )}
      {user.role === 'motorista' && (
        <Tab.Screen name="Rota" component={MotoristaRota} options={{ tabBarIcon: ({color}) => <Ionicons name="bus" color={color} size={24} /> }} />
      )}
      {user.role === 'professor' && (
        <Tab.Screen name="Chamada" component={ProfessorChamada} options={{ tabBarIcon: ({color}) => <Ionicons name="clipboard" color={color} size={24} /> }} />
      )}
      {user.role === 'admin' && (
        <Tab.Screen name="Beacons" component={AdminBeacon} options={{ tabBarIcon: ({color}) => <Ionicons name="bluetooth" color={color} size={24} /> }} />
      )}
    </Tab.Navigator>
  );
}`,

  'src/screens/LoginScreen.js': `import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { registrarPushToken } from '../services/notifications';
import { colors } from '../theme/colors';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('resp@passo.com');
  const [senha, setSenha] = useState('123456');
  const [loading, setLoading] = useState(false);

  async function entrar() {
    setLoading(true);
    try {
      await login(email.trim(), senha);
      await registrarPushToken();
    } catch (e) {
      Alert.alert('Erro', e.response?.data?.erro || 'Identificador ou senha inválidos');
    } finally { setLoading(false); }
  }

  return (
    <View style={s.container}>
      <Text style={s.title}>PassoSeguro</Text>
      <Text style={s.subtitle}>Monitoramento de segurança infantil</Text>
      <TextInput style={s.input} placeholder="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" />
      <TextInput style={s.input} placeholder="Senha" secureTextEntry value={senha} onChangeText={setSenha} />
      <TouchableOpacity style={s.button} onPress={entrar} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>Entrar</Text>}
      </TouchableOpacity>
    </View>
  );
}
const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  title: { fontSize: 32, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  subtitle: { fontSize: 14, color: colors.muted, textAlign: 'center', marginBottom: 32 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 14, marginBottom: 12 },
  button: { backgroundColor: colors.primary, padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});`,

  'src/screens/ResponsavelHome.js': `import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { colors } from '../theme/colors';

export default function ResponsavelHome() {
  const { user, logout } = useAuth();
  const [alunos, setAlunos] = useState([]);
  const [timeline, setTimeline] = useState({});
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    const { data } = await api.get('/responsavel/alunos');
    setAlunos(data);
    const timelines = {};
    for (const a of data) {
      const r = await api.get(\`/responsavel/alunos/\${a._id}/timeline\`);
      timelines[a._id] = r.data;
    }
    setTimeline(timelines);
  }, []);

  useEffect(() => { carregar().finally(() => setLoading(false)); }, []);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <Text style={s.ola}>Olá, {user.nome}</Text>
        <Text style={s.logout} onPress={logout}>Sair</Text>
      </View>
      <FlatList
        data={alunos}
        keyExtractor={i => i._id}
        renderItem={({ item }) => (
          <View style={s.card}>
            <Text style={s.nome}>{item.nome}</Text>
            <Text style={s.status}>Status: {item.statusAtual}</Text>
            {(timeline[item._id] || []).map(ev => (
              <Text key={ev._id} style={s.evento}>- {ev.tipo} às {new Date(ev.createdAt).toLocaleTimeString('pt-BR')}</Text>
            ))}
          </View>
        )}
      />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  ola: { fontSize: 22, fontWeight: '700', color: colors.text },
  logout: { color: colors.danger, fontWeight: '600' },
  card: { backgroundColor: colors.card, padding: 16, borderRadius: 14, marginBottom: 12 },
  nome: { fontSize: 18, fontWeight: '700', color: colors.text },
  status: { fontSize: 14, color: colors.primary, marginVertical: 4 },
  evento: { fontSize: 13, color: colors.text, marginTop: 2 },
});`,

  'src/screens/MotoristaRota.js': `import React, { useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../services/api';
import { escanearBeacons, pedirPermissoesBLE, rssiParaProximidade } from '../services/ble';
import { colors } from '../theme/colors';

export default function MotoristaRota() {
  const [rota, setRota] = useState(null);
  const [detectados, setDetectados] = useState({});
  const pararRef = useRef(null);

  useEffect(() => {
    (async () => {
      await pedirPermissoesBLE();
      const { data } = await api.get('/motorista/rota');
      setRota(data);
      iniciarScan();
    })();
    return () => pararRef.current?.();
  }, []);

  function iniciarScan() {
    pararRef.current = escanearBeacons({
      onBeacon: async (beacon) => {
        try {
          const { data } = await api.get('/beacons/resolver', { params: { uuid: beacon.uuid, major: beacon.major, minor: beacon.minor } });
          const studentId = data.student._id;
          if (detectados[studentId] || rssiParaProximidade(beacon.rssi) === 'longe') return;
          
          await api.post('/events/auto', { studentId, beaconId: data.beacon._id, tipo: 'embarque', local: 'transporte', rssi: beacon.rssi });
          setDetectados(d => ({ ...d, [studentId]: true }));
        } catch {}
      },
    });
  }

  if (!rota) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <Text style={s.titulo}>{rota.nome}</Text>
      <FlatList data={rota.alunos} keyExtractor={i => i._id} renderItem={({ item }) => (
        <View style={[s.card, detectados[item._id] && s.cardDetect]}>
          <Text style={s.nome}>{item.nome}</Text>
          <Text style={s.status}>{detectados[item._id] ? '✅ Embarcou' : '⏳ Aguardando...'}</Text>
        </View>
      )} />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.card, padding: 16, borderRadius: 12, marginBottom: 10 },
  cardDetect: { backgroundColor: '#EAF7F4' },
  nome: { fontSize: 17, fontWeight: '700', color: colors.text },
  status: { fontSize: 13, color: colors.primary, marginTop: 4 },
});`,

  'src/screens/ProfessorChamada.js': `import React, { useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../services/api';
import { escanearBeacons, pedirPermissoesBLE, rssiParaProximidade } from '../services/ble';
import { colors } from '../theme/colors';

export default function ProfessorChamada() {
  const [alunos, setAlunos] = useState([]);
  const [presentes, setPresentes] = useState({});
  const pararRef = useRef(null);

  useEffect(() => {
    (async () => {
      await pedirPermissoesBLE();
      const { data } = await api.get('/professor/turma');
      setAlunos(data.alunos || []);
      iniciarScan();
    })();
    return () => pararRef.current?.();
  }, []);

  function iniciarScan() {
    pararRef.current = escanearBeacons({
      onBeacon: async (beacon) => {
        if (rssiParaProximidade(beacon.rssi) === 'longe') return;
        try {
          const { data } = await api.get('/beacons/resolver', { params: { uuid: beacon.uuid, major: beacon.major, minor: beacon.minor } });
          const id = data.student._id;
          if (presentes[id]) return;
          await api.post('/events/auto', { studentId: id, beaconId: data.beacon._id, tipo: 'presenca_sala', local: 'sala', rssi: beacon.rssi });
          setPresentes(p => ({ ...p, [id]: true }));
        } catch {}
      },
    });
  }

  async function ajustarManual(aluno) {
    await api.post('/events/manual', { studentId: aluno._id, observacao: 'Confirmado pelo professor' });
    setPresentes(p => ({ ...p, [aluno._id]: true }));
  }

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <Text style={s.titulo}>Chamada Automática</Text>
      <FlatList data={alunos} keyExtractor={i => i._id} renderItem={({ item }) => (
        <View style={[s.card, presentes[item._id] && s.cardPresente]}>
          <Text style={s.nome}>{item.nome}</Text>
          <TouchableOpacity onPress={() => !presentes[item._id] && ajustarManual(item)}>
            <Text style={{ color: presentes[item._id] ? colors.success : colors.accent }}>{presentes[item._id] ? '✅ Presente' : 'Ajustar Manual'}</Text>
          </TouchableOpacity>
        </View>
      )} />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 12 },
  card: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.card, padding: 14, borderRadius: 12, marginBottom: 10 },
  cardPresente: { borderColor: colors.success, borderWidth: 1 },
  nome: { fontSize: 16, fontWeight: '700', color: colors.text },
});`,

  'src/screens/AdminBeacon.js': `import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../services/api';
import { colors } from '../theme/colors';

export default function AdminBeacon() {
  const [uuid, setUuid] = useState('F7826DA6-4FA2-4E98-8024-BC5B71E0893E');
  const [major, setMajor] = useState('100');
  const [minor, setMinor] = useState('1');
  const [studentId, setStudentId] = useState('');

  async function vincular() {
    try {
      await api.post('/beacons/vincular', { uuid, major: Number(major), minor: Number(minor), studentId, etiqueta: 'Mochila' });
      Alert.alert('Sucesso', 'iBeacon vinculado ao aluno.');
    } catch (e) {
      Alert.alert('Erro', e.response?.data?.erro || 'Falha ao vincular');
    }
  }

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <Text style={s.titulo}>Vincular iBeacon</Text>
      <TextInput style={s.input} value={uuid} onChangeText={setUuid} placeholder="UUID" />
      <TextInput style={s.input} value={major} onChangeText={setMajor} placeholder="Major" />
      <TextInput style={s.input} value={minor} onChangeText={setMinor} placeholder="Minor" />
      <TextInput style={s.input} value={studentId} onChangeText={setStudentId} placeholder="ID do Aluno" />
      <TouchableOpacity style={s.button} onPress={vincular}>
        <Text style={s.buttonText}>Vincular</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 16 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 14, marginBottom: 12 },
  button: { backgroundColor: colors.primary, padding: 16, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});`
};

for (const [filePath, content] of Object.entries(files)) {
  const dir = path.dirname(filePath);
  if (dir !== '.') fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, content.trim());
  console.log('Criado:', filePath);
}
console.log('✅ App Mobile gerado com sucesso!');