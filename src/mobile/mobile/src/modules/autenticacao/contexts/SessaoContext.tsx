import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { consultarMeuPerfil } from '../services/apiPerfil';
import {
  autorizarSessaoAtual,
  bloquearAcesso,
  observarAutorizacao,
  sessaoAutorizada,
} from '../services/controleAcesso';
import { supabase } from '../services/supabaseClient';
import { limparSimulacoesDoacoes } from '@/modules/doacoes/doacoes.mock';

type EstadoSessao = { sessao: Session | null; carregando: boolean; sessaoEncerrada: boolean };
const SessaoContext = createContext<EstadoSessao | null>(null);

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [sessaoEncerrada, setSessaoEncerrada] = useState(false);

  useEffect(() => {
    let ativo = true;
    let sessaoAtual: Session | null = null;

    let usuarioAutorizadoAnterior: string | null = null;

    function publicarSessao(novaSessao: Session | null) {
      const novoUsuarioId =
        novaSessao?.user.id ?? null;

      if (usuarioAutorizadoAnterior !== novoUsuarioId) {
        limparSimulacoesDoacoes();
      }

      usuarioAutorizadoAnterior = novoUsuarioId;

      setSessao(novaSessao);
    }

    function atualizarAcesso() {
      if (ativo) {
        publicarSessao(
          sessaoAutorizada(sessaoAtual)
            ? sessaoAtual
            : null,
        );
      }
    }

    const pararObservacao = observarAutorizacao(atualizarAcesso);
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (evento, novaSessao) => {
        if (!ativo) return;
        sessaoAtual = novaSessao;

        if (!novaSessao) {
          if (evento === 'SIGNED_OUT') setSessaoEncerrada(true);

          bloquearAcesso();

          limparSimulacoesDoacoes();

          publicarSessao(null);

          setCarregando(false);

          return;
        }

        setSessaoEncerrada(false);

        if (evento === 'INITIAL_SESSION') {
          // Uma sessão persistida só libera as rotas após consulta à API Go.
          void consultarMeuPerfil(novaSessao.access_token)
            .then(async (resultado) => {
              if (!ativo || sessaoAtual?.user.id !== novaSessao.user.id) return;
              const status = resultado.ok
                ? (resultado.dados as { status?: string }).status
                : undefined;
              if (resultado.ok && status !== 'EXCLUIDA' && status !== 'EXCLUSAO_SOLICITADA') {
                await autorizarSessaoAtual();
              }
            })
            .catch(() => {
              // Sem resposta válida da API, não libera rotas privadas.
            })
            .finally(() => {
              if (ativo) {
                atualizarAcesso();
                setCarregando(false);
              }
            });
          return;
        }

        // SIGNED_IN não libera a navegação antes do login/cadastro ser validado.
        // TOKEN_REFRESHED preserva o acesso de uma sessão já autorizada.
        atualizarAcesso();
        setCarregando(false);
      },
    );

    return () => {
      ativo = false;
      pararObservacao();
      subscription.unsubscribe();
    };
  }, []);

  const contexto = useMemo(() => ({ sessao, carregando, sessaoEncerrada }), [sessao, carregando, sessaoEncerrada]);
  return <SessaoContext.Provider value={contexto}>{children}</SessaoContext.Provider>;
}

export function useSessao(): EstadoSessao {
  const contexto = useContext(SessaoContext);
  if (!contexto) throw new Error('useSessao requer SessaoProvider');
  return contexto;
}
