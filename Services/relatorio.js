// Monta o relatório do mês em HTML. A tela de Gráficos transforma em PDF.
import { nomeMes } from '../context/PeriodoContext';
import {
  agruparCategorias, ehReceita, formatarMoeda, mesCurto, resumoDoMes, resumoDosMeses,
  saldoAteOMes, situacaoDosLimites,
} from './financas';

const RECEITA = '#0f9f7f';
const DESPESA = '#e4572e';

const escapar = (valor) => String(valor ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function graficoDosMeses(meses) {
  const maior = Math.max(...meses.flatMap((mes) => [mes.receitas, mes.despesas]), 1);
  const largura = 600 / meses.length;
  const barra = (valor, x, cor) => {
    const altura = (valor / maior) * 130;
    return altura > 0 ? `<rect x="${x}" y="${150 - altura}" width="22" height="${altura}" rx="3" fill="${cor}"/>` : '';
  };
  const colunas = meses.map((mes, i) => {
    const centro = i * largura + largura / 2;
    return `${barra(mes.receitas, centro - 24, RECEITA)}${barra(mes.despesas, centro + 2, DESPESA)}
      <text x="${centro}" y="168" text-anchor="middle" font-size="11" fill="#5b6474">${mesCurto(mes.chave).completo}</text>`;
  }).join('');
  return `<svg viewBox="0 0 600 175" width="100%"><line x1="0" x2="600" y1="150" y2="150" stroke="#dfe3ea"/>${colunas}</svg>
    <p class="nota"><i style="background:${RECEITA}"></i>Receitas &nbsp; <i style="background:${DESPESA}"></i>Despesas &nbsp; Barra mais alta: ${formatarMoeda(maior)}</p>`;
}

const barraHorizontal = (parte, cor) =>
  `<div class="barra"><div style="width:${Math.min(parte, 1) * 100}%;background:${cor}"></div></div>`;

export function montarRelatorio({ transacoes, periodo, saldoInicial, limites, categorias }) {
  const mes = resumoDoMes(transacoes, periodo);
  const saldo = saldoAteOMes(transacoes, periodo, saldoInicial);
  const grupos = agruparCategorias(mes.itens, categorias);
  const quadros = [
    ['Receitas', mes.receitas], ['Despesas', mes.despesas], ['Resultado', mes.resultado], ['Saldo no fim do mês', saldo],
  ].map(([nome, valor]) => `<td><span>${nome}</span><b>${formatarMoeda(valor)}</b></td>`).join('');

  const gastos = grupos.map((grupo) => `<div class="item"><p>${escapar(grupo.nome)}
    <b>${formatarMoeda(grupo.total)} (${grupo.porcentagem}%)</b></p>${barraHorizontal(grupo.total / grupos[0].total, grupo.cores.claro)}</div>`).join('');

  const listaLimites = situacaoDosLimites(mes.itens, limites).map((limite) => `<div class="item"><p>${escapar(limite.nome)}
    <b>${formatarMoeda(limite.gasto)} de ${formatarMoeda(limite.limite)}</b></p>
    ${barraHorizontal(limite.uso, limite.passou ? '#dc2626' : limite.perto ? '#d97706' : RECEITA)}
    <small>${limite.passou ? `Passou ${formatarMoeda(-limite.resta)}` : `Restam ${formatarMoeda(Math.max(limite.resta, 0))}`}</small></div>`).join('');

  const linhas = [...mes.itens].reverse().map((item) => `<tr><td>${escapar(item.data)}</td><td>${escapar(item.descricao)}</td>
    <td>${escapar(item.categoria || (ehReceita(item) ? 'Receita' : 'Outros'))}</td>
    <td class="numero" style="color:${ehReceita(item) ? RECEITA : DESPESA}">${ehReceita(item) ? '+' : '-'} ${formatarMoeda(item.valor)}</td></tr>`).join('');

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
    @page{margin:16mm}*{box-sizing:border-box}body{font-family:Helvetica,Arial,sans-serif;color:#111827;font-size:12px;margin:0}
    header{background:#102A4C;color:#fff;padding:20px 22px;border-radius:10px;-webkit-print-color-adjust:exact}
    h1{font-size:21px;margin:0 0 4px}header p{margin:0;color:#cbd5e1}h2{font-size:15px;margin:24px 0 10px}
    .quadros{width:100%;border-spacing:8px;margin:14px -8px 0;width:calc(100% + 16px)}.quadros td{background:#f5f7fa;border-radius:8px;padding:12px;width:25%}
    .quadros span{display:block;color:#5b6474;font-size:11px;margin-bottom:5px}.quadros b{font-size:15px}
    .nota{color:#5b6474;font-size:11px}.nota i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px}
    .item{margin-bottom:10px;page-break-inside:avoid}.item p{margin:0 0 4px}.item b{float:right}.item small{color:#5b6474}
    .barra{height:7px;border-radius:4px;background:#e8ecf2;overflow:hidden}.barra div{height:7px}
    .lista{width:100%;border-collapse:collapse}.lista th{text-align:left;color:#5b6474;font-size:11px;padding:7px 5px;border-bottom:2px solid #dfe3ea}
    .lista td{padding:8px 5px;border-bottom:1px solid #dfe3ea}.lista tr{page-break-inside:avoid}.numero{text-align:right!important;white-space:nowrap}
    *{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>
    <header><h1>FinanceControl</h1><p>Relatório de ${escapar(nomeMes(periodo))}. Gerado em ${new Date().toLocaleDateString('pt-BR')}.</p></header>
    <table class="quadros"><tr>${quadros}</tr></table>
    <h2>Receitas e despesas nos últimos seis meses</h2>${graficoDosMeses(resumoDosMeses(transacoes, periodo, 6))}
    <h2>Para onde foi o dinheiro</h2>${gastos || '<p class="nota">Nenhuma despesa neste mês.</p>'}
    ${listaLimites ? `<h2>Limites do mês</h2>${listaLimites}` : ''}
    <h2>Lançamentos</h2>${linhas ? `<table class="lista"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="numero">Valor</th></tr></thead><tbody>${linhas}</tbody></table>` : '<p class="nota">Nenhum lançamento neste mês.</p>'}
    </body></html>`;
}
