import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { corTema, estilosTema, useTema } from '../context/ThemeContext';

export const ALTURA_BARRA = 72;
const ABAS = [
  { rota: '/DashboardScreen', nome: 'Início', icone: 'home' },
  { rota: '/GraficoScreen', nome: 'Gráficos', icone: 'stats-chart' },
  { rota: '/ConfiguracaoScreen', nome: 'Configuração', icone: 'settings' },
];

// "destaque" contorna uma aba durante o guia
export default function BarraInferior({ ativa, destaque }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const insets = useSafeAreaInsets();
  return (
    <View style={[estilos.barra, { height: ALTURA_BARRA + insets.bottom, paddingBottom: 5 + insets.bottom }]}>
      {ABAS.map((aba) => {
        const atual = aba.nome === ativa;
        return (
          <TouchableOpacity key={aba.nome} style={[estilos.aba, aba.nome === destaque && estilos.destaque]} activeOpacity={0.7}
            accessibilityRole="tab" accessibilityState={{ selected: atual }}
            onPress={() => { if (!atual) router.replace(aba.rota); }}>
            <View style={[estilos.icone, atual && estilos.iconeAtivo]}>
              <Ionicons name={atual ? aba.icone : `${aba.icone}-outline`} size={21} color={atual ? corTema('#162D50', escuro) : '#94A3B8'} />
            </View>
            <Text style={[estilos.nome, atual && estilos.nomeAtivo]}>{aba.nome}</Text>
            {atual && <View style={estilos.marca} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const base = StyleSheet.create({
  barra: {
    position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', paddingTop: 5,
    backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0',
  },
  aba: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  destaque: { borderWidth: 3, borderColor: '#10B981', borderRadius: 16 },
  icone: { width: 42, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  iconeAtivo: { backgroundColor: '#E8EEF5' },
  nome: { fontSize: 11, color: '#64748B', fontWeight: '600', marginTop: 3 },
  nomeAtivo: { color: '#162D50', fontWeight: '800' },
  marca: { position: 'absolute', bottom: 0, width: 25, height: 3, backgroundColor: '#10B981', borderRadius: 3 },
});
