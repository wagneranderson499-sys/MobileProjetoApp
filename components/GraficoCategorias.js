import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { estilosTema, useTema } from '../context/ThemeContext';
import { formatarMoeda } from '../Services/financas';

const TAMANHO = 168;
const ESPESSURA = 26;
const RAIO = (TAMANHO - ESPESSURA) / 2;
const VOLTA = 2 * Math.PI * RAIO;

function Rosca({ grupos, total, cor, estilos }) {
  let inicio = 0;
  const espaco = grupos.length > 1 ? 2.5 : 0;
  return (
    <View style={estilos.rosca}>
      <Svg width={TAMANHO} height={TAMANHO}>
        {grupos.map((grupo) => {
          const parte = (grupo.total / total) * VOLTA;
          const arco = (
            <Circle key={grupo.nome} cx={TAMANHO / 2} cy={TAMANHO / 2} r={RAIO} fill="none"
              stroke={cor(grupo)} strokeWidth={ESPESSURA}
              strokeDasharray={[Math.max(parte - espaco, 1), VOLTA]} strokeDashoffset={-inicio}
              transform={`rotate(-90 ${TAMANHO / 2} ${TAMANHO / 2})`} />
          );
          inicio += parte;
          return arco;
        })}
      </Svg>
      <View style={estilos.centro}>
        <Text style={estilos.texto}>Total</Text>
        <Text style={estilos.total} numberOfLines={1} adjustsFontSizeToFit>{formatarMoeda(total)}</Text>
      </View>
    </View>
  );
}

// Com "detalhado", tocar em uma categoria abre os lançamentos dela
export default function GraficoCategorias({ grupos, detalhado }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const [aberta, setAberta] = useState(null);
  const cor = (grupo) => grupo.cores[escuro ? 'escuro' : 'claro'];
  const total = grupos.reduce((soma, grupo) => soma + grupo.total, 0);
  if (!grupos.length) return <Text style={estilos.vazio}>Nenhuma despesa neste mês.</Text>;

  return (
    <View>
      <Rosca grupos={grupos} total={total} cor={cor} estilos={estilos} />
      {grupos.map((grupo) => {
        const conteudo = (
          <>
            {detalhado
              ? <View style={[estilos.icone, { backgroundColor: `${cor(grupo)}22` }]}><Ionicons name={grupo.icone} size={17} color={cor(grupo)} /></View>
              : <View style={[estilos.ponto, { backgroundColor: cor(grupo) }]} />}
            <Text style={estilos.nome} numberOfLines={1}>{grupo.nome}</Text>
            <Text style={estilos.valor}>{formatarMoeda(grupo.total)}</Text>
            <Text style={estilos.porcentagem}>{grupo.porcentagem}%</Text>
          </>
        );
        if (!detalhado) return <View key={grupo.nome} style={estilos.linha}>{conteudo}</View>;
        const mostrar = aberta === grupo.nome;
        return (
          <View key={grupo.nome} style={estilos.grupo}>
            <TouchableOpacity style={estilos.linha} onPress={() => setAberta(mostrar ? null : grupo.nome)}
              accessibilityRole="button" accessibilityState={{ expanded: mostrar }}>
              {conteudo}
              <Ionicons name={mostrar ? 'chevron-up' : 'chevron-down'} size={16} color="#94A3B8" />
            </TouchableOpacity>
            {mostrar && grupo.itens.map((item) => (
              <View key={item.id} style={estilos.item}>
                <Text style={estilos.texto}>{item.data.slice(0, 5)}</Text>
                <Text style={estilos.descricao} numberOfLines={1}>{item.descricao}</Text>
                <Text style={estilos.texto}>{formatarMoeda(item.valor)}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const base = StyleSheet.create({
  rosca: { width: TAMANHO, height: TAMANHO, alignSelf: 'center', marginTop: 2, marginBottom: 14 },
  centro: { position: 'absolute', top: 0, bottom: 0, left: ESPESSURA + 8, right: ESPESSURA + 8, alignItems: 'center', justifyContent: 'center' },
  total: { fontSize: 16, fontWeight: '800', color: '#162D50', marginTop: 2 },
  texto: { fontSize: 12, color: '#64748B' },
  vazio: { fontSize: 14, color: '#64748B', textAlign: 'center', paddingVertical: 24 },
  linha: { flexDirection: 'row', alignItems: 'center', minHeight: 36, gap: 10 },
  grupo: { borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingVertical: 6 },
  ponto: { width: 11, height: 11, borderRadius: 4 },
  icone: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  nome: { flex: 1, fontSize: 14, fontWeight: '600', color: '#162D50' },
  valor: { fontSize: 14, fontWeight: '700', color: '#162D50' },
  porcentagem: { width: 38, textAlign: 'right', fontSize: 13, color: '#64748B' },
  item: { flexDirection: 'row', gap: 10, paddingVertical: 7, paddingLeft: 44 },
  descricao: { flex: 1, fontSize: 13, color: '#162D50' },
});
