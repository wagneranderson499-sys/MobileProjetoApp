import React, { useEffect, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { Botao, Janela, useEstilosFormulario } from './Janela';
import { useTransactions } from '../context/TransactionContext';
import { useCategorias } from '../context/CategoryContext';
import { lerValor, valorParaCampo } from '../Services/financas';

export default function JanelaLimites({ visivel, aoFechar }) {
  const { estilos } = useEstilosFormulario();
  const { limites, salvarLimites } = useTransactions();
  const { categorias } = useCategorias();
  const [campos, setCampos] = useState({});
  const [erro, setErro] = useState('');
  const nomes = [...new Set([...categorias.map((categoria) => categoria.nome), ...Object.keys(limites)])];

  useEffect(() => {
    if (!visivel) return;
    setCampos(Object.fromEntries(Object.entries(limites).map(([nome, valor]) => [nome, valorParaCampo(valor)])));
    setErro('');
  }, [visivel]);

  async function salvar() {
    const novos = {};
    for (const nome of nomes) {
      const texto = (campos[nome] || '').trim();
      if (!texto) continue;
      const valor = lerValor(texto);
      if (!(valor >= 0)) return setErro(`Confira o valor de ${nome}.`);
      if (valor > 0) novos[nome] = valor;
    }
    try {
      await salvarLimites(novos);
      aoFechar();
    } catch (falha) {
      console.error('Erro ao salvar limites:', falha);
      Alert.alert('Erro', 'Não foi possível salvar os limites. Tente de novo.');
    }
  }

  return (
    <Janela visivel={visivel} titulo="Limites por mês" aoFechar={aoFechar}>
      <Text style={estilos.texto}>Deixe em branco as categorias sem limite.</Text>
      {nomes.map((nome) => (
        <View key={nome} style={[estilos.linha, { alignItems: 'center', marginBottom: 10 }]}>
          <Text style={[estilos.rotulo, { flex: 1, marginBottom: 0 }]} numberOfLines={2}>{nome}</Text>
          <TextInput style={[estilos.campo, { width: 150 }]} value={campos[nome] || ''}
            onChangeText={(texto) => setCampos((atual) => ({ ...atual, [nome]: texto }))}
            placeholder="Sem limite" placeholderTextColor="#94A3B8" keyboardType="decimal-pad"
            accessibilityLabel={`Limite de ${nome}`} />
        </View>
      ))}
      {erro ? <Text style={[estilos.erro, { marginTop: 8 }]} accessibilityRole="alert">{erro}</Text> : null}
      <Botao texto="Salvar" aoTocar={salvar} estilo={{ marginTop: 10 }} />
      <Botao texto="Cancelar" aoTocar={aoFechar} secundario />
    </Janela>
  );
}
