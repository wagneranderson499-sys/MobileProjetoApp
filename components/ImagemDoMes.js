import React from 'react';
import Svg, { Circle, Path, Rect, Text } from 'react-native-svg';
import { TAMANHO_IMAGEM, descreverImagem } from '../Services/imagem';

const LADOS = { inicio: 'start', meio: 'middle', fim: 'end' };

function Arco({ forma }) {
  const { x, y, raio, espessura, inicio, fim, cor } = forma;
  // Um arco de volta inteira some no SVG, então vira círculo
  if (fim - inicio > 0.9999) {
    return <Circle cx={x} cy={y} r={raio} stroke={cor} strokeWidth={espessura} fill="none" />;
  }
  const ponto = (parte) => {
    const angulo = (parte - 0.25) * 2 * Math.PI;
    return `${x + Math.cos(angulo) * raio} ${y + Math.sin(angulo) * raio}`;
  };
  const maior = fim - inicio > 0.5 ? 1 : 0;
  return (
    <Path d={`M ${ponto(inicio)} A ${raio} ${raio} 0 ${maior} 1 ${ponto(fim)}`}
      stroke={cor} strokeWidth={espessura} fill="none" />
  );
}

// "referencia" dá acesso ao toDataURL, que gera o PNG
export default function ImagemDoMes({ dados, esconderValores, largura, referencia }) {
  const formas = descreverImagem({ ...dados, esconderValores });
  return (
    <Svg ref={referencia} width={largura} height={(largura * TAMANHO_IMAGEM.altura) / TAMANHO_IMAGEM.largura}
      viewBox={`0 0 ${TAMANHO_IMAGEM.largura} ${TAMANHO_IMAGEM.altura}`}>
      {formas.map((forma, i) => {
        if (forma.tipo === 'caixa') {
          return <Rect key={i} x={forma.x} y={forma.y} width={forma.largura} height={forma.altura} rx={forma.raio} fill={forma.cor} />;
        }
        if (forma.tipo === 'arco') return <Arco key={i} forma={forma} />;
        return (
          <Text key={i} x={forma.x} y={forma.y} fontSize={forma.tamanho} fontWeight={forma.negrito ? '700' : '500'}
            fontFamily="sans-serif" textAnchor={LADOS[forma.lado]} fill={forma.cor}>{forma.conteudo}</Text>
        );
      })}
    </Svg>
  );
}
