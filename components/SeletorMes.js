import { useTema, estilosTema, corTema } from '../context/ThemeContext';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePeriodo, moverMes, nomeMes, chaveMesAtual } from '../context/PeriodoContext';

export default function SeletorMes() {
  const { escuro } = useTema();
  const styles = React.useMemo(() => estilosTema(baseStyles, escuro), [escuro]);
  const { periodo, setPeriodo } = usePeriodo();
  // Vai até um ano à frente, para ver os lançamentos repetidos
  const limite = moverMes(chaveMesAtual(), 12);
  return (
    <View style={styles.linha}>
      <TouchableOpacity accessibilityLabel="Mês anterior" onPress={() => setPeriodo(moverMes(periodo,-1))} style={styles.botao}>
        <Ionicons name="chevron-back" size={20} color={corTema('#162D50', escuro)} />
      </TouchableOpacity>
      <View style={styles.centro}>
        <Text style={styles.mes}>{nomeMes(periodo)}</Text>
      </View>
      <TouchableOpacity accessibilityLabel="Próximo mês" disabled={periodo>=limite} onPress={() => setPeriodo(moverMes(periodo,1))} style={styles.botao}>
        <Ionicons name="chevron-forward" size={20} color={periodo>=limite?corTema('#CBD5E1', escuro):corTema('#162D50', escuro)} />
      </TouchableOpacity>
    </View>
  );
}
const baseStyles=StyleSheet.create({
  linha:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E2E8F0',borderRadius:15,padding:4,marginBottom:14},
  botao:{width:44,height:40,alignItems:'center',justifyContent:'center'},centro:{alignItems:'center'},mes:{fontSize:15,fontWeight:'800',color:'#162D50'}
});
