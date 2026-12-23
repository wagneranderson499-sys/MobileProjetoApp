import React, { useEffect, useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity } from 'react-native';
import { Botao, Janela, useEstilosFormulario } from './Janela';
import { useTransactions } from '../context/TransactionContext';
import { lerValor, valorParaCampo } from '../Services/financas';

// "guia" troca o texto para o primeiro passo de quem acabou de criar a conta
export default function JanelaSaldo({ visivel, guia, aoFechar, aoSalvar, aoVirarReceita }) {
  const { estilos } = useEstilosFormulario();
  const { saldoInicial, salvarSaldoInicial } = useTransactions();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!visivel) return;
    setTexto(saldoInicial ? valorParaCampo(saldoInicial) : '');
    setErro('');
  }, [visivel]);

  async function salvar() {
    const valor = lerValor(texto || '0');
    if (Number.isNaN(valor)) return setErro('Informe um valor como 1.500,00.');
    try {
      if (valor !== saldoInicial) await salvarSaldoInicial(valor);
      aoSalvar();
    } catch (falha) {
      console.error('Erro ao salvar saldo:', falha);
      Alert.alert('Erro', 'Não foi possível salvar o saldo. Tente de novo.');
    }
  }
  function virarReceita() {
    const valor = lerValor(texto || '0');
    if (!(valor > 0)) return setErro('Informe um valor maior que zero.');
    aoVirarReceita(valor);
  }

  return (
    <Janela visivel={visivel} titulo={guia ? 'Quanto você tem hoje?' : 'Saldo inicial'} aoFechar={aoFechar}>
      <Text style={estilos.texto}>
        {guia
          ? 'Passo 1 de 3. Some o que está na conta e na carteira. É o ponto de partida do seu saldo e não conta como receita.'
          : 'Use para o dinheiro que você já tinha antes de começar a usar o FinanceControl. Ele entra no saldo, mas não conta como receita.'}
      </Text>
      <Text style={estilos.rotulo}>Valor (R$)</Text>
      <TextInput style={[estilos.campo, { marginBottom: 16 }]} value={texto} onChangeText={setTexto}
        placeholder="0,00" placeholderTextColor="#94A3B8"
        keyboardType={guia ? 'decimal-pad' : 'numbers-and-punctuation'} accessibilityLabel="Valor do saldo" />
      {erro ? <Text style={estilos.erro} accessibilityRole="alert">{erro}</Text> : null}
      {!guia && (
        <>
          <Text style={[estilos.texto, { marginBottom: 4 }]}>Recebeu esse dinheiro agora, como salário ou venda?</Text>
          <TouchableOpacity onPress={virarReceita} style={{ paddingVertical: 10, marginBottom: 14 }}>
            <Text style={estilos.link}>Registrar como receita</Text>
          </TouchableOpacity>
        </>
      )}
      <Botao texto={guia ? 'Continuar' : 'Salvar'} aoTocar={salvar} />
      <Botao texto={guia ? 'Pular o guia' : 'Cancelar'} aoTocar={aoFechar} secundario />
    </Janela>
  );
}
