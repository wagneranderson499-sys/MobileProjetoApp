import React, { useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import SeletorMes from '../components/SeletorMes';
import ItemLancamento, { pedirExclusao } from '../components/ItemLancamento';
import JanelaLancamento from '../components/JanelaLancamento';
import { Opcoes } from '../components/Janela';
import { corTema, estilosTema, useTema } from '../context/ThemeContext';
import { usePeriodo } from '../context/PeriodoContext';
import { useTransactions } from '../context/TransactionContext';
import { ehReceita, resumoDoMes } from '../Services/financas';

const FILTROS = [{ valor: '', nome: 'Tudo' }, { valor: 'receita', nome: 'Receitas' }, { valor: 'despesa', nome: 'Despesas' }];
const simplificar = (texto) => String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function montarPlanilha(itens) {
  const escapar = (valor) => {
    let texto = String(valor ?? '');
    // Evita que a planilha interprete o texto como fórmula
    if (/^[=+@\t\r]/.test(texto) || /^-\D/.test(texto)) texto = `'${texto}`;
    return `"${texto.replace(/"/g, '""')}"`;
  };
  const linhas = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Valor (R$)'], ...[...itens].reverse().map((item) => [
    item.data, ehReceita(item) ? 'Receita' : 'Despesa', item.descricao, item.categoria,
    ((ehReceita(item) ? 1 : -1) * item.valor).toFixed(2).replace('.', ','),
  ])];
  return `\uFEFF${linhas.map((colunas) => colunas.map(escapar).join(';')).join('\r\n')}`;
}

export default function LancamentosScreen() {
  const { escuro } = useTema();
  const estilos = useMemo(() => estilosTema(base, escuro), [escuro]);
  const { periodo } = usePeriodo();
  const { transacoes, removerTransacoes } = useTransactions();
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const [janela, setJanela] = useState(null);

  const { itens } = resumoDoMes(transacoes, periodo);
  const procurado = simplificar(busca.trim());
  const visiveis = itens.filter((item) => (
    (!tipo || ehReceita(item) === (tipo === 'receita'))
    && (!procurado || simplificar(`${item.descricao} ${item.categoria}`).includes(procurado))));

  async function exportar() {
    try {
      const arquivo = new File(Paths.cache, `financecontrol-${periodo}.csv`);
      arquivo.create({ overwrite: true });
      await arquivo.write(montarPlanilha(itens));
      await Sharing.shareAsync(arquivo.uri, { mimeType: 'text/csv', dialogTitle: 'Planilha do mês', UTI: 'public.comma-separated-values-text' });
    } catch (falha) {
      console.error('Erro ao exportar planilha:', falha);
      Alert.alert('Erro', 'Não foi possível gerar a planilha.');
    }
  }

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
          <TouchableOpacity style={estilos.exportar} onPress={exportar}>
            <Ionicons name="download-outline" size={19} color={corTema('#162D50', escuro)} />
            <Text style={estilos.exportarTexto}>Baixar planilha do mês (CSV)</Text>
          </TouchableOpacity>
        )}
      />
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
