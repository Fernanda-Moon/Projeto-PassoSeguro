import React, { useState } from 'react';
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
});