// Conta de demonstração: dados fictícios que ficam só no celular e nunca vão para o servidor
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dataParaTexto } from './financas';
import { CATEGORIAS_PADRAO, ID_DEMONSTRACAO, gravarConta } from './sincronizacao';

function criarExemplos() {
  const hoje = new Date();
  const modelo = [
    [5, 'receita', 'Salário', 'Salário', 2850, 0],
    [18, 'receita', 'Site para cliente', 'Freelance', 600, 220],
    [6, 'despesa', 'Aluguel', 'Moradia', 780, 0],
    [8, 'despesa', 'Mercado do mês', 'Alimentação', 465, 90],
    [9, 'despesa', 'Internet', 'Serviços', 99.9, 0],
    [10, 'despesa', 'Conta de luz', 'Moradia', 142, 45],
    [11, 'despesa', 'Curso de inglês', 'Educação', 160, 0],
    [12, 'despesa', 'Passagens de ônibus', 'Transporte', 118, 30],
    [14, 'despesa', 'Farmácia', 'Saúde', 64, 50],
    [15, 'despesa', 'Lanche com os amigos', 'Lazer', 72, 60],
    [20, 'despesa', 'Feira', 'Alimentação', 95, 35],
  ];
  return Array.from({ length: 6 }, (_, atras) => {
    const mes = new Date(hoje.getFullYear(), hoje.getMonth() - atras, 1);
    const ultimoDia = atras === 0 ? hoje.getDate() : 28;
    return modelo.map(([dia, tipo, descricao, categoria, valor, variacao], i) => ({
      id: `demo-${atras}-${i}`, tipo, descricao, categoria,
      valor: Math.round((valor + Math.sin((mes.getMonth() + 1) * (i + 2)) * variacao) * 100) / 100,
      data: dataParaTexto(new Date(mes.getFullYear(), mes.getMonth(), Math.min(dia, ultimoDia), 12)),
    }));
  }).flat();
}

export async function entrarNaDemonstracao() {
  await gravarConta(ID_DEMONSTRACAO, {
    transacoes: criarExemplos(),
    saldoInicial: 500,
    limites: { 'Alimentação': 600, 'Lazer': 150, 'Transporte': 120 },
    categorias: CATEGORIAS_PADRAO,
  });
  await AsyncStorage.setItem('@usuario_logado', JSON.stringify({
    id: ID_DEMONSTRACAO, nome: 'Visitante', email: 'Conta de demonstração',
  }));
}
