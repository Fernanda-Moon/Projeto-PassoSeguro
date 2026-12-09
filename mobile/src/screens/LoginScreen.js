import React, { useState } from 'react';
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
});