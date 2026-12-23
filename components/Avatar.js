import React from 'react';
import { Image, Text, View } from 'react-native';

// Foto da pessoa ou as iniciais do nome
export default function Avatar({ nome = '', foto, tamanho = 46 }) {
  const forma = { width: tamanho, height: tamanho, borderRadius: tamanho * 0.32 };
  if (foto) return <Image source={{ uri: foto }} style={forma} />;
  const partes = nome.trim().split(/\s+/);
  const iniciais = partes.length > 1 ? partes[0][0] + partes[1][0] : nome.trim().slice(0, 2) || '?';
  return (
    <View style={[forma, { backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: tamanho * 0.36 }}>{iniciais.toUpperCase()}</Text>
    </View>
  );
}
