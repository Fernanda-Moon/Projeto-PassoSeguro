import React, { useEffect, useState, useCallback } from 'react';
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
      const r = await api.get(`/responsavel/alunos/${a._id}/timeline`);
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
});