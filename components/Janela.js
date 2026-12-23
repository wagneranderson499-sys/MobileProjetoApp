import React from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { corTema, estilosTema, useTema } from '../context/ThemeContext';

// Janela que sobe de baixo, usada em todos os formulários do painel
export function Janela({ visivel, titulo, aoFechar, children }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={aoFechar}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={estilos.fundo}>
          <View style={estilos.janela}>
            <View style={estilos.cabecalho}>
              <Text style={estilos.titulo} accessibilityRole="header">{titulo}</Text>
              <TouchableOpacity style={estilos.fechar} onPress={aoFechar} accessibilityLabel="Fechar">
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 + insets.bottom }}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function useEstilosFormulario() {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  return { estilos, cor: (valor) => corTema(valor, escuro) };
}

export function Opcoes({ opcoes, valor, aoEscolher, rotulo }) {
  const { estilos } = useEstilosFormulario();
  return (
    <View style={estilos.opcoes} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      {opcoes.map((opcao) => {
        const escolhida = opcao.valor === valor;
        return (
          <TouchableOpacity
            key={String(opcao.valor)}
            style={[estilos.opcao, escolhida && estilos.opcaoEscolhida]}
            onPress={() => aoEscolher(opcao.valor)}
            accessibilityRole="radio"
            accessibilityState={{ checked: escolhida }}
          >
            <Text style={[estilos.opcaoTexto, escolhida && estilos.opcaoTextoEscolhida]}>{opcao.nome}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Botao({ texto, aoTocar, secundario, desativado, estilo }) {
  const { estilos } = useEstilosFormulario();
  return (
    <TouchableOpacity
      style={[secundario ? estilos.botaoSecundario : estilos.botao, desativado && { opacity: 0.6 }, estilo]}
      onPress={aoTocar}
      disabled={desativado}
      accessibilityRole="button"
    >
      <Text style={secundario ? estilos.botaoSecundarioTexto : estilos.botaoTexto}>{texto}</Text>
    </TouchableOpacity>
  );
}

const base = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  janela: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 25, borderTopRightRadius: 25,
    maxHeight: '92%', paddingTop: 18,
  },
  cabecalho: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16 },
  titulo: { flex: 1, fontSize: 18, fontWeight: '800', color: '#162D50' },
  fechar: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: '#F1F5F9',
    alignItems: 'center', justifyContent: 'center',
  },
  grupo: { marginBottom: 18 },
  rotulo: { fontSize: 13, fontWeight: '700', color: '#162D50', marginBottom: 7 },
  texto: { fontSize: 14, lineHeight: 20, color: '#64748B', marginBottom: 16 },
  linha: { flexDirection: 'row', gap: 12 },
  campo: {
    minHeight: 50, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, paddingHorizontal: 14,
    fontSize: 15, color: '#162D50', backgroundColor: '#F8FAFC',
  },
  erro: { fontSize: 13, color: '#EF4444', fontWeight: '600', marginBottom: 12 },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcao: {
    minHeight: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12,
    borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFFFFF',
  },
  opcaoEscolhida: { borderColor: '#10B981', backgroundColor: '#F0FDF4' },
  opcaoTexto: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  opcaoTextoEscolhida: { color: '#162D50', fontWeight: '800' },
  botao: {
    minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#10B981', paddingHorizontal: 18,
  },
  botaoTexto: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  botaoSecundario: {
    minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18,
  },
  botaoSecundarioTexto: { fontSize: 14, fontWeight: '700', color: '#64748B' },
  link: { fontSize: 14, fontWeight: '700', color: '#10B981' },
});
