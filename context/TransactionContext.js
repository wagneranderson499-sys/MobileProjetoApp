import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import {
  aoMudarDados, avisar, contaAtual, excluirTransacoes, guardarLimites, guardarSaldoInicial,
  guardarTransacoes, lerLimites, lerSaldoInicial, lerTransacoes, sincronizar,
} from '../Services/sincronizacao';

const TransactionContext = createContext();

export function TransactionProvider({ children }) {
  const [transacoes, setTransacoes] = useState([]);
  const [saldoInicial, setSaldoInicial] = useState(0);
  const [limites, setLimites] = useState({});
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
      const [lista, saldo, daConta] = await Promise.all([
        lerTransacoes(id), lerSaldoInicial(id), lerLimites(id),
      ]);
      if (userIdRef.current !== id) return;
      setTransacoes(lista);
      setSaldoInicial(saldo);
      setLimites(daConta);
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
      setLimites({});
      setSituacao('ok');
      userIdRef.current = null;
      setUserId(null);
    }
    try {
      if (!id) return;
      const [lista, saldo, daConta] = await Promise.all([
        lerTransacoes(id), lerSaldoInicial(id), lerLimites(id),
      ]);
      if (generation !== generationRef.current) return;
      userIdRef.current = id;
      setUserId(id);
      setTransacoes(lista);
      setSaldoInicial(saldo);
      setLimites(daConta);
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

  // Persistir primeiro, só então mostrar sucesso. O envio para a conta vem depois.
  async function salvarTransacoes(itens) {
    const id = await verificarContaAtiva();
    const momento = Date.now();
    const lista = await guardarTransacoes(id, itens.map(({ recusado, ...item }, i) => ({
      ...item,
      id: item.id || `${momento + i}-${Math.random().toString(36).slice(2, 9)}`,
    })));
    if (userIdRef.current === id) setTransacoes(lista);
    sincronizar();
  }

  async function removerTransacoes(ids) {
    const id = await verificarContaAtiva();
    const lista = await excluirTransacoes(id, ids);
    if (userIdRef.current === id) setTransacoes(lista);
    sincronizar();
  }

  async function salvarSaldoInicial(valor) {
    const id = await verificarContaAtiva();
    await guardarSaldoInicial(id, valor);
    if (userIdRef.current === id) setSaldoInicial(valor);
    sincronizar();
  }

  async function salvarLimites(novos) {
    const id = await verificarContaAtiva();
    await guardarLimites(id, novos);
    if (userIdRef.current === id) setLimites(novos);
    sincronizar();
  }

  return (
    <TransactionContext.Provider value={{
      transacoes, saldoInicial, limites, situacao, loading, userId, carregarTransacoes,
      salvarTransacoes, removerTransacoes, salvarSaldoInicial, salvarLimites,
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
