import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Cartao from './Cartao';
import { estilosTema, useTema } from '../context/ThemeContext';
import { formatarMoeda, situacaoDosLimites } from '../Services/financas';

export default function CartaoLimites({ itens, limites, aoDefinir }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const lista = situacaoDosLimites(itens, limites);
  return (
    <Cartao titulo="Limites do mês" acao="Definir limites" aoTocar={aoDefinir}>
      {!lista.length && (
        <Text style={estilos.texto}>
          Defina quanto pretende gastar em cada categoria e acompanhe aqui quanto ainda resta.
        </Text>
      )}
      {lista.map((limite, i) => (
        <View key={limite.nome} style={{ marginTop: i ? 14 : 0 }}>
          <View style={estilos.linha}>
            <Text style={estilos.nome} numberOfLines={1}>{limite.nome}</Text>
            <Text style={estilos.texto}>{formatarMoeda(limite.gasto)} de {formatarMoeda(limite.limite)}</Text>
          </View>
          <View style={estilos.barra}>
            <View style={{
              height: 8, borderRadius: 4, width: `${Math.min(limite.uso, 1) * 100}%`,
              backgroundColor: limite.passou ? '#EF4444' : limite.perto ? '#F59E0B' : '#10B981',
            }} />
          </View>
          <Text style={[estilos.texto, limite.passou && { color: '#EF4444' }]}>
            {limite.passou
              ? `Passou ${formatarMoeda(-limite.resta)} do limite`
              : `Restam ${formatarMoeda(Math.max(limite.resta, 0))}`}
          </Text>
        </View>
      ))}
    </Cartao>
  );
}

const base = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  nome: { flex: 1, fontSize: 13, fontWeight: '700', color: '#162D50' },
  texto: { fontSize: 12, lineHeight: 18, color: '#64748B' },
  barra: { height: 8, borderRadius: 4, backgroundColor: '#E2E8F0', marginVertical: 6, overflow: 'hidden' },
});
