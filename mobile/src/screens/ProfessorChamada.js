import React, { useEffect, useRef, useState } from 'react';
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
});