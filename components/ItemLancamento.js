import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { estilosTema, useTema } from '../context/ThemeContext';
import { ehReceita, formatarMoeda } from '../Services/financas';

// Pergunta antes de excluir. Se o lançamento se repete, deixa escolher só um ou os próximos.
export function pedirExclusao(item, transacoes, remover) {
  const excluir = async (ids) => {
    try {
      await remover(ids);
    } catch (falha) {
      console.error('Erro ao excluir lançamento:', falha);
      Alert.alert('Erro', 'Não foi possível excluir o lançamento.');
    }
  };
  const cancelar = { text: 'Cancelar', style: 'cancel' };
  const proximos = item.serie
    ? transacoes.filter((outro) => String(outro.serie) === String(item.serie) && outro.parcela >= item.parcela)
    : [];
  if (proximos.length > 1) {
    Alert.alert('Excluir lançamento repetido', `"${item.descricao}" ainda se repete nos próximos meses. O que você quer excluir?`, [
      cancelar,
      { text: 'Só este', style: 'destructive', onPress: () => excluir([item.id]) },
      { text: 'Este e os próximos', style: 'destructive', onPress: () => excluir(proximos.map((outro) => outro.id)) },
    ]);
    return;
  }
  Alert.alert('Excluir lançamento', `Excluir "${item.descricao}"?`, [
    cancelar, { text: 'Excluir', style: 'destructive', onPress: () => excluir([item.id]) },
  ]);
}

export default function ItemLancamento({ item, comBorda, aoEditar, aoExcluir }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const receita = ehReceita(item);
  const detalhes = [
    item.data.slice(0, 5),
    item.categoria || (receita ? 'Receita' : 'Outros'),
    item.parcelas ? `${item.parcela} de ${item.parcelas}` : null,
  ].filter(Boolean).join(' · ');
  return (
    <View style={[estilos.linha, comBorda && estilos.borda]}>
      <TouchableOpacity style={estilos.area} onPress={aoEditar} accessibilityLabel={`Editar ${item.descricao}`}>
        <View style={[estilos.icone, { backgroundColor: receita ? '#10B98122' : '#EF444422' }]}>
          <Ionicons name={receita ? 'arrow-up-outline' : 'arrow-down-outline'} size={19} color={receita ? '#10B981' : '#EF4444'} />
        </View>
        <View style={estilos.info}>
          <Text style={estilos.titulo} numberOfLines={1}>{item.descricao || (receita ? 'Receita' : 'Despesa')}</Text>
          <Text style={estilos.detalhes} numberOfLines={1}>{detalhes}</Text>
        </View>
        <Text style={[estilos.valor, { color: receita ? '#10B981' : '#EF4444' }]}>
          {receita ? '+ ' : '- '}{formatarMoeda(item.valor)}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={estilos.excluir} onPress={aoExcluir} accessibilityLabel={`Excluir ${item.descricao}`}>
        <Ionicons name="trash-outline" size={18} color="#94A3B8" />
      </TouchableOpacity>
    </View>
  );
}

const base = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center' },
  borda: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  area: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 12, minWidth: 0 },
  icone: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, marginLeft: 11, minWidth: 0 },
  titulo: { fontSize: 14, fontWeight: '700', color: '#162D50' },
  detalhes: { fontSize: 12, color: '#64748B', marginTop: 3 },
  valor: { fontSize: 13, fontWeight: '800', marginLeft: 8 },
  excluir: { width: 40, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
});
