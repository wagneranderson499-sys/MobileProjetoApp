// Sincronização com a conta.
// O servidor guarda os dados oficiais. O celular guarda uma cópia, para abrir
// rápido e funcionar sem internet, e uma lista do que ainda falta enviar.
// O site segue as mesmas regras em static/sincronizacao.js.
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ENDERECO = 'https://financecontrol-5bg3.onrender.com/api/dados/sincronizar';
const ITENS_POR_ENVIO = 500;
const NOVA_TENTATIVA = 30000;

export const CATEGORIAS_PADRAO = [
  { id: '1', nome: 'Alimentação', icone: 'fast-food-outline' },
  { id: '2', nome: 'Moradia', icone: 'home-outline' },
  { id: '3', nome: 'Transporte', icone: 'car-outline' },
  { id: '4', nome: 'Lazer', icone: 'game-controller-outline' },
  { id: '5', nome: 'Saúde', icone: 'medical-outline' },
  { id: '6', nome: 'Educação', icone: 'book-outline' },
  { id: '7', nome: 'Serviços', icone: 'construct-outline' },
  { id: '8', nome: 'Outros', icone: 'ellipsis-horizontal-circle-outline' },
];

const chaves = (id) => ({
  transacoes: `@transacoes_user_${id}`,
  categorias: `@categorias_user_${id}`,
  saldoInicial: `@saldo_inicial_user_${id}`,
  pendentes: `@pendentes_user_${id}`,
  sincronizado: `@sincronizado_user_${id}`,
});

async function ler(chave, padrao) {
  try {
    return JSON.parse(await AsyncStorage.getItem(chave)) ?? padrao;
  } catch {
    return padrao;
  }
}
const gravar = (chave, valor) => AsyncStorage.setItem(chave, JSON.stringify(valor));

// Uma gravação por vez, para duas mudanças seguidas não se sobrescreverem.
let fila = Promise.resolve();
function naFila(tarefa) {
  const resultado = fila.then(tarefa);
  fila = resultado.catch(() => {});
  return resultado;
}

// ---------- Conta ----------
function identificar(usuario) {
  if (!usuario || typeof usuario !== 'object') return null;
  const id = usuario.id ?? usuario.usuarioId;
  if (id !== null && id !== undefined && String(id).trim()) return String(id);
  if (typeof usuario.email === 'string' && usuario.email.trim()) {
    return usuario.email.trim().toLowerCase();
  }
  return null;
}
// O id e o token são lidos juntos, para nunca enviar os dados de uma conta com o token de outra.
export async function contaAtual() {
  const usuario = await ler('@usuario_logado', null);
  return { id: identificar(usuario), token: usuario?.token || null };
}

// ---------- Avisos para as telas ----------
const ouvintes = new Set();
export function aoMudarDados(ouvinte) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}
export function avisar(evento = {}) {
  ouvintes.forEach((ouvinte) => ouvinte(evento));
}

// ---------- Datas e ordem ----------
function dataParaServidor(data) {
  const texto = String(data || '').trim();
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (partes) return `${partes[3]}-${partes[2]}-${partes[1]}`;
  return /^\d{4}-\d{2}-\d{2}/.test(texto) ? texto.slice(0, 10) : null;
}
const dataParaApp = (data) => data.split('-').reverse().join('/');

// Do mais recente para o mais antigo
function ordenar(lista) {
  const posicao = (item) => `${dataParaServidor(item.data) || ''} ${item.id}`;
  return [...lista].sort((a, b) => (posicao(a) < posicao(b) ? 1 : -1));
}

function paraServidor(item) {
  const receita = String(item.tipo || '').toLowerCase() === 'receita';
  return {
    id: String(item.id),
    tipo: receita ? 'receita' : 'despesa',
    descricao: item.descricao,
    valor: Number(item.valor) || 0,
    categoria: item.categoria || (receita ? 'Outras receitas' : 'Outros'),
    data: dataParaServidor(item.data),
    serie: item.serie ?? null,
    parcela: item.parcela ?? null,
    parcelas: item.parcelas ?? null,
  };
}
function paraApp(item) {
  return {
    ...item,
    data: dataParaApp(item.data),
    icone: item.tipo === 'receita' ? 'arrow-up-outline' : 'arrow-down-outline',
  };
}

