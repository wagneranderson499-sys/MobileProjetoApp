import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text } from 'react-native-svg';
import { corTema, useTema } from '../context/ThemeContext';
import { escalaDoGrafico, formatarMoeda, mesCurto, valorCompacto } from '../Services/financas';

const ALTURA = 190;
const TOPO = 24;
const BASE = ALTURA - 24;
const ESQUERDA = 46;

// pontos: [{ chave, saldo }]
export default function GraficoSaldo({ pontos }) {
  const { escuro } = useTema();
  const [largura, setLargura] = useState(0);
  const valores = pontos.map((ponto) => ponto.saldo);
  const { linhas, minimo, maximo } = escalaDoGrafico(Math.min(...valores, 0), Math.max(...valores, 0));
  const x = (i) => ESQUERDA + 12 + (i * (largura - ESQUERDA - 30)) / (pontos.length - 1);
  const y = (valor) => BASE - ((valor - minimo) / (maximo - minimo)) * (BASE - TOPO);
  const suave = corTema('#64748B', escuro);
  const ultimo = pontos.length - 1;
  const caminho = pontos.map((ponto, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(ponto.saldo)}`).join(' ');

  return (
    <View style={{ height: ALTURA }} onLayout={(evento) => setLargura(evento.nativeEvent.layout.width)}
      accessible accessibilityLabel={`Saldo no fim de cada mês. O último é ${formatarMoeda(valores[ultimo])}`}>
      {largura > 0 && (
        <Svg width={largura} height={ALTURA}>
          {linhas.map((linha) => (
            <React.Fragment key={linha}>
              <Line x1={ESQUERDA} x2={largura} y1={y(linha)} y2={y(linha)} strokeWidth={1}
                stroke={corTema(linha === 0 && minimo < 0 ? '#CBD5E1' : '#E2E8F0', escuro)} />
              <Text fontFamily="sans-serif" x={0} y={y(linha) + 4} fontSize={11} fill={suave}>{valorCompacto(linha)}</Text>
            </React.Fragment>
          ))}
          <Path d={`${caminho} L ${x(ultimo)} ${y(0)} L ${x(0)} ${y(0)} Z`} fill="#10B981" fillOpacity={0.12} />
          <Path d={caminho} stroke="#10B981" strokeWidth={2.5} fill="none" strokeLinejoin="round" />
          {pontos.map((ponto, i) => (
            <React.Fragment key={ponto.chave}>
              <Circle cx={x(i)} cy={y(ponto.saldo)} r={i === ultimo ? 5 : 3.5} fill="#10B981"
                stroke={corTema('#FFFFFF', escuro, 'backgroundColor')} strokeWidth={2} />
              {(pontos.length <= 6 || i % 2 === ultimo % 2) && (
                <Text fontFamily="sans-serif" x={x(i)} y={ALTURA - 5} fontSize={11} fill={suave} textAnchor="middle">{mesCurto(ponto.chave).mes}</Text>
              )}
            </React.Fragment>
          ))}
          <Text fontFamily="sans-serif" x={largura - 4} y={y(valores[ultimo]) - 11} fontSize={13} fontWeight="700" textAnchor="end"
            fill={corTema('#162D50', escuro)}>{formatarMoeda(valores[ultimo])}</Text>
        </Svg>
      )}
    </View>
  );
}
