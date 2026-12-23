import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Botao, Janela } from './Janela';
import ImagemDoMes from './ImagemDoMes';
import { corTema, estilosTema, useTema } from '../context/ThemeContext';
import { usePeriodo } from '../context/PeriodoContext';
import { useCategorias } from '../context/CategoryContext';
import { useTransactions } from '../context/TransactionContext';
import {
  compartilharExcel, compartilharImagem, compartilharPdf, compartilharWord, dadosDoMes,
} from '../Services/exportar';
import { TAMANHO_IMAGEM } from '../Services/imagem';

const FORMATOS = [
  { nome: 'PDF', texto: 'Para imprimir ou mandar para alguém', icone: 'document-text-outline', gerar: compartilharPdf },
  { nome: 'Excel', texto: 'Para mexer nos números', icone: 'grid-outline', gerar: compartilharExcel },
  { nome: 'Word', texto: 'Para editar ou juntar em outro documento', icone: 'create-outline', gerar: compartilharWord },
  { nome: 'Imagem', texto: 'Resumo do mês para mandar no WhatsApp', icone: 'image-outline' },
];

export default function JanelaExportar({ visivel, aoFechar }) {
  const { escuro } = useTema();
  const estilos = React.useMemo(() => estilosTema(base, escuro), [escuro]);
  const { periodo } = usePeriodo();
  const { categorias } = useCategorias();
  const { transacoes, saldoInicial, limites } = useTransactions();
  const [verImagem, setVerImagem] = useState(false);
  const [esconderValores, setEsconderValores] = useState(false);
  const [gerando, setGerando] = useState('');
  const imagem = useRef(null);
  const conta = { transacoes, periodo, saldoInicial, limites, categorias };

  function fechar() {
    setVerImagem(false);
    aoFechar();
  }
  async function gerar(nome, tarefa) {
    if (gerando) return;
    setGerando(nome);
    try {
      await tarefa();
      fechar();
    } catch (falha) {
      console.error(`Erro ao exportar ${nome}:`, falha);
      Alert.alert('Erro', 'Não foi possível gerar o arquivo. Tente de novo.');
    } finally {
      setGerando('');
    }
  }
  const enviarImagem = () => gerar('Imagem', async () => {
    const base64 = await new Promise((resolver) => {
      imagem.current.toDataURL(resolver, { width: TAMANHO_IMAGEM.largura, height: TAMANHO_IMAGEM.altura });
    });
    await compartilharImagem(base64.replace(/\s/g, ''), periodo);
  });

  if (verImagem) {
    return (
      <Janela visivel={visivel} titulo="Imagem do mês" aoFechar={fechar}>
        <View style={estilos.previa}>
          <ImagemDoMes dados={dadosDoMes(conta)} esconderValores={esconderValores} largura={280} referencia={imagem} />
        </View>
        <View style={estilos.chave}>
          <Text style={estilos.chaveTexto}>Esconder os valores e mostrar só as porcentagens</Text>
          <Switch value={esconderValores} onValueChange={setEsconderValores} accessibilityLabel="Esconder os valores"
            trackColor={{ false: '#CBD5E1', true: '#10B981' }} thumbColor="#FFFFFF" />
        </View>
        <Botao texto={gerando ? 'Gerando...' : 'Compartilhar'} aoTocar={enviarImagem} desativado={Boolean(gerando)} />
        <Botao texto="Voltar" aoTocar={() => setVerImagem(false)} secundario />
      </Janela>
    );
  }
  return (
    <Janela visivel={visivel} titulo="Exportar o mês" aoFechar={fechar}>
      {FORMATOS.map((formato) => (
        <TouchableOpacity key={formato.nome} style={estilos.formato} disabled={Boolean(gerando)} accessibilityRole="button"
          onPress={() => (formato.gerar ? gerar(formato.nome, () => formato.gerar(conta)) : setVerImagem(true))}>
          <View style={estilos.icone}>
            {gerando === formato.nome
              ? <ActivityIndicator color={corTema('#162D50', escuro)} />
              : <Ionicons name={formato.icone} size={21} color={corTema('#162D50', escuro)} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nome}>{formato.nome}</Text>
            <Text style={estilos.texto}>{formato.texto}</Text>
          </View>
        </TouchableOpacity>
      ))}
      <Botao texto="Cancelar" aoTocar={fechar} secundario />
    </Janela>
  );
}

const base = StyleSheet.create({
  formato: {
    flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 66, paddingHorizontal: 13, marginBottom: 10,
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, backgroundColor: '#FFFFFF',
  },
  icone: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#E8EEF5', alignItems: 'center', justifyContent: 'center' },
  nome: { fontSize: 15, fontWeight: '800', color: '#162D50' },
  texto: { fontSize: 13, color: '#64748B', marginTop: 2 },
  previa: { alignSelf: 'center', borderRadius: 14, overflow: 'hidden', marginBottom: 14 },
  chave: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, marginBottom: 12 },
  chaveTexto: { flex: 1, fontSize: 14, lineHeight: 19, color: '#162D50' },
});
