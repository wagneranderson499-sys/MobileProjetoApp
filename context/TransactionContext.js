import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import {
  aoMudarDados, avisar, contaAtual, excluirTransacao, guardarTransacao,
  lerSaldoInicial, lerTransacoes, sincronizar,
} from '../Services/sincronizacao';

const TransactionContext = createContext();

export function TransactionProvider({ children }) {
  const [transacoes, setTransacoes] = useState([]);
  const [saldoInicial, setSaldoInicial] = useState(0);
  const [situacao, setSituacao] = useState('ok');
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const userIdRef = useRef(null);
  const generationRef = useRef(0);

  useEffect(() => {
    carregarTransacoes();
    const pararDeOuvir = aoMudarDados(async (evento) => {
      const id = evento.id;
      if (!id || id !== userIdRef.current) return;
      if (evento.situacao) setSituacao(evento.situacao);
      if (!evento.dados) return;
      const [lista, saldo] = await Promise.all([lerTransacoes(id), lerSaldoInicial(id)]);
      if (userIdRef.current !== id) return;
      setTransacoes(lista);
      setSaldoInicial(saldo);
    });
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') sincronizar();
    });
    return () => {
      generationRef.current += 1;
      pararDeOuvir();
      assinatura.remove();
    };
  }, []);

  async function carregarTransacoes() {
    const generation = ++generationRef.current;
    const { id } = await contaAtual();
    if (generation !== generationRef.current) return;
    if (id !== userIdRef.current || !id) {
      // Nunca exibir dados de uma conta enquanto outra é carregada.
      setLoading(true);
      setTransacoes([]);
      setSaldoInicial(0);
      setSituacao('ok');
      userIdRef.current = null;
      setUserId(null);
    }
    try {
      if (!id) return;
      const [lista, saldo] = await Promise.all([lerTransacoes(id), lerSaldoInicial(id)]);
      if (generation !== generationRef.current) return;
      userIdRef.current = id;
      setUserId(id);
      setTransacoes(lista);
      setSaldoInicial(saldo);
      avisar({ id, conta: true });
      sincronizar();
    } catch (error) {
      console.error('Erro ao carregar transações:', error);
    } finally {
      if (generation === generationRef.current) setLoading(false);
    }
  }

  async function verificarContaAtiva() {
    const { id } = await contaAtual();
    if (!id || id !== userIdRef.current) {
      await carregarTransacoes();
      throw new Error('Sessão alterada. Aguarde o carregamento da conta e tente novamente.');
    }
    return id;
  }

  async function adicionarTransacao(novaTransacao) {
    const id = await verificarContaAtiva();
    // Persistir primeiro, só então mostrar sucesso. O envio para a conta vem depois.
    const lista = await guardarTransacao(id, {
      ...novaTransacao,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      valor: Number(novaTransacao.valor),
    });
    if (userIdRef.current === id) setTransacoes(lista);
    sincronizar();
    return { sucesso: true };
  }

  async function removerTransacao(transacaoId) {
    const id = await verificarContaAtiva();
    const lista = await excluirTransacao(id, transacaoId);
    if (userIdRef.current === id) setTransacoes(lista);
    sincronizar();
    return { sucesso: true };
  }

  function obterGastosPorCategoria() {
    const cores = ['#F87171', '#FBBF24', '#34D399', '#60A5FA', '#A78BFA', '#F472B6'];
    const despesas = transacoes.filter((t) => String(t.tipo || '').toLowerCase() === 'despesa');
    const agrupado = despesas.reduce((acc, item) => {
      const cat = item.categoria || 'Outros';
      acc[cat] = (acc[cat] || 0) + Number(item.valor || 0);
      return acc;
    }, {});
    return Object.keys(agrupado).map((categoria, index) => ({
      name: categoria,
      population: agrupado[categoria],
      color: cores[index % cores.length],
      legendFontColor: '#94A3B8',
      legendFontSize: 13,
    }));
  }

  return (
    <TransactionContext.Provider value={{
      transacoes, saldoInicial, situacao, loading, userId, carregarTransacoes,
      adicionarTransacao, removerTransacao, obterGastosPorCategoria,
    }}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const context = useContext(TransactionContext);
  if (!context) throw new Error('useTransactions deve ser usado dentro de TransactionProvider');
  return context;
}
