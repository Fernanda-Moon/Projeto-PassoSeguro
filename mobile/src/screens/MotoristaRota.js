import React, { useEffect, useRef, useState } from 'react';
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
});