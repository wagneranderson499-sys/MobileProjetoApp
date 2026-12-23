// Regras de valores, datas e cálculos. São as mesmas do site (static/finance.js).
import { chaveDaTransacao, moverMes } from '../context/PeriodoContext';

export const CATEGORIAS_RECEITA = ['Salário', 'Freelance', 'Vendas', 'Rendimentos', 'Outras receitas'];
export const OPCOES_REPETIR = [1, 2, 3, 6, 10, 12];

// As mesmas cores do site. "claro" e "escuro" se referem ao fundo onde aparecem.
const CORES_CATEGORIAS = {
  'Moradia': { claro: '#257de0', escuro: '#338ced' },
  'Serviços': { claro: '#f47230', escuro: '#e76624' },
  'Educação': { claro: '#00b894', escuro: '#00a888' },
  'Alimentação': { claro: '#f2a600', escuro: '#d28e05' },
  'Lazer': { claro: '#ee7fac', escuro: '#e24d8b' },
  'Saúde': { claro: '#008a17', escuro: '#0aac23' },
  'Transporte': { claro: '#6a4ce2', escuro: '#9887ef' },
};
const COR_PRIMEIRA_CRIADA = { claro: '#ec4647', escuro: '#eb6263' };
const COR_OUTROS = { claro: '#9aa3b2', escuro: '#7c879b' };

// ---------- Valores ----------
export function formatarMoeda(valor) {
  const numero = Number(valor) || 0;
  const [inteiro, centavos] = Math.abs(numero).toFixed(2).split('.');
  const sinal = numero <= -0.005 ? '-' : '';
  return `${sinal}R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
}
// Aceita 1234,56, 1.234,56 e 1234.56. Devolve NaN quando não é um número.
export function lerValor(texto) {
  let limpo = String(texto).replace(/[R$\s]/g, '');
  if (limpo.includes(',')) limpo = limpo.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(limpo)) limpo = limpo.replace(/\./g, '');
  return /^-?\d+(\.\d+)?$/.test(limpo) ? Math.round(parseFloat(limpo) * 100) / 100 : NaN;
}
export const valorParaCampo = (valor) => (Number(valor) || 0).toFixed(2).replace('.', ',');

// ---------- Datas ----------
const doisDigitos = (numero) => String(numero).padStart(2, '0');
export function dataParaTexto(data) {
  return `${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)}/${data.getFullYear()}`;
}
// Guarda sempre dd/mm/aaaa. Devolve null quando a data não existe.
export function lerData(texto) {
  const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(texto).trim());
  if (!partes) return null;
  const [dia, mes, ano] = partes.slice(1).map(Number);
  const data = new Date(ano, mes - 1, dia, 12);
  const existe = data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
  return existe && ano >= 1900 && ano <= 2200 ? data : null;
}
// Coloca as barras enquanto a pessoa digita
export function mascararData(texto) {
  const numeros = texto.replace(/\D/g, '').slice(0, 8);
  return [numeros.slice(0, 2), numeros.slice(2, 4), numeros.slice(4)].filter(Boolean).join('/');
}
// Dia 31 repetido em um mês mais curto cai no último dia desse mês
export function somarMeses(data, quantidade) {
  const ultimoDia = new Date(data.getFullYear(), data.getMonth() + quantidade + 1, 0).getDate();
  return new Date(data.getFullYear(), data.getMonth() + quantidade, Math.min(data.getDate(), ultimoDia), 12);
}
export function mesCurto(chave) {
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const [ano, mes] = chave.split('-').map(Number);
  return { mes: nomes[mes - 1], completo: `${nomes[mes - 1]}/${String(ano).slice(2)}` };
}

// ---------- Cálculos ----------
export const ehReceita = (item) => String(item.tipo || '').toLowerCase() === 'receita';
export function somar(itens, tipo) {
  return itens.reduce((total, item) => (
    !tipo || ehReceita(item) === (tipo === 'receita') ? total + (Number(item.valor) || 0) : total), 0);
}
export function resumoDoMes(transacoes, chave) {
  const itens = transacoes.filter((item) => chaveDaTransacao(item.data) === chave);
  const receitas = somar(itens, 'receita');
  const despesas = somar(itens, 'despesa');
  return { chave, itens, receitas, despesas, resultado: receitas - despesas };
}
export function resumoDosMeses(transacoes, ultimo, quantidade) {
  return Array.from({ length: quantidade }, (_, i) =>
    resumoDoMes(transacoes, moverMes(ultimo, i - quantidade + 1)));
}
// Saldo inicial mais tudo o que entrou e saiu até o fim do mês
export function saldoAteOMes(transacoes, chave, saldoInicial) {
  return transacoes.reduce((saldo, item) => {
    const mes = chaveDaTransacao(item.data);
    if (!mes || mes > chave) return saldo;
    return saldo + (ehReceita(item) ? 1 : -1) * (Number(item.valor) || 0);
  }, saldoInicial);
}

// A primeira categoria criada pela pessoa tem cor própria e as demais entram em "Outros"
export function agruparCategorias(itens, categorias) {
  const nomeDe = (item) => item.categoria || 'Outros';
  const ehCriada = (nome) => !CORES_CATEGORIAS[nome] && nome !== 'Outros';
  const primeira = categorias.map((categoria) => categoria.nome).find(ehCriada);
  const grupos = new Map();
  let reunidas = false;

  itens.filter((item) => !ehReceita(item) && Number(item.valor) > 0).forEach((item) => {
    let nome = nomeDe(item);
    let cores = CORES_CATEGORIAS[nome];
    if (!cores && nome === primeira) cores = COR_PRIMEIRA_CRIADA;
    if (!cores) {
      if (nome !== 'Outros') reunidas = true;
      nome = 'Outros';
      cores = COR_OUTROS;
    }
    const grupo = grupos.get(nome) || { nome, cores, total: 0, itens: [] };
    grupo.total += Number(item.valor);
    grupo.itens.push(item);
    grupos.set(nome, grupo);
  });
  if (reunidas) grupos.get('Outros').nome = 'Outros e demais';

  const lista = [...grupos.values()].sort((a, b) => b.total - a.total);
  const total = lista.reduce((soma, grupo) => soma + grupo.total, 0);
  return lista.map((grupo) => ({
    ...grupo,
    porcentagem: Math.round((grupo.total / total) * 100),
    icone: categorias.find((categoria) => categoria.nome === grupo.nome)?.icone
      || 'ellipsis-horizontal-circle-outline',
  }));
}

export function situacaoDosLimites(itens, limites) {
  return Object.entries(limites)
    .filter(([, limite]) => limite > 0)
    .map(([nome, limite]) => {
      const gasto = somar(itens.filter((item) => (item.categoria || 'Outros') === nome), 'despesa');
      const resta = limite - gasto;
      const uso = gasto / limite;
      return { nome, limite, gasto, resta, uso, passou: resta <= -0.005, perto: uso >= 0.8 };
    })
    .sort((a, b) => b.uso - a.uso);
}

// ---------- Gráficos ----------
export function valorCompacto(valor) {
  const curto = (numero) => String(Math.round(numero * 10) / 10).replace('.', ',');
  const tamanho = Math.abs(valor);
  if (tamanho >= 1e6) return `${curto(valor / 1e6)} mi`;
  if (tamanho >= 1e3) return `${curto(valor / 1e3)} mil`;
  return String(Math.round(valor));
}
// Escolhe números redondos para as linhas do gráfico
export function escalaDoGrafico(menor, maior) {
  const faixa = Math.max(maior - menor, 4);
  const potencia = 10 ** Math.floor(Math.log10(faixa / 4));
  const passo = [1, 2, 2.5, 5, 10].map((n) => n * potencia).find((n) => n >= faixa / 4);
  const minimo = Math.floor(menor / passo) * passo;
  const maximo = Math.max(Math.ceil(maior / passo) * passo, minimo + passo);
  const linhas = Array.from({ length: Math.round((maximo - minimo) / passo) + 1 }, (_, i) => minimo + i * passo);
  return { linhas, minimo, maximo };
}
export function compararComAnterior(valor, anterior, nomeDoMes) {
  if (!(anterior > 0)) return `Nada registrado em ${nomeDoMes}`;
  const diferenca = valor - anterior;
  if (Math.abs(diferenca) < 0.005) return `Igual a ${nomeDoMes}`;
  return `${formatarMoeda(Math.abs(diferenca))} a ${diferenca > 0 ? 'mais' : 'menos'} que em ${nomeDoMes}`;
}
