import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { estilosTema, useTema } from '../context/ThemeContext';
import { escalaDoGrafico, formatarMoeda, mesCurto, valorCompacto } from '../Services/financas';

const ALTURA = 160;
const RECEITA = '#10B981';
const DESPESA = '#EF4444';

// Barras de receitas e despesas. Tocar em um mês mostra os valores dele.
export default function GraficoMeses({ meses }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const [tocado, setTocado] = useState(null);
  const escolhido = meses.find((mes) => mes.chave === tocado) || meses[meses.length - 1];
  const { linhas, maximo } = escalaDoGrafico(0, Math.max(...meses.flatMap((mes) => [mes.receitas, mes.despesas])));
  const altura = (valor) => (valor > 0 ? Math.max((valor / maximo) * ALTURA, 3) : 0);

  return (
    <View>
      <View style={estilos.valores}>
        <Text style={estilos.mesEscolhido}>{mesCurto(escolhido.chave).completo}</Text>
        {[['Receitas', escolhido.receitas, RECEITA], ['Despesas', escolhido.despesas, DESPESA]].map(([nome, valor, cor]) => (
          <View key={nome} style={{ flex: 1 }}>
            <View style={estilos.legenda}>
              <View style={[estilos.ponto, { backgroundColor: cor }]} />
              <Text style={estilos.texto}>{nome}</Text>
            </View>
            <Text style={estilos.valor}>{formatarMoeda(valor)}</Text>
          </View>
        ))}
      </View>

      <View style={{ height: ALTURA + 26, marginTop: 20 }}>
        {linhas.map((linha) => (
          <View key={linha} style={[estilos.guia, { top: ALTURA - (linha / maximo) * ALTURA }]}>
            <Text style={estilos.eixo}>{valorCompacto(linha)}</Text>
            <View style={estilos.linha} />
          </View>
        ))}
        <View style={estilos.colunas}>
          {meses.map((mes) => {
            const nome = mesCurto(mes.chave);
            const atual = mes.chave === escolhido.chave;
            return (
              <TouchableOpacity key={mes.chave} style={estilos.coluna} activeOpacity={0.8} onPress={() => setTocado(mes.chave)}
                accessibilityLabel={`${nome.completo}: receitas ${formatarMoeda(mes.receitas)}, despesas ${formatarMoeda(mes.despesas)}`}>
                <View style={[estilos.barras, atual && estilos.colunaAtual]}>
                  <View style={[estilos.barra, { height: altura(mes.receitas), backgroundColor: RECEITA }]} />
                  <View style={[estilos.barra, { height: altura(mes.despesas), backgroundColor: DESPESA }]} />
                </View>
                <Text style={[estilos.nomeMes, atual && estilos.nomeAtual]}>{nome.mes}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const base = StyleSheet.create({
  valores: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  mesEscolhido: { width: 56, fontSize: 14, fontWeight: '800', color: '#162D50' },
  legenda: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  ponto: { width: 9, height: 9, borderRadius: 3 },
  texto: { fontSize: 12, color: '#64748B' },
  valor: { fontSize: 14, fontWeight: '800', color: '#162D50' },
  guia: { position: 'absolute', left: 0, right: 0, height: 0, flexDirection: 'row', alignItems: 'center' },
  eixo: { width: 42, fontSize: 11, color: '#64748B' },
  linha: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  colunas: { position: 'absolute', left: 42, right: 0, top: 0, bottom: 0, flexDirection: 'row' },
  coluna: { flex: 1, alignItems: 'center' },
  barras: {
    height: ALTURA, width: '88%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2,
    borderTopLeftRadius: 8, borderTopRightRadius: 8,
  },
  colunaAtual: { backgroundColor: '#16A34A14' },
  barra: { flex: 1, maxWidth: 13, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  nomeMes: { fontSize: 11, color: '#64748B', marginTop: 8 },
  nomeAtual: { color: '#162D50', fontWeight: '800' },
});
