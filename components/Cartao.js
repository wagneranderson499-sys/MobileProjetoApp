import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { estilosTema, useTema } from '../context/ThemeContext';

// Cartão branco com título e, se precisar, um link à direita
export default function Cartao({ titulo, acao, aoTocar, children }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  return (
    <View style={estilos.cartao}>
      <View style={estilos.topo}>
        <Text style={estilos.titulo} accessibilityRole="header">{titulo}</Text>
        {acao && (
          <TouchableOpacity onPress={aoTocar} hitSlop={14} accessibilityRole="button">
            <Text style={estilos.acao}>{acao}</Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
}

const base = StyleSheet.create({
  cartao: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 20, padding: 18, marginBottom: 16,
  },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  titulo: { flexShrink: 1, fontSize: 16, fontWeight: '800', color: '#162D50' },
  acao: { fontSize: 13, fontWeight: '700', color: '#10B981' },
});
