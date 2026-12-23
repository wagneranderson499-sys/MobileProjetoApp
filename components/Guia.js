import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Botao } from './Janela';
import { estilosTema, useTema } from '../context/ThemeContext';

// Cartão dos passos 2 e 3. O passo 1 é a janela de saldo inicial.
export default function Guia({ passo, distancia, aoAvancar, aoPular }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const segundo = passo === 2;
  return (
    <View style={[estilos.cartao, { bottom: distancia }]} accessibilityLiveRegion="polite">
      <Text style={estilos.passo}>Passo {passo} de 3</Text>
      <Text style={estilos.titulo} accessibilityRole="header">
        {segundo ? 'Lance sua primeira receita ou despesa' : 'Veja para onde vai seu dinheiro'}
      </Text>
      <Text style={estilos.texto}>
        {segundo
          ? 'Use os dois botões destacados. Pode ser algo simples, como o mercado de hoje.'
          : 'Em Gráficos você vê os gastos por categoria, a comparação entre os meses e o relatório em PDF.'}
      </Text>
      <View style={estilos.botoes}>
        <Botao texto={segundo ? 'Pular o guia' : 'Concluir'} aoTocar={aoPular} secundario />
        <Botao texto={segundo ? 'Fazer depois' : 'Abrir Gráficos'} aoTocar={aoAvancar} secundario={segundo} estilo={{ flex: 1 }} />
      </View>
    </View>
  );
}

const base = StyleSheet.create({
  cartao: {
    position: 'absolute', left: 16, right: 16, padding: 18, borderRadius: 20,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1',
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 12,
  },
  passo: { fontSize: 12, fontWeight: '700', color: '#10B981' },
  titulo: { fontSize: 17, fontWeight: '800', color: '#162D50', marginTop: 4 },
  texto: { fontSize: 14, lineHeight: 20, color: '#64748B', marginTop: 6, marginBottom: 12 },
  botoes: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
