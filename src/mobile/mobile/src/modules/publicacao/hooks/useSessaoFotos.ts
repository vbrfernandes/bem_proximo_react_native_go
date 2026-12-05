import { useEffect, useRef } from 'react';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';

/** Cancela rede e impede confirmação por uma tela desmontada/outra conta. */
export function useSessaoFotos(): () => AbortSignal {
  const controller = useRef(new AbortController());
  useEffect(() => {
    if (controller.current.signal.aborted) controller.current = new AbortController();
    let usuario: string | null | undefined;
    const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
      const atual = sessao?.user.id ?? null;
      if (evento === 'SIGNED_OUT' || (usuario !== undefined && usuario !== atual)) {
        controller.current.abort();
      }
      usuario = atual;
    });
    return () => {
      data.subscription.unsubscribe();
      controller.current.abort();
    };
  }, []);
  return () => controller.current.signal;
}
