import React, { useEffect, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { Botao, Janela, Opcoes, useEstilosFormulario } from './Janela';
import { useTransactions } from '../context/TransactionContext';
import { useCategorias } from '../context/CategoryContext';
import {
  CATEGORIAS_RECEITA, OPCOES_REPETIR, dataParaTexto, ehReceita, lerData, lerValor,
  mascararData, somarMeses, valorParaCampo,
} from '../Services/financas';

const TIPOS = [{ valor: 'despesa', nome: 'Despesa' }, { valor: 'receita', nome: 'Receita' }];
const REPETICOES = OPCOES_REPETIR.map((vezes) => (
  { valor: vezes, nome: vezes === 1 ? 'Não repetir' : `${vezes} meses` }));

// "inicio" abre a janela: { tipo, valor } para um lançamento novo ou { item } para editar.
export default function JanelaLancamento({ inicio, aoFechar, aoSalvar }) {
  const { estilos } = useEstilosFormulario();
  const { salvarTransacoes, saldoInicial, salvarSaldoInicial } = useTransactions();
  const { categorias } = useCategorias();
  const [dados, setDados] = useState({});
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const item = inicio?.item;

  useEffect(() => {
    if (!inicio) return;
    const tipo = item ? (ehReceita(item) ? 'receita' : 'despesa') : inicio.tipo || 'despesa';
    const data = item ? lerData(item.data) : null;
    setErro('');
    setDados({
      tipo,
      descricao: item?.descricao || '',
      valor: item ? valorParaCampo(item.valor) : inicio.valor ? valorParaCampo(inicio.valor) : '',
      data: item ? (data ? item.data : '') : dataParaTexto(new Date()),
      categoria: item?.categoria || (item && tipo === 'receita' ? 'Outras receitas' : ''),
      vezes: 1,
    });
  }, [inicio]);

  const mudar = (campos) => setDados((atual) => ({ ...atual, ...campos }));
  const nomes = dados.tipo === 'receita' ? CATEGORIAS_RECEITA : categorias.map((categoria) => categoria.nome);
  // Mantém visível a categoria de um lançamento antigo que já foi excluída da lista
  const opcoes = dados.categoria && !nomes.includes(dados.categoria) ? [...nomes, dados.categoria] : nomes;

  async function salvar() {
    const descricao = String(dados.descricao).trim();
    const valor = lerValor(dados.valor);
    const data = lerData(dados.data);
    if (!(valor > 0)) return setErro('Informe um valor maior que zero, como 25,90.');
    if (!descricao) return setErro('Escreva uma descrição.');
    if (!data) return setErro('Confira a data. Use dia, mês e ano, como 05/12/2026.');
    if (!dados.categoria) return setErro('Escolha uma categoria.');

    const base = {
      tipo: dados.tipo, descricao, valor, categoria: dados.categoria,
      icone: dados.tipo === 'receita' ? 'arrow-up-outline' : 'arrow-down-outline',
    };
    const serie = String(Date.now());
    const itens = item
      ? [{ ...item, ...base, data: dataParaTexto(data) }]
      : Array.from({ length: dados.vezes }, (_, i) => ({
        ...base,
        data: dataParaTexto(somarMeses(data, i)),
        ...(dados.vezes > 1 ? { serie, parcela: i + 1, parcelas: dados.vezes } : {}),
      }));

    setSalvando(true);
    try {
      await salvarTransacoes(itens);
      // O valor deixou de ser saldo inicial e virou receita: sai de lá para não contar duas vezes
      if (inicio.descontarDoSaldo && dados.tipo === 'receita') {
        await salvarSaldoInicial(Math.max(saldoInicial - inicio.descontarDoSaldo, 0));
      }
      aoFechar();
      aoSalvar?.(data);
    } catch (falha) {
      console.error('Erro ao salvar lançamento:', falha);
      Alert.alert('Erro', 'Não foi possível salvar o lançamento. Tente de novo.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Janela visivel={Boolean(inicio)} titulo={item ? 'Editar lançamento' : 'Novo lançamento'} aoFechar={aoFechar}>
      <View style={estilos.grupo}>
        <Opcoes rotulo="Tipo" opcoes={TIPOS} valor={dados.tipo}
          aoEscolher={(tipo) => { if (tipo !== dados.tipo) mudar({ tipo, categoria: '' }); }} />
      </View>
      <View style={[estilos.linha, estilos.grupo]}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.rotulo}>Valor (R$)</Text>
          <TextInput style={estilos.campo} value={dados.valor} onChangeText={(valor) => mudar({ valor })}
            placeholder="0,00" placeholderTextColor="#94A3B8" keyboardType="decimal-pad" accessibilityLabel="Valor" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={estilos.rotulo}>Data</Text>
          <TextInput style={estilos.campo} value={dados.data} onChangeText={(data) => mudar({ data: mascararData(data) })}
            placeholder="dd/mm/aaaa" placeholderTextColor="#94A3B8" keyboardType="number-pad" accessibilityLabel="Data" />
        </View>
      </View>
      <View style={estilos.grupo}>
        <Text style={estilos.rotulo}>Descrição</Text>
        <TextInput style={estilos.campo} value={dados.descricao} onChangeText={(descricao) => mudar({ descricao })}
          placeholder={dados.tipo === 'receita' ? 'Ex.: Salário de dezembro' : 'Ex.: Mercado'} placeholderTextColor="#94A3B8"
          maxLength={80} accessibilityLabel="Descrição" />
      </View>
      <View style={estilos.grupo}>
        <Text style={estilos.rotulo}>Categoria</Text>
        <Opcoes rotulo="Categoria" opcoes={opcoes.map((nome) => ({ valor: nome, nome }))}
          valor={dados.categoria} aoEscolher={(categoria) => mudar({ categoria })} />
      </View>
      {!item && (
        <View style={estilos.grupo}>
          <Text style={estilos.rotulo}>Repetir</Text>
          <Opcoes rotulo="Repetir" opcoes={REPETICOES} valor={dados.vezes} aoEscolher={(vezes) => mudar({ vezes })} />
        </View>
      )}
      {erro ? <Text style={estilos.erro} accessibilityRole="alert">{erro}</Text> : null}
      <Botao texto="Salvar" aoTocar={salvar} desativado={salvando} />
      <Botao texto="Cancelar" aoTocar={aoFechar} secundario />
    </Janela>
  );
}