// ---------- Leitura e mudanças feitas no celular ----------
export async function lerTransacoes(id) {
  const lista = await ler(chaves(id).transacoes, []);
  return Array.isArray(lista) ? lista.map((item) => ({ ...item, id: String(item.id) })) : [];
}
export async function lerSaldoInicial(id) {
  return Number(await ler(chaves(id).saldoInicial, 0)) || 0;
}
export async function jaSincronizou(id) {
  return (await ler(chaves(id).sincronizado, false)) === true;
}

async function lerPendentes(id) {
  const salvos = (await ler(chaves(id).pendentes, null)) || {};
  return {
    numero: salvos.numero || 0,
    salvar: salvos.salvar || {},
    excluir: salvos.excluir || {},
    ajustes: salvos.ajustes || {},
  };
}
function temPendentes(pendentes) {
  return [pendentes.salvar, pendentes.excluir, pendentes.ajustes]
    .some((grupo) => Object.keys(grupo).length > 0);
}
// Cada mudança recebe um número. Se mudar de novo durante o envio, o número
// fica diferente e a mudança continua na lista.
async function anotar(id, grupo, nome) {
  const pendentes = await lerPendentes(id);
  pendentes.numero += 1;
  pendentes[grupo][nome] = pendentes.numero;
  if (grupo === 'excluir') delete pendentes.salvar[nome];
  await gravar(chaves(id).pendentes, pendentes);
}

export function guardarTransacao(id, item) {
  return naFila(async () => {
    const lista = ordenar([item, ...(await lerTransacoes(id))]);
    await gravar(chaves(id).transacoes, lista);
    await anotar(id, 'salvar', item.id);
    return lista;
  });
}
export function excluirTransacao(id, transacaoId) {
  return naFila(async () => {
    const lista = (await lerTransacoes(id)).filter((item) => item.id !== String(transacaoId));
    await gravar(chaves(id).transacoes, lista);
    await anotar(id, 'excluir', String(transacaoId));
    return lista;
  });
}

export function lerCategorias(id) {
  return naFila(async () => {
    const daConta = await ler(chaves(id).categorias, null);
    if (Array.isArray(daConta) && daConta.length) return daConta;
    // Antes as categorias eram uma lista só para o celular inteiro
    const antigas = await ler('@categorias_app', null);
    const lista = Array.isArray(antigas) && antigas.length ? antigas : CATEGORIAS_PADRAO;
    await gravar(chaves(id).categorias, lista);
    await AsyncStorage.removeItem('@categorias_app');
    return lista;
  });
}
export function guardarCategorias(id, categorias) {
  return naFila(async () => {
    await gravar(chaves(id).categorias, categorias);
    await anotar(id, 'ajustes', 'categorias');
  });
}
function categoriasParaApp(nomes, atuais) {
  return nomes.map((nome) =>
    atuais.find((categoria) => categoria.nome === nome)
    || CATEGORIAS_PADRAO.find((categoria) => categoria.nome === nome)
    || { id: `conta-${nome}`, nome, icone: 'pricetag-outline' });
}

// ---------- Envio ----------
async function prepararPrimeiroEnvio(id) {
  const pendentes = await lerPendentes(id);
  pendentes.numero += 1;
  (await lerTransacoes(id)).forEach((item) => { pendentes.salvar[item.id] ??= pendentes.numero; });
  await gravar(chaves(id).pendentes, pendentes);
}

