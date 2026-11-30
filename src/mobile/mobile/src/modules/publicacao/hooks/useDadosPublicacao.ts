import { useCallback, useEffect, useState } from 'react';

import { listarEnderecos } from '@/modules/enderecos/services/enderecos';
import type { CategoriaPublicacao, EnderecoUsuario } from '@/types/api';

import { listarCategorias } from '../services/publicacoes';

type Estado = {
  categorias: CategoriaPublicacao[];
  enderecos: EnderecoUsuario[];
  carregando: boolean;
  /** Sem categorias não dá para publicar: a tela mostra o erro e "Tentar de novo". */
  erroCategorias: string | null;
  /** Sem endereços a publicação ainda pode sair, só sem localização. */
  erroEnderecos: string | null;
};

/**
 * Carrega o que os formulários de publicação precisam: as categorias fixas e
 * os endereços da conta (#227). Os dois pedidos saem juntos.
 */
export function useDadosPublicacao() {
  const [estado, setEstado] = useState<Estado>({
    categorias: [],
    enderecos: [],
    carregando: true,
    erroCategorias: null,
    erroEnderecos: null,
  });

  const carregar = useCallback(async () => {
    setEstado((atual) => ({ ...atual, carregando: true, erroCategorias: null, erroEnderecos: null }));
    const [categorias, enderecos] = await Promise.allSettled([listarCategorias(), listarEnderecos()]);
    setEstado({
      categorias: categorias.status === 'fulfilled' ? categorias.value : [],
      enderecos: enderecos.status === 'fulfilled' ? enderecos.value : [],
      carregando: false,
      erroCategorias:
        categorias.status === 'rejected' ? mensagem(categorias.reason, 'Não foi possível carregar as categorias.') : null,
      erroEnderecos:
        enderecos.status === 'rejected' ? mensagem(enderecos.reason, 'Não foi possível carregar seus endereços.') : null,
    });
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return { ...estado, recarregar: carregar };
}

function mensagem(erro: unknown, padrao: string): string {
  return erro instanceof Error && erro.message ? erro.message : padrao;
}
