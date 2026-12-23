import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Opcoes } from './Janela';
import { estilosTema, useTema } from '../context/ThemeContext';
import { formatarMoeda, mesCurto, saldoAteOMes } from '../Services/financas';

const ALTURA = 150;
const PERIODOS = [3, 6, 12].map((valor) => ({ valor, nome: `${valor} meses` }));

export default function ComparacaoMeses({ meses, quantidade, aoMudar, transacoes, saldoInicial }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const receitas = meses.reduce((total, mes) => total + mes.receitas, 0);
  const despesas = meses.reduce((total, mes) => total + mes.despesas, 0);
  const maior = Math.max(...meses.flatMap((mes) => [mes.receitas, mes.despesas]), 0);
  // A média considera só os meses em que houve movimento
  const comMovimento = meses.filter((mes) => mes.itens.length).length || 1;
  const altura = (valor) => (valor > 0 ? Math.max((valor / maior) * ALTURA, 3) : 0);

  return (
    <View style={estilos.cartao}>
      <Text style={estilos.titulo}>Comparação entre os meses</Text>
      <Opcoes rotulo="Período" opcoes={PERIODOS} valor={quantidade} aoEscolher={aoMudar} />

      <View style={estilos.legenda}>
        <View style={estilos.legendaItem}><View style={[estilos.ponto, { backgroundColor: '#10B981' }]} /><Text style={estilos.texto}>Receitas</Text></View>
        <View style={estilos.legendaItem}><View style={[estilos.ponto, { backgroundColor: '#EF4444' }]} /><Text style={estilos.texto}>Despesas</Text></View>
        {maior > 0 && <Text style={[estilos.texto, { marginLeft: 'auto' }]}>Topo: {formatarMoeda(maior)}</Text>}
      </View>
      <View style={estilos.grafico} accessible accessibilityLabel="Receitas e despesas de cada mês. Os valores estão na tabela abaixo.">
        {meses.map((mes) => (
          <View key={mes.chave} style={estilos.mes}>
            <View style={estilos.barras}>
              <View style={[estilos.barra, { height: altura(mes.receitas), backgroundColor: '#10B981' }]} />
              <View style={[estilos.barra, { height: altura(mes.despesas), backgroundColor: '#EF4444' }]} />
            </View>
            <Text style={estilos.nomeMes}>{mesCurto(mes.chave).mes}</Text>
          </View>
        ))}
      </View>

      <View style={estilos.resumo}>
        {[
          ['Receitas', receitas, `Média de ${formatarMoeda(receitas / comMovimento)}`],
          ['Despesas', despesas, `Média de ${formatarMoeda(despesas / comMovimento)}`],
        ].map(([nome, valor, nota]) => (
          <View key={nome} style={{ flex: 1 }}>
            <Text style={estilos.texto}>{nome}</Text>
            <Text style={estilos.valor}>{formatarMoeda(valor)}</Text>
            <Text style={estilos.texto}>{nota}</Text>
          </View>
        ))}
      </View>

      <View style={estilos.linha}>
        <Text style={[estilos.coluna, estilos.primeira]}>Mês</Text>
        <Text style={estilos.coluna}>Resultado</Text>
        <Text style={estilos.coluna}>Saldo no fim</Text>
      </View>
      {[...meses].reverse().map((mes) => (
        <View key={mes.chave} style={estilos.linha}>
          <Text style={[estilos.celula, estilos.primeira]}>{mesCurto(mes.chave).completo}</Text>
          <Text style={[estilos.celula, mes.resultado <= -0.005 && { color: '#EF4444' }]}>{formatarMoeda(mes.resultado)}</Text>
          <Text style={estilos.celula}>{formatarMoeda(saldoAteOMes(transacoes, mes.chave, saldoInicial))}</Text>
        </View>
      ))}
    </View>
  );
}

const base = StyleSheet.create({
  cartao: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 18, padding: 16, marginBottom: 24 },
  titulo: { fontSize: 16, fontWeight: '800', color: '#162D50', marginBottom: 12 },
  legenda: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16, marginBottom: 12 },
  legendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ponto: { width: 10, height: 10, borderRadius: 3 },
  texto: { fontSize: 12, color: '#64748B' },
  grafico: { flexDirection: 'row' },
  mes: { flex: 1, alignItems: 'center' },
  barras: {
    height: ALTURA, width: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2,
    borderBottomWidth: 1, borderBottomColor: '#CBD5E1',
  },
  barra: { flex: 1, maxWidth: 14, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  nomeMes: { fontSize: 11, color: '#64748B', marginTop: 6 },
  resumo: { flexDirection: 'row', gap: 12, marginTop: 18, marginBottom: 12 },
  valor: { fontSize: 16, fontWeight: '800', color: '#162D50', marginVertical: 2 },
  linha: { flexDirection: 'row', paddingVertical: 9, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  coluna: { flex: 1, fontSize: 12, color: '#64748B', textAlign: 'right' },
  celula: { flex: 1, fontSize: 13, fontWeight: '600', color: '#162D50', textAlign: 'right' },
  primeira: { flex: 0.6, textAlign: 'left' },
});
