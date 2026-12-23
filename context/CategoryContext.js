import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import {
  CATEGORIAS_PADRAO, aoMudarDados, contaAtual, guardarCategorias, lerCategorias, sincronizar,
} from '../Services/sincronizacao';

const CategoryContext = createContext();

export function CategoryProvider({ children }) {
  const [categorias, setCategorias] = useState(CATEGORIAS_PADRAO);
  const contaRef = useRef(null);

  // Carrega ao entrar na conta e sempre que chegam dados novos do servidor
  useEffect(() => {
    async function carregarCategorias() {
      try {
        const { id } = await contaAtual();
        contaRef.current = id;
        if (!id) return;
        const lista = await lerCategorias(id);
        if (contaRef.current === id) setCategorias(lista);
      } catch (error) {
        console.error('Erro ao carregar categorias:', error);
      }
    }
    carregarCategorias();
    return aoMudarDados((evento) => {
      if (evento.dados || evento.conta) carregarCategorias();
    });
  }, []);

  const salvarCategorias = async (novasCategorias, excluida) => {
    if (!contaRef.current) return;
    try {
      await guardarCategorias(contaRef.current, novasCategorias, excluida);
      sincronizar();
    } catch (error) {
      console.error('Erro ao salvar categorias:', error);
    }
  };

  // ADICIONAR
  const adicionarCategoria = (nome) => {
    if (!nome.trim()) return;
    if (categorias.some((cat) => cat.nome.toLowerCase() === nome.trim().toLowerCase())) return;

    const nova = {
      id: Date.now().toString(),
      nome: nome.trim(),
      icone: 'pricetag-outline',
    };

    const atualizadas = [...categorias, nova];
    setCategorias(atualizadas);
    salvarCategorias(atualizadas);
  };

  // EXCLUIR
  const removerCategoria = (id) => {
    if (categorias.length <= 1) return false;
    const atualizadas = categorias.filter((cat) => cat.id !== id);
    if (atualizadas.length === categorias.length) return false;
    setCategorias(atualizadas);
    salvarCategorias(atualizadas, categorias.find((cat) => cat.id === id).nome);
    return true;
  };

  // EDITAR / ATUALIZAR
  const editarCategoria = (id, novoNome) => {
    if (!novoNome.trim()) return;

    const atualizadas = categorias.map((cat) =>
      cat.id === id ? { ...cat, nome: novoNome.trim() } : cat
    );
    setCategorias(atualizadas);
    salvarCategorias(atualizadas);
  };

  return (
    <CategoryContext.Provider
      value={{
        categorias,
        adicionarCategoria,
        removerCategoria,
        editarCategoria,
      }}
    >
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategorias() {
  const context = useContext(CategoryContext);
  if (!context) {
    throw new Error('useCategorias deve ser usado dentro de um CategoryProvider');
  }
  return context;
}