import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import SeletorMes from '../components/SeletorMes';
import ItemLancamento, { pedirExclusao } from '../components/ItemLancamento';
import JanelaExportar from '../components/JanelaExportar';
import JanelaLancamento from '../components/JanelaLancamento';
import { Opcoes } from '../components/Janela';
import { corTema, estilosTema, useTema } from '../context/ThemeContext';
import { usePeriodo } from '../context/PeriodoContext';
import { useTransactions } from '../context/TransactionContext';
import { ehReceita, resumoDoMes } from '../Services/financas';

const FILTROS = [{ valor: '', nome: 'Tudo' }, { valor: 'receita', nome: 'Receitas' }, { valor: 'despesa', nome: 'Despesas' }];
const simplificar = (texto) => String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function LancamentosScreen() {
  const { escuro } = useTema();
  const estilos = useMemo(() => estilosTema(base, escuro), [escuro]);
  const { periodo } = usePeriodo();
  const { transacoes, removerTransacoes } = useTransactions();
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const [janela, setJanela] = useState(null);
  const [exportando, setExportando] = useState(false);

  const { itens } = resumoDoMes(transacoes, periodo);
  const procurado = simplificar(busca.trim());
  const visiveis = itens.filter((item) => (
    (!tipo || ehReceita(item) === (tipo === 'receita'))
    && (!procurado || simplificar(`${item.descricao} ${item.categoria}`).includes(procurado))));

  return (
    <SafeAreaView style={estilos.tela}>
      <View style={estilos.cabecalho}>
        <TouchableOpacity style={estilos.voltar} accessibilityLabel="Voltar"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/DashboardScreen'))}>
          <Ionicons name="chevron-back" size={22} color={corTema('#162D50', escuro)} />
        </TouchableOpacity>
        <Text style={estilos.titulo} accessibilityRole="header">Lançamentos</Text>
        <TouchableOpacity style={estilos.voltar} onPress={() => setJanela({ tipo: 'despesa' })} accessibilityLabel="Novo lançamento">
          <Ionicons name="add" size={24} color={corTema('#162D50', escuro)} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={visiveis}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}
        ListHeaderComponent={(
          <View style={{ marginBottom: 8 }}>
            <SeletorMes />
            <TextInput style={estilos.busca} value={busca} onChangeText={setBusca} placeholder="Buscar por descrição ou categoria"
              placeholderTextColor="#94A3B8" accessibilityLabel="Buscar" />
            <Opcoes rotulo="Filtrar por tipo" opcoes={FILTROS} valor={tipo} aoEscolher={setTipo} />
          </View>
        )}
        renderItem={({ item, index }) => (
          <ItemLancamento item={item} comBorda={index < visiveis.length - 1}
            aoEditar={() => setJanela({ item })}
            aoExcluir={() => pedirExclusao(item, transacoes, removerTransacoes)} />
        )}
        ListEmptyComponent={(
          <Text style={estilos.vazio}>
            {itens.length ? 'Nenhum lançamento com esse filtro.' : 'Nenhum lançamento neste mês.'}
          </Text>
        )}
        ListFooterComponent={itens.length > 0 && (
          <TouchableOpacity style={estilos.exportar} onPress={() => setExportando(true)}>
            <Ionicons name="download-outline" size={19} color={corTema('#162D50', escuro)} />
            <Text style={estilos.exportarTexto}>Exportar o mês</Text>
          </TouchableOpacity>
        )}
      />
      <JanelaExportar visivel={exportando} aoFechar={() => setExportando(false)} />
      <JanelaLancamento inicio={janela} aoFechar={() => setJanela(null)} />
    </SafeAreaView>
  );
}

const base = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#FFFFFF' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  voltar: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#E8EEF5', alignItems: 'center', justifyContent: 'center' },
  titulo: { flex: 1, fontSize: 19, fontWeight: '800', color: '#162D50' },
  busca: {
    minHeight: 48, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, paddingHorizontal: 14, marginBottom: 12,
    fontSize: 14, color: '#162D50', backgroundColor: '#F8FAFC',
  },
  vazio: { fontSize: 14, color: '#64748B', textAlign: 'center', paddingVertical: 40 },
  exportar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, marginTop: 18,
    borderRadius: 14, borderWidth: 1, borderColor: '#CBD5E1',
  },
  exportarTexto: { fontSize: 14, fontWeight: '700', color: '#162D50' },
});
