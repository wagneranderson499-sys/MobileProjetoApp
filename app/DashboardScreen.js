import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import Avatar from '../components/Avatar';
import BarraInferior, { ALTURA_BARRA } from '../components/BarraInferior';
import Cartao from '../components/Cartao';
import CartaoLimites from '../components/CartaoLimites';
import GraficoCategorias from '../components/GraficoCategorias';
import GraficoMeses from '../components/GraficoMeses';
import Guia from '../components/Guia';
import ItemLancamento, { pedirExclusao } from '../components/ItemLancamento';
import JanelaExportar from '../components/JanelaExportar';
import JanelaLancamento from '../components/JanelaLancamento';
import JanelaLimites from '../components/JanelaLimites';
import JanelaSaldo from '../components/JanelaSaldo';
import SeletorMes from '../components/SeletorMes';
import { useCategorias } from '../context/CategoryContext';
import { moverMes, nomeMes, usePeriodo } from '../context/PeriodoContext';
import { estilosTema, useTema } from '../context/ThemeContext';
import { useTransactions } from '../context/TransactionContext';
import {
  agruparCategorias, compararComAnterior, formatarMoeda, resumoDoMes, resumoDosMeses, saldoAteOMes,
} from '../Services/financas';
import { ID_DEMONSTRACAO, marcarGuiaVisto, precisaDoGuia } from '../Services/sincronizacao';

const AVISOS = {
  buscando: 'Buscando os lançamentos da sua conta...',
  semConexao: 'Sem conexão. O que você mudar fica guardado no celular e é enviado depois.',
  entrar: 'Sua sessão terminou. Toque aqui para entrar de novo e atualizar seus lançamentos.',
};
const nomeCurtoDoMes = (chave) => nomeMes(chave).split(' ')[0].toLowerCase();

