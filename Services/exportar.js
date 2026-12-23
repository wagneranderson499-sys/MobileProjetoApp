// Gera os arquivos do mês e abre o compartilhamento do celular
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { nomeMes } from '../context/PeriodoContext';
import { criarDocumento } from './documento';
import {
  agruparCategorias, ehReceita, lerData, resumoDoMes, saldoAteOMes, situacaoDosLimites, somar,
} from './financas';
import { criarPlanilha } from './planilha';
import { montarRelatorio } from './relatorio';

const OFFICE = 'application/vnd.openxmlformats-officedocument';
const FORMATOS = {
  pdf: { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' },
  xlsx: { mimeType: `${OFFICE}.spreadsheetml.sheet`, UTI: 'org.openxmlformats.spreadsheetml.sheet' },
  docx: { mimeType: `${OFFICE}.wordprocessingml.document`, UTI: 'org.openxmlformats.wordprocessingml.document' },
  png: { mimeType: 'image/png', UTI: 'public.png' },
};

export function dadosDoMes({ transacoes, periodo, saldoInicial, limites, categorias }) {
  const { itens, receitas, despesas } = resumoDoMes(transacoes, periodo);
  const nomes = [...new Set(itens.filter((item) => !ehReceita(item)).map((item) => item.categoria || 'Outros'))];
  return {
    mes: nomeMes(periodo).toLowerCase(),
    receitas,
    despesas,
    saldo: saldoAteOMes(transacoes, periodo, saldoInicial),
    categorias: nomes
      .map((nome) => ({ nome, valor: somar(itens.filter((item) => (item.categoria || 'Outros') === nome), 'despesa') }))
      .filter(({ valor }) => valor > 0)
      .sort((a, b) => b.valor - a.valor),
    grupos: agruparCategorias(itens, categorias)
      .map((grupo) => ({ nome: grupo.nome, valor: grupo.total, cor: grupo.cores.claro })),
    limites: situacaoDosLimites(itens, limites),
    // A lista do app vai do mais recente para o mais antigo
    itens: [...itens].reverse().map((item) => ({
      data: lerData(item.data) || new Date(`${item.data.slice(0, 10)}T12:00:00`),
      receita: ehReceita(item),
      descricao: item.descricao,
      categoria: item.categoria || (ehReceita(item) ? 'Outras receitas' : 'Outros'),
      valor: Number(item.valor) || 0,
    })),
  };
}

async function compartilhar(uri, extensao, periodo) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível neste aparelho.');
  await Sharing.shareAsync(uri, { ...FORMATOS[extensao], dialogTitle: `FinanceControl, ${nomeMes(periodo)}` });
}
async function salvarECompartilhar(conteudo, extensao, periodo, opcoes) {
  const arquivo = new File(Paths.cache, `financecontrol-${periodo}.${extensao}`);
  arquivo.create({ overwrite: true });
  await arquivo.write(conteudo, opcoes);
  await compartilhar(arquivo.uri, extensao, periodo);
}

export async function compartilharPdf(conta) {
  const { uri } = await Print.printToFileAsync({ html: montarRelatorio(conta) });
  await compartilhar(uri, 'pdf', conta.periodo);
}
export const compartilharExcel = async (conta) =>
  salvarECompartilhar(criarPlanilha(dadosDoMes(conta)), 'xlsx', conta.periodo);
export const compartilharWord = async (conta) =>
  salvarECompartilhar(criarDocumento(dadosDoMes(conta)), 'docx', conta.periodo);
export const compartilharImagem = async (base64, periodo) =>
  salvarECompartilhar(base64, 'png', periodo, { encoding: 'base64' });
