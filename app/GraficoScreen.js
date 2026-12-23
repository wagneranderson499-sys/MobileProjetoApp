import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import BarraInferior, { ALTURA_BARRA } from '../components/BarraInferior';
import Cartao from '../components/Cartao';
import GraficoCategorias from '../components/GraficoCategorias';
import GraficoMeses from '../components/GraficoMeses';
import GraficoSaldo from '../components/GraficoSaldo';
import { Opcoes } from '../components/Janela';
import SeletorMes from '../components/SeletorMes';
import { useCategorias } from '../context/CategoryContext';
import { usePeriodo } from '../context/PeriodoContext';
import { estilosTema, useTema } from '../context/ThemeContext';
import { useTransactions } from '../context/TransactionContext';
import { compartilharPdf } from '../Services/exportar';
import {
  agruparCategorias, ehReceita, formatarMoeda, mesCurto, resumoDoMes, resumoDosMeses, saldoAteOMes,
} from '../Services/financas';

const PERIODOS = [3, 6, 12].map((valor) => ({ valor, nome: `${valor} meses` }));

export default function GraficoScreen() {
  const { escuro } = useTema();
  const estilos = useMemo(() => estilosTema(base, escuro), [escuro]);
  const insets = useSafeAreaInsets();
  const { periodo } = usePeriodo();
  const { categorias } = useCategorias();
  const { transacoes, saldoInicial, limites } = useTransactions();
  const [quantidade, setQuantidade] = useState(6);
  const [exportando, setExportando] = useState(false);

  const grupos = useMemo(
    () => agruparCategorias(resumoDoMes(transacoes, periodo).itens, categorias),
    [transacoes, periodo, categorias]
  );
  const meses = useMemo(
    () => resumoDosMeses(transacoes, periodo, quantidade)
      .map((mes) => ({ ...mes, saldo: saldoAteOMes(transacoes, mes.chave, saldoInicial) })),
    [transacoes, periodo, quantidade, saldoInicial]
  );
  const itens = meses.flatMap((mes) => mes.itens);
  const receitas = meses.reduce((total, mes) => total + mes.receitas, 0);
  const despesas = meses.reduce((total, mes) => total + mes.despesas, 0);
  // A média considera só os meses em que houve movimento
  const comMovimento = meses.filter((mes) => mes.itens.length).length || 1;
  const maior = itens.filter((item) => !ehReceita(item)).sort((a, b) => b.valor - a.valor)[0];
  const ranking = agruparCategorias(itens, categorias);

  async function exportarPdf() {
    if (exportando) return;
    setExportando(true);
    try {
      await compartilharPdf({ transacoes, periodo, saldoInicial, limites, categorias });
    } catch (erro) {
      console.error('Erro ao gerar PDF:', erro);
      Alert.alert('Erro', 'Não foi possível gerar o relatório em PDF.');
    } finally {
      setExportando(false);
    }
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={escuro ? 'light-content' : 'dark-content'} backgroundColor={escuro ? '#101827' : '#F8FAFC'} />
      <View style={estilos.cabecalho}>
        <Text style={estilos.titulo} accessibilityRole="header">Gráficos</Text>
        <TouchableOpacity style={estilos.pdf} onPress={exportarPdf} disabled={exportando} accessibilityLabel="Relatório em PDF">
          {exportando
            ? <ActivityIndicator size="small" color="#FFFFFF" />
            : <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />}
          <Text style={estilos.pdfTexto}>PDF</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: ALTURA_BARRA + insets.bottom + 20 }}>
        <SeletorMes />
        <Cartao titulo="Despesas do mês"><GraficoCategorias grupos={grupos} detalhado /></Cartao>

        <View style={{ marginTop: 6, marginBottom: 14 }}>
          <Text style={estilos.secao}>Comparação entre os meses</Text>
          <Opcoes rotulo="Período" opcoes={PERIODOS} valor={quantidade} aoEscolher={setQuantidade} />
        </View>

        <View style={estilos.quadros}>
          {[
            ['Receitas', receitas, `Média de ${formatarMoeda(receitas / comMovimento)}`],
            ['Despesas', despesas, `Média de ${formatarMoeda(despesas / comMovimento)}`],
            ['Resultado', receitas - despesas, receitas > despesas
              ? `Você guardou ${Math.round(((receitas - despesas) / receitas) * 100)}% do que recebeu` : 'Receitas menos despesas'],
            ['Maior despesa', maior?.valor || 0, maior ? `${maior.descricao}, ${mesCurto(maior.data.slice(6) + '-' + maior.data.slice(3, 5)).completo}` : 'Nenhuma no período'],
          ].map(([nome, valor, nota]) => (
            <View key={nome} style={estilos.quadro}>
              <Text style={estilos.suave}>{nome}</Text>
              <Text style={[estilos.valor, valor <= -0.005 && { color: '#EF4444' }]} numberOfLines={1} adjustsFontSizeToFit>{formatarMoeda(valor)}</Text>
              <Text style={estilos.nota} numberOfLines={2}>{nota}</Text>
            </View>
          ))}
        </View>

        <Cartao titulo="Receitas e despesas"><GraficoMeses meses={meses} /></Cartao>
        <Cartao titulo="Evolução do saldo"><GraficoSaldo pontos={meses} /></Cartao>

        <Cartao titulo="Onde você mais gastou">
          {!ranking.length && <Text style={estilos.suave}>Nenhuma despesa no período.</Text>}
          {ranking.map((grupo) => (
            <View key={grupo.nome} style={{ marginBottom: 13 }}>
              <View style={estilos.linha}>
                <Text style={estilos.nome} numberOfLines={1}>{grupo.nome}</Text>
                <Text style={estilos.nome}>{formatarMoeda(grupo.total)}</Text>
              </View>
              <View style={estilos.barra}>
                <View style={{ height: 8, borderRadius: 4, width: `${(grupo.total / ranking[0].total) * 100}%`, backgroundColor: grupo.cores[escuro ? 'escuro' : 'claro'] }} />
              </View>
            </View>
          ))}
        </Cartao>

        <Cartao titulo="Mês a mês">
          <View style={estilos.tabela}>
            <Text style={[estilos.coluna, estilos.primeira]}>Mês</Text>
            <Text style={estilos.coluna}>Resultado</Text>
            <Text style={estilos.coluna}>Saldo no fim</Text>
          </View>
          {[...meses].reverse().map((mes) => (
            <View key={mes.chave} style={[estilos.tabela, estilos.borda]}>
              <Text style={[estilos.celula, estilos.primeira]}>{mesCurto(mes.chave).completo}</Text>
              <Text style={[estilos.celula, mes.resultado <= -0.005 && { color: '#EF4444' }]}>{formatarMoeda(mes.resultado)}</Text>
              <Text style={estilos.celula}>{formatarMoeda(mes.saldo)}</Text>
            </View>
          ))}
        </Cartao>
      </ScrollView>
      <BarraInferior ativa="Gráficos" />
    </SafeAreaView>
  );
}

