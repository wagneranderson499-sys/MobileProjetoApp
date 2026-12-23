import { useTema, estilosTema } from '../context/ThemeContext';
import React, { useState, useCallback, useEffect, useRef } from 'react';

import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';

import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTransactions } from '../context/TransactionContext';
import { usePeriodo } from '../context/PeriodoContext';
import SeletorMes from '../components/SeletorMes';
import JanelaLancamento from '../components/JanelaLancamento';
import JanelaSaldo from '../components/JanelaSaldo';
import JanelaLimites from '../components/JanelaLimites';
import CartaoLimites from '../components/CartaoLimites';
import ItemLancamento, { pedirExclusao } from '../components/ItemLancamento';
import Guia from '../components/Guia';
import { formatarMoeda, resumoDoMes, saldoAteOMes } from '../Services/financas';
import { marcarGuiaVisto, precisaDoGuia } from '../Services/sincronizacao';

export default function DashboardScreen() {
  const { escuro } = useTema();
  const styles = React.useMemo(() => estilosTema(baseStyles, escuro), [escuro]);
  const insets = useSafeAreaInsets();
  const { periodo } = usePeriodo();
  const [usuario, setUsuario] = useState(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);

  const {
    transacoes,
    saldoInicial,
    situacao,
    loading: carregandoTransacoes,
    userId,
    carregarTransacoes,
    limites,
    removerTransacoes,
  } = useTransactions();

  const { itens: transacoesMes, receitas: totalReceitas, despesas: totalDespesas, resultado: saldoAtual } =
    resumoDoMes(transacoes, periodo);
  const saldoAcumulado = saldoAteOMes(transacoes, periodo, saldoInicial);

  // null fecha a janela. Veja JanelaLancamento para o formato.
  const [lancamento, setLancamento] = useState(null);
  const [saldoAberto, setSaldoAberto] = useState(false);
  const [limitesAbertos, setLimitesAbertos] = useState(false);

  // Guia: 1 saldo inicial, 2 primeiro lançamento, 3 gráficos
  const [passoGuia, setPassoGuia] = useState(0);
  const rolagem = useRef(null);
  const posicaoBotoes = useRef(0);
  const { guia } = useLocalSearchParams();

  useEffect(() => {
    if (!userId || passoGuia) return;
    if (guia) setPassoGuia(1);
    else precisaDoGuia(userId).then((precisa) => { if (precisa) setPassoGuia((passo) => passo || 1); });
    // "situacao" muda quando os dados da conta terminam de chegar
  }, [userId, guia, situacao]);
  useEffect(() => {
    if (passoGuia === 2) rolagem.current?.scrollTo({ y: Math.max(posicaoBotoes.current - 60, 0), animated: true });
  }, [passoGuia]);

  const terminarGuia = async () => {
    await marcarGuiaVisto(userId);
    setPassoGuia(0);
    if (guia) router.setParams({ guia: undefined });
  };
  const lancamentoSalvo = () => setPassoGuia((passo) => (passo === 2 ? 3 : passo));

  useFocusEffect(useCallback(() => {
    let ativo = true;
    setVerificandoSessao(true);
    setUsuario(null);
    (async () => {
      try {
        const salvo = await AsyncStorage.getItem('@usuario_logado');
        const conta = salvo ? JSON.parse(salvo) : null;
        if (!conta || typeof conta !== 'object' || !(conta.id || conta.email)) {
          if (ativo) router.replace('/LoginScreen');
          return;
        }
        await carregarTransacoes();
        if (ativo) setUsuario(conta);
      } catch (error) {
        console.error('Erro ao verificar sessão:', error);
        if (ativo) router.replace('/LoginScreen');
      } finally {
        if (ativo) setVerificandoSessao(false);
      }
    })();
    return () => { ativo = false; };
  }, []));

  const nomeUsuario = usuario?.nome || 'Usuário';

  // A lista já vem do mais recente para o mais antigo
  const transacoesRecentes = transacoesMes.slice(0, 5);

  const avisoSituacao = {
    buscando: 'Buscando os lançamentos da sua conta...',
    semConexao: 'Sem conexão. O que você mudar fica guardado no celular e é enviado depois.',
    entrar: 'Sua sessão terminou. Toque aqui para entrar de novo e atualizar seus lançamentos.',
  }[situacao];

  const entrarDeNovo = async () => {
    await AsyncStorage.removeItem('@usuario_logado');
    router.replace('/LoginScreen');
  };

  if (verificandoSessao || carregandoTransacoes || !usuario || !userId) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#162D50" />
        <Text>Carregando sua conta...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={escuro ? 'light-content' : 'dark-content'}
        backgroundColor="#FFFFFF"
      />

      <View style={styles.container}>

        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>
              Olá,
            </Text>

            <Text style={styles.userName}>
              {nomeUsuario}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() =>
              router.push(
                '/ConfiguracaoScreen'
              )
            }
          >
            <Ionicons
              name="settings-outline"
              size={22}
              color={escuro ? '#DCE7F5' : '#162D50'}
            />
          </TouchableOpacity>
        </View>

        {/* CONTEÚDO */}
        <ScrollView
          ref={rolagem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.scrollContent
          }
        >
          <SeletorMes />

          {avisoSituacao && (
            <TouchableOpacity
              style={styles.avisoSituacao}
              disabled={situacao !== 'entrar'}
              onPress={entrarDeNovo}
            >
              <Text style={styles.avisoSituacaoTexto}>{avisoSituacao}</Text>
            </TouchableOpacity>
          )}

          {/* VISÃO GERAL */}
          <Text style={styles.sectionTitle}>
            Visão geral
          </Text>

          <View style={styles.saldoLinha}>
            <View style={{ flex: 1 }}>
              <Text style={styles.saldoRotulo}>Saldo no fim do mês</Text>
              <Text style={styles.saldoValor}>{formatarMoeda(saldoAcumulado)}</Text>
              {saldoInicial !== 0 && (
                <Text style={styles.saldoRotulo}>Inclui {formatarMoeda(saldoInicial)} de saldo inicial</Text>
              )}
            </View>
            <TouchableOpacity style={styles.saldoBotao} onPress={() => setSaldoAberto(true)}>
              <Text style={styles.saldoBotaoTexto}>Ajustar</Text>
            </TouchableOpacity>
          </View>

          {/* CARD DO SALDO */}
          <View style={styles.balanceCard}>
            <View style={styles.balanceHeader}>
              <View>
                <Text
                  style={styles.balanceLabel}
                >
                  RESULTADO DO MÊS
                </Text>

                <Text
                  style={styles.balanceTitle}
                >
                  Receitas menos despesas
                </Text>
              </View>

              <View style={styles.balanceIcon}>
                <Ionicons
                  name="wallet-outline"
                  size={21}
                  color="#FFFFFF"
                />
              </View>
            </View>

            <Text
              style={styles.mainCardBalance}
            >
              {formatarMoeda(saldoAtual)}
            </Text>

            <View style={styles.divider} />

            <View
              style={styles.balanceSummary}
            >
              <View
                style={styles.summaryItem}
              >
                <Text
                  style={styles.summaryLabel}
                >
                  RECEITAS
                </Text>

                <Text
                  style={
                    styles.summaryValueGreen
                  }
                >
                  {formatarMoeda(
                    totalReceitas
                  )}
                </Text>
              </View>

              <View
                style={styles.summaryItem}
              >
                <Text
                  style={styles.summaryLabel}
                >
                  DESPESAS
                </Text>

                <Text
                  style={
                    styles.summaryValueRed
                  }
                >
                  {formatarMoeda(
                    totalDespesas
                  )}
                </Text>
              </View>
            </View>
          </View>

          {/* ADICIONAR LANÇAMENTO */}
          <Text style={styles.sectionTitle}>
            Adicionar lançamento
          </Text>

          <View
            style={[styles.actionsRow, passoGuia === 2 && styles.destaque]}
            onLayout={(evento) => { posicaoBotoes.current = evento.nativeEvent.layout.y; }}
          >
            {/* RECEITA */}
            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.85}
              onPress={() =>
                setLancamento({ tipo: 'receita' })
              }
            >
              <View
                style={
                  styles.actionIconGreen
                }
              >
                <Ionicons
                  name="arrow-up-outline"
                  size={21}
                  color="#FFFFFF"
                />
              </View>

              <View
                style={
                  styles.actionTextContainer
                }
              >
                <Text
                  style={styles.actionText}
                >
                  Nova Receita
                </Text>

                <Text
                  style={styles.actionSubtext}
                >
                  Adicionar entrada
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color="#CBD5E1"
              />
            </TouchableOpacity>

            {/* DESPESA */}
            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.85}
              onPress={() =>
                setLancamento({ tipo: 'despesa' })
              }
            >
              <View
                style={
                  styles.actionIconRed
                }
              >
                <Ionicons
                  name="arrow-down-outline"
                  size={21}
                  color="#FFFFFF"
                />
              </View>

              <View
                style={
                  styles.actionTextContainer
                }
              >
                <Text
                  style={styles.actionText}
                >
                  Nova Despesa
                </Text>

                <Text
                  style={styles.actionSubtext}
                >
                  Adicionar saída
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color="#CBD5E1"
              />
            </TouchableOpacity>
          </View>

          {/* ÚLTIMAS TRANSAÇÕES */}
          <View
            style={styles.transactionsCard}
          >
            <View
              style={styles.transactionsHeader}
            >
              <Text
                style={
                  styles.transactionCardTitle
                }
              >
                Últimas transações
              </Text>

              <TouchableOpacity
                onPress={() =>
                  router.push(
                    '/LancamentosScreen'
                  )
                }
              >
                <Text
                  style={styles.seeMore}
                >
                  Ver todos
                </Text>
              </TouchableOpacity>
            </View>

            {transacoesRecentes.length ===
            0 ? (
              <View
                style={styles.emptyContainer}
              >
                <View
                  style={styles.emptyIcon}
                >
                  <Ionicons
                    name="receipt-outline"
                    size={26}
                    color="#CBD5E1"
                  />
                </View>

                <Text
                  style={styles.emptyTitle}
                >
                  Nenhuma transação
                </Text>

                <Text
                  style={styles.emptyText}
                >
                  Suas receitas e despesas
                  aparecerão aqui.
                </Text>
              </View>
            ) : (
              transacoesRecentes.map((item, index) => (
                <ItemLancamento
                  key={item.id}
                  item={item}
                  comBorda={index < transacoesRecentes.length - 1}
                  aoEditar={() => setLancamento({ item })}
                  aoExcluir={() => pedirExclusao(item, transacoes, removerTransacoes)}
                />
              ))
            )}
          </View>

          <CartaoLimites itens={transacoesMes} limites={limites} aoDefinir={() => setLimitesAbertos(true)} />
        </ScrollView>

        {/* =====================================================
            BARRA INFERIOR
            IDÊNTICA À TELA DE GRÁFICOS
        ===================================================== */}
        <View style={[styles.tabBar, { height: 72 + insets.bottom, paddingBottom: 5 + insets.bottom }]}>

          {/* INÍCIO - ATIVO */}
          <TouchableOpacity
            style={styles.tabItem}
            activeOpacity={0.7}
            onPress={() =>
              router.replace(
                '/DashboardScreen'
              )
            }
          >
            <View
              style={
                styles.activeIconContainer
              }
            >
              <Ionicons
                name="home"
                size={21}
                color={escuro ? "#DCE7F5" : "#162D50"}
              />
            </View>

            <Text
              style={styles.tabLabelActive}
            >
              Início
            </Text>

            <View
              style={styles.activeIndicator}
            />
          </TouchableOpacity>

          {/* GRÁFICOS */}
          <TouchableOpacity
            style={[styles.tabItem, passoGuia === 3 && styles.abaDestaque]}
            activeOpacity={0.7}
            onPress={() =>
              router.replace(
                '/GraficoScreen'
              )
            }
          >
            <Ionicons
              name="stats-chart"
              size={22}
              color="#94A3B8"
            />

            <Text
              style={
                styles.tabLabelInactive
              }
            >
              Gráficos
            </Text>
          </TouchableOpacity>

          {/* CONFIGURAÇÃO */}
          <TouchableOpacity
            style={styles.tabItem}
            activeOpacity={0.7}
            onPress={() =>
              router.replace(
                '/ConfiguracaoScreen'
              )
            }
          >
            <Ionicons
              name="settings-outline"
              size={22}
              color="#94A3B8"
            />

            <Text
              style={
                styles.tabLabelInactive
              }
            >
              Configuração
            </Text>
          </TouchableOpacity>
        </View>

        {passoGuia > 1 && !lancamento && (
          <Guia
            passo={passoGuia}
            distancia={84 + insets.bottom}
            aoPular={terminarGuia}
            aoAvancar={async () => {
              if (passoGuia === 2) return setPassoGuia(3);
              await terminarGuia();
              router.replace('/GraficoScreen');
            }}
          />
        )}

        <JanelaLancamento inicio={lancamento} aoFechar={() => setLancamento(null)} aoSalvar={lancamentoSalvo} />
        <JanelaSaldo
          visivel={saldoAberto || passoGuia === 1}
          guia={passoGuia === 1}
          aoFechar={() => (passoGuia === 1 ? terminarGuia() : setSaldoAberto(false))}
          aoSalvar={() => (passoGuia === 1 ? setPassoGuia(2) : setSaldoAberto(false))}
          aoVirarReceita={(valor) => {
            setSaldoAberto(false);
            // No iPhone uma janela só abre depois que a outra termina de fechar
            setTimeout(() => setLancamento({ tipo: 'receita', valor, descontarDoSaldo: valor }), 400);
          }}
        />
        <JanelaLimites visivel={limitesAbertos} aoFechar={() => setLimitesAbertos(false)} />
      </View>
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  avisoSituacao: {
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  avisoSituacaoTexto: {
    color: '#162D50',
    fontSize: 13,
    lineHeight: 18,
  },

  /* ============================================================
     TELA
  ============================================================ */

  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  /* ============================================================
     HEADER
  ============================================================ */

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    backgroundColor: '#FFFFFF',
  },

  welcomeText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },

  userName: {
    fontSize: 23,
    fontWeight: '800',
    color: '#162D50',
    marginTop: 2,
  },

  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#E8EEF5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ============================================================
     SCROLL
  ============================================================ */

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 105,
  },

  /* ============================================================
     TÍTULOS
  ============================================================ */

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#162D50',
    marginBottom: 12,
  },

  /* ============================================================
     CARD DO SALDO
  ============================================================ */

  balanceCard: {
    backgroundColor: '#162D50',
    borderRadius: 22,
    padding: 20,
    marginBottom: 25,
    shadowColor: '#162D50',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },

  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  balanceLabel: {
    fontSize: 10,
    color: '#C9D4E2',
    fontWeight: '700',
    letterSpacing: 0.7,
  },

  balanceTitle: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: 4,
  },

  balanceIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  mainCardBalance: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 20,
  },

  divider: {
    height: 1,
    backgroundColor: '#334A6B',
    marginVertical: 17,
  },

  balanceSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  summaryItem: {
    flex: 1,
  },

  summaryLabel: {
    fontSize: 9,
    color: '#C9D4E2',
    fontWeight: '700',
    letterSpacing: 0.6,
  },

  summaryValueGreen: {
    fontSize: 14,
    fontWeight: '800',
    color: '#10B981',
    marginTop: 4,
  },

  summaryValueRed: {
    fontSize: 14,
    fontWeight: '800',
    color: '#EF4444',
    marginTop: 4,
  },

  /* ============================================================
     AÇÕES
  ============================================================ */

  actionsRow: {
    gap: 10,
    marginBottom: 25,
  },

  actionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    minHeight: 70,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#162D50',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },

  actionIconGreen: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionIconRed: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionTextContainer: {
    flex: 1,
    marginLeft: 12,
  },

  actionText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#162D50',
  },

  actionSubtext: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 3,
  },

  /* ============================================================
     TRANSAÇÕES
  ============================================================ */

  transactionsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
  },

  transactionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  transactionCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#162D50',
  },

  seeMore: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },

  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#162D50',
  },

  emptyText: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 5,
  },

  /* ============================================================
     BARRA INFERIOR
     EXATAMENTE NO PADRÃO DO GRÁFICOS
  ============================================================ */

  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 72,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 5,
    paddingTop: 5,
    shadowColor: '#162D50',
    shadowOffset: {
      width: 0,
      height: -3,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },

  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: '100%',
  },

  activeIconContainer: {
    width: 38,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#E8EEF5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabLabelInactive: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
    marginTop: 4,
  },

  tabLabelActive: {
    fontSize: 10,
    color: '#162D50',
    fontWeight: '800',
    marginTop: 4,
  },

  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    width: 25,
    height: 3,
    backgroundColor: '#10B981',
    borderRadius: 3,
  },

  saldoLinha: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  saldoRotulo: { fontSize: 13, color: '#64748B' },
  saldoValor: { fontSize: 22, fontWeight: '800', color: '#162D50', marginVertical: 2 },
  saldoBotao: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#E8EEF5' },
  saldoBotaoTexto: { fontSize: 13, fontWeight: '700', color: '#162D50' },
  abaDestaque: { borderWidth: 3, borderColor: '#10B981', borderRadius: 16 },
  destaque: { borderWidth: 3, borderColor: '#10B981', borderRadius: 22, padding: 8, marginHorizontal: -8 },
});