export default function DashboardScreen() {
  const { escuro } = useTema();
  const estilos = useMemo(() => estilosTema(base, escuro), [escuro]);
  const insets = useSafeAreaInsets();
  const { periodo } = usePeriodo();
  const { categorias } = useCategorias();
  const {
    transacoes, saldoInicial, limites, situacao, loading, userId, carregarTransacoes, removerTransacoes,
  } = useTransactions();
  const [usuario, setUsuario] = useState(null);
  const [foto, setFoto] = useState(null);

  // null fecha a janela. Veja JanelaLancamento para o formato.
  const [lancamento, setLancamento] = useState(null);
  const [janela, setJanela] = useState(''); // 'saldo', 'limites' ou 'exportar'

  // Guia: 1 saldo inicial, 2 primeiro lançamento, 3 gráficos
  const [passoGuia, setPassoGuia] = useState(0);
  const rolagem = useRef(null);
  const posicaoBotoes = useRef(0);
  const { guia } = useLocalSearchParams();

  const mes = useMemo(() => resumoDoMes(transacoes, periodo), [transacoes, periodo]);
  const meses = useMemo(() => resumoDosMeses(transacoes, periodo, 6), [transacoes, periodo]);
  const grupos = useMemo(() => agruparCategorias(mes.itens, categorias), [mes, categorias]);
  const saldo = saldoAteOMes(transacoes, periodo, saldoInicial);
  const anterior = meses[meses.length - 2];
  const nomeAnterior = nomeCurtoDoMes(moverMes(periodo, -1));
  const demonstracao = userId === ID_DEMONSTRACAO;

  useFocusEffect(useCallback(() => {
    let ativo = true;
    (async () => {
      try {
        const salvo = await AsyncStorage.getItem('@usuario_logado');
        const conta = salvo ? JSON.parse(salvo) : null;
        if (!conta || typeof conta !== 'object' || !(conta.id || conta.email)) {
          if (ativo) router.replace('/LoginScreen');
          return;
        }
        await carregarTransacoes();
        const fotoSalva = await AsyncStorage.getItem(`@foto_perfil_user_${conta.id}`);
        if (ativo) { setUsuario(conta); setFoto(fotoSalva); }
      } catch (error) {
        console.error('Erro ao verificar sessão:', error);
        if (ativo) router.replace('/LoginScreen');
      }
    })();
    return () => { ativo = false; };
  }, []));

  useEffect(() => {
    if (!userId || passoGuia) return;
    if (guia) setPassoGuia(1);
    else precisaDoGuia(userId).then((precisa) => { if (precisa) setPassoGuia((passo) => passo || 1); });
    // "situacao" muda quando os dados da conta terminam de chegar
  }, [userId, guia, situacao]);
  useEffect(() => {
    if (passoGuia === 2) rolagem.current?.scrollTo({ y: Math.max(posicaoBotoes.current - 80, 0), animated: true });
  }, [passoGuia]);

  const terminarGuia = async () => {
    await marcarGuiaVisto(userId);
    setPassoGuia(0);
    if (guia) router.setParams({ guia: undefined });
  };
  const sairPara = async (rota) => {
    await AsyncStorage.removeItem('@usuario_logado');
    router.replace(rota);
  };

  if (loading || !usuario || !userId) {
    return (
      <SafeAreaView style={[estilos.tela, { justifyContent: 'center', alignItems: 'center', gap: 12 }]}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={estilos.suave}>Carregando sua conta...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={escuro ? 'light-content' : 'dark-content'} backgroundColor={escuro ? '#101827' : '#F8FAFC'} />

      <View style={estilos.cabecalho}>
        <TouchableOpacity onPress={() => router.replace('/ConfiguracaoScreen')} accessibilityLabel="Abrir configurações">
          <Avatar nome={usuario.nome} foto={foto} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={estilos.suave}>Olá,</Text>
          <Text style={estilos.nome} numberOfLines={1}>{usuario.nome || 'Usuário'}</Text>
        </View>
        <TouchableOpacity style={estilos.botaoTopo} onPress={() => setJanela('exportar')} accessibilityLabel="Exportar o mês">
          <Ionicons name="download-outline" size={22} color={escuro ? '#DCE7F5' : '#162D50'} />
        </TouchableOpacity>
      </View>

      <ScrollView ref={rolagem} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: ALTURA_BARRA + insets.bottom + (passoGuia > 1 ? 250 : 20) }}>
        <SeletorMes />

        {AVISOS[situacao] && (
          <TouchableOpacity style={estilos.aviso} disabled={situacao !== 'entrar'} onPress={() => sairPara('/LoginScreen')}>
            <Text style={estilos.avisoTexto}>{AVISOS[situacao]}</Text>
          </TouchableOpacity>
        )}
        {demonstracao && (
          <View style={estilos.aviso}>
            <Text style={estilos.avisoTexto}>Esta é uma demonstração com dados fictícios. Fique à vontade para testar.</Text>
            <TouchableOpacity onPress={() => sairPara('/CadastroScreen')} style={{ paddingTop: 10 }}>
              <Text style={estilos.avisoLink}>Criar minha conta</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* SALDO */}
        <View style={estilos.saldo}>
          <View style={estilos.linha}>
            <Text style={estilos.saldoRotulo}>Saldo no fim de {nomeCurtoDoMes(periodo)}</Text>
            <TouchableOpacity style={estilos.ajustar} onPress={() => setJanela('saldo')}>
              <Text style={estilos.ajustarTexto}>Ajustar</Text>
            </TouchableOpacity>
          </View>
          <Text style={estilos.saldoValor} numberOfLines={1} adjustsFontSizeToFit>{formatarMoeda(saldo)}</Text>
          {saldoInicial !== 0 && <Text style={estilos.saldoNota}>Inclui {formatarMoeda(saldoInicial)} de saldo inicial</Text>}
          <View style={estilos.resultado}>
            <Ionicons name={mes.resultado < 0 ? 'trending-down' : 'trending-up'} size={20} color={mes.resultado < 0 ? '#FCA5A5' : '#34D399'} />
            <Text style={estilos.resultadoTexto}>
              {Math.abs(mes.resultado) < 0.005 ? 'Receitas e despesas iguais neste mês'
                : mes.resultado < 0 ? `Você gastou ${formatarMoeda(-mes.resultado)} a mais do que recebeu`
                  : `Sobrou ${formatarMoeda(mes.resultado)} neste mês`}
            </Text>
          </View>
        </View>

        <View style={estilos.dupla}>
          {[
            ['Receitas', mes.receitas, anterior.receitas, '#10B981', 'arrow-up'],
            ['Despesas', mes.despesas, anterior.despesas, '#EF4444', 'arrow-down'],
          ].map(([nome, valor, antes, cor, icone]) => (
            <View key={nome} style={estilos.indicador}>
              <View style={[estilos.linha, { justifyContent: 'flex-start', gap: 7 }]}>
                <Ionicons name={icone} size={15} color={cor} />
                <Text style={estilos.suave}>{nome}</Text>
              </View>
              <Text style={[estilos.indicadorValor, { color: cor }]} numberOfLines={1} adjustsFontSizeToFit>{formatarMoeda(valor)}</Text>
              <Text style={estilos.nota}>
                {nome === 'Receitas' && !valor && saldoInicial > 0
                  ? 'O saldo inicial não conta como receita'
                  : compararComAnterior(valor, antes, nomeAnterior)}
              </Text>
            </View>
          ))}
        </View>

        {/* NOVO LANÇAMENTO */}
        <View style={[estilos.dupla, passoGuia === 2 && estilos.destaque]}
          onLayout={(evento) => { posicaoBotoes.current = evento.nativeEvent.layout.y; }}>
          {[['Nova receita', 'receita', '#10B981'], ['Nova despesa', 'despesa', '#EF4444']].map(([nome, tipo, cor]) => (
            <TouchableOpacity key={tipo} style={[estilos.novo, { backgroundColor: cor }]} activeOpacity={0.85}
              onPress={() => setLancamento({ tipo })} accessibilityRole="button">
              <Ionicons name="add" size={21} color="#FFFFFF" />
              <Text style={estilos.novoTexto}>{nome}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Cartao titulo="Receitas e despesas"><GraficoMeses meses={meses} /></Cartao>
        <Cartao titulo="Despesas por categoria"><GraficoCategorias grupos={grupos} /></Cartao>

        <Cartao titulo="Últimos lançamentos" acao={mes.itens.length ? 'Ver todos' : ''} aoTocar={() => router.push('/LancamentosScreen')}>
          {!mes.itens.length && (
            <Text style={[estilos.suave, { textAlign: 'center', paddingVertical: 18 }]}>
              Nenhum lançamento neste mês. Use os botões verde e vermelho para começar.
            </Text>
          )}
          {mes.itens.slice(0, 5).map((item, i, lista) => (
            <ItemLancamento key={item.id} item={item} comBorda={i < lista.length - 1}
              aoEditar={() => setLancamento({ item })}
              aoExcluir={() => pedirExclusao(item, transacoes, removerTransacoes)} />
          ))}
        </Cartao>

        <CartaoLimites itens={mes.itens} limites={limites} aoDefinir={() => setJanela('limites')} />
      </ScrollView>

      <BarraInferior ativa="Início" destaque={passoGuia === 3 ? 'Gráficos' : ''} />

      {passoGuia > 1 && !lancamento && (
        <Guia
          passo={passoGuia}
          distancia={ALTURA_BARRA + 12 + insets.bottom}
          aoPular={terminarGuia}
          aoAvancar={async () => {
            if (passoGuia === 2) return setPassoGuia(3);
            await terminarGuia();
            router.replace('/GraficoScreen');
          }}
        />
      )}

      <JanelaLancamento inicio={lancamento} aoFechar={() => setLancamento(null)}
        aoSalvar={() => setPassoGuia((passo) => (passo === 2 ? 3 : passo))} />
      <JanelaSaldo
        visivel={janela === 'saldo' || passoGuia === 1}
        guia={passoGuia === 1}
        aoFechar={() => (passoGuia === 1 ? terminarGuia() : setJanela(''))}
        aoSalvar={() => (passoGuia === 1 ? setPassoGuia(2) : setJanela(''))}
        aoVirarReceita={(valor) => {
          setJanela('');
          // No iPhone uma janela só abre depois que a outra termina de fechar
          setTimeout(() => setLancamento({ tipo: 'receita', valor, descontarDoSaldo: valor }), 400);
        }}
      />
      <JanelaLimites visivel={janela === 'limites'} aoFechar={() => setJanela('')} />
      <JanelaExportar visivel={janela === 'exportar'} aoFechar={() => setJanela('')} />
    </SafeAreaView>
  );
}

const base = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F8FAFC' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  nome: { fontSize: 20, fontWeight: '800', color: '#162D50' },
  suave: { fontSize: 13, color: '#64748B' },
  botaoTopo: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#E8EEF5', alignItems: 'center', justifyContent: 'center' },
  aviso: { backgroundColor: '#E8EEF5', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 14 },
  avisoTexto: { fontSize: 13, lineHeight: 19, color: '#162D50' },
  avisoLink: { fontSize: 14, fontWeight: '800', color: '#10B981' },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  // Os textos daqui usam cores fora da tabela do tema: o cartão é escuro nos dois temas
  saldo: { backgroundColor: '#162D50', borderRadius: 22, padding: 20, marginBottom: 12 },
  saldoRotulo: { fontSize: 14, color: '#C9D4E2' },
  saldoValor: { fontSize: 34, fontWeight: '800', color: '#FFFFFF', marginTop: 4 },
  saldoNota: { fontSize: 12, color: '#C9D4E2', marginTop: 2 },
  ajustar: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 11, backgroundColor: '#FFFFFF1F' },
  ajustarTexto: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  resultado: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#FFFFFF26' },
  resultadoTexto: { flex: 1, fontSize: 14, fontWeight: '600', color: '#FFFFFF' },

  dupla: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  indicador: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 18, padding: 15 },
  indicadorValor: { fontSize: 19, fontWeight: '800', marginTop: 6 },
  nota: { fontSize: 12, lineHeight: 17, color: '#64748B', marginTop: 5 },
  novo: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 15 },
  novoTexto: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  destaque: { borderWidth: 3, borderColor: '#10B981', borderRadius: 22, padding: 7, marginHorizontal: -8 },
});