const base = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F8FAFC' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  titulo: { fontSize: 23, fontWeight: '800', color: '#162D50' },
  pdf: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16, borderRadius: 14, backgroundColor: '#162D50' },
  pdfTexto: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  secao: { fontSize: 18, fontWeight: '800', color: '#162D50', marginBottom: 12 },
  suave: { fontSize: 13, color: '#64748B' },
  quadros: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  quadro: { flexBasis: '45%', flexGrow: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 18, padding: 15 },
  valor: { fontSize: 18, fontWeight: '800', color: '#162D50', marginTop: 4 },
  nota: { fontSize: 12, lineHeight: 17, color: '#64748B', marginTop: 4 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  nome: { flexShrink: 1, fontSize: 13, fontWeight: '700', color: '#162D50' },
  barra: { height: 8, borderRadius: 4, backgroundColor: '#E8EEF5', marginTop: 7, overflow: 'hidden' },
  tabela: { flexDirection: 'row', paddingVertical: 10 },
  borda: { borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  coluna: { flex: 1, fontSize: 12, color: '#64748B', textAlign: 'right' },
  celula: { flex: 1, fontSize: 13, fontWeight: '600', color: '#162D50', textAlign: 'right' },
  primeira: { flex: 0.6, textAlign: 'left' },
});
