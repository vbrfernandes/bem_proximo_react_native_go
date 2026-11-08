import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { supabase } from '../services/supabaseClient';

type EstadoSessao = { sessao: Session | null; carregando: boolean };
const SessaoContext = createContext<EstadoSessao | null>(null);

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    let recebeuEvento = false;
    // Reage a login, logout, renovação do token e sessão inicial.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_evento, novaSessao) => {
        if (!ativo) return;
        recebeuEvento = true;
        setSessao(novaSessao);
        setCarregando(false);
      },
    );

    // Restaura a sessão persistida, sem sobrescrever eventos mais recentes.
    void supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!ativo || recebeuEvento) return;
        setSessao(error ? null : data.session);
        setCarregando(false);
      })
      .catch(() => {
        if (!ativo || recebeuEvento) return;
        setSessao(null);
        setCarregando(false);
      });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  const contexto = useMemo(() => ({ sessao, carregando }), [sessao, carregando]);
  return <SessaoContext.Provider value={contexto}>{children}</SessaoContext.Provider>;
}

export function useSessao(): EstadoSessao {
  const contexto = useContext(SessaoContext);
  if (!contexto) throw new Error('useSessao requer SessaoProvider');
  return contexto;
}