async function montarPedido(id) {
  const pendentes = await lerPendentes(id);
  const parte = (grupo) => Object.fromEntries(Object.entries(grupo).slice(0, ITENS_POR_ENVIO));
  const enviados = {
    salvar: parte(pendentes.salvar),
    excluir: parte(pendentes.excluir),
    ajustes: { ...pendentes.ajustes },
  };
  const pedido = {
    salvar: (await lerTransacoes(id)).filter((item) => enviados.salvar[item.id]).map(paraServidor),
    excluir: Object.keys(enviados.excluir),
  };
  const nomes = ((await ler(chaves(id).categorias, null)) || []).map((categoria) => categoria.nome);
  if (enviados.ajustes.categorias) {
    pedido.ajustes = { categorias: nomes };
  } else if (!(await jaSincronizou(id)) && nomes.length
      && nomes.join('|') !== CATEGORIAS_PADRAO.map((categoria) => categoria.nome).join('|')) {
    pedido.primeiroEnvio = { categorias: nomes };
  }
  return { pedido, enviados };
}

// Junta a resposta do servidor com o que mudou aqui enquanto ela não chegava
async function aplicarResposta(id, resposta, enviados) {
  const chave = chaves(id);
  const pendentes = await lerPendentes(id);
  ['salvar', 'excluir', 'ajustes'].forEach((grupo) => {
    Object.entries(enviados[grupo]).forEach(([nome, numero]) => {
      if (pendentes[grupo][nome] === numero) delete pendentes[grupo][nome];
    });
  });

  const recusados = new Set(resposta.recusados || []);
  const ficam = (await lerTransacoes(id))
    .map((item) => (recusados.has(item.id) ? { ...item, recusado: true } : item))
    .filter((item) => item.recusado || pendentes.salvar[item.id]);
  const locais = new Set(ficam.map((item) => item.id));
  const daConta = resposta.lancamentos
    .filter((item) => !locais.has(item.id) && !pendentes.excluir[item.id])
    .map(paraApp);
  await gravar(chave.transacoes, ordenar([...ficam, ...daConta]));

  const { saldoInicial, categorias } = resposta.ajustes;
  if (saldoInicial !== null) await gravar(chave.saldoInicial, saldoInicial);
  if (categorias?.length && !pendentes.ajustes.categorias) {
    const atuais = (await ler(chave.categorias, null)) || [];
    await gravar(chave.categorias, categoriasParaApp(categorias, atuais));
  }
  await gravar(chave.pendentes, pendentes);
  await gravar(chave.sincronizado, true);
  return temPendentes(pendentes);
}

let emAndamento = null;
let pedirDeNovo = false;
let novaTentativa = null;

async function enviarEBuscar() {
  const { id, token } = await contaAtual();
  if (!id) return;
  if (!token) {
    // Sessões abertas antes de existir o token precisam de um novo login
    avisar({ id, situacao: 'entrar' });
    return;
  }
  if (!(await jaSincronizou(id))) {
    avisar({ id, situacao: 'buscando' });
    await naFila(() => prepararPrimeiroEnvio(id));
  }
  try {
    let falta = true;
    while (falta) {
      const { pedido, enviados } = await naFila(() => montarPedido(id));
      const { data } = await axios.post(ENDERECO, pedido, {
        timeout: 90000,
        headers: { Authorization: `Bearer ${token}` },
      });
      falta = await naFila(() => aplicarResposta(id, data, enviados));
      // Se a pessoa trocou de conta, o resto fica para o próximo login dela
      if ((await contaAtual()).id !== id) return;
      avisar({ id, dados: true, situacao: 'ok' });
    }
  } catch (erro) {
    const sessaoVencida = erro?.response?.status === 401 || erro?.response?.status === 403;
    if ((await contaAtual()).id !== id) return;
    if (!sessaoVencida) {
      console.warn('Não foi possível sincronizar:', erro?.message);
      novaTentativa = setTimeout(sincronizar, NOVA_TENTATIVA);
    }
    avisar({ id, situacao: sessaoVencida ? 'entrar' : 'semConexao' });
  }
}

export function sincronizar() {
  if (emAndamento) {
    pedirDeNovo = true;
    return emAndamento;
  }
  clearTimeout(novaTentativa);
  emAndamento = enviarEBuscar()
    .catch((erro) => console.warn('Não foi possível sincronizar:', erro?.message))
    .finally(() => {
      emAndamento = null;
      if (pedirDeNovo) {
        pedirDeNovo = false;
        sincronizar();
      }
    });
  return emAndamento;
}
