import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { requisitar } from '@/modules/autenticacao/services/apiPerfil';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';

export type ResultadoFeedback = { id: string };
export type AvaliacaoRegistrada = {
  id: string;
  nota: number;
  comentario: string;
  feedback: string[];
};
export type ContextoAvaliacao = {
  pode_avaliar: boolean;
  avaliacao_id?: string;
  avaliacao?: AvaliacaoRegistrada;
};
export type DadosAvaliacao = {
  nota: number;
  comentario: string;
  feedback: string[];
};
export type AlvoAvaliacao =
  | { doacao_id: string; instituicao_id?: never }
  | { instituicao_id: string; doacao_id?: never };
export type DadosDenuncia = {
  publicacao_id: string;
  motivo: string;
  descricao: string;
  conversa_id?: string;
  doacao_id?: string;
};
export const uuidValido = (id: unknown): id is string =>
  typeof id === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

async function chamada<T>(
  path: string,
  method: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const { data, error } = await supabase.auth.getSession();
  if (signal?.aborted) throw new Error('Operação cancelada.');
  if (error || !data.session?.access_token)
    throw new Error('Sua sessão expirou. Entre novamente.');
  const controller = new AbortController();
  const cancelar = () => controller.abort();
  signal?.addEventListener('abort', cancelar, { once: true });
  const timer = setTimeout(cancelar, 15000);
  try {
    const r = await requisitar<T>(path, {
      token: data.session.access_token,
      method,
      signal: controller.signal,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (r.ok) return r.dados;
    const mensagens: Record<string, string> = {
      VALIDATION_ERROR:
        'Revise os campos do formulário, a nota e o motivo selecionado.',
      FEEDBACK_TARGET_NOT_FOUND:
        'Publicação, doação ou instituição indisponível para esta conta.',
      FEEDBACK_CONFLICT:
        'A avaliação já foi registrada ou a doação ainda não foi concluída.',
      FORBIDDEN: 'Esta conta não pode avaliar ou denunciar este alvo.',
      UNAUTHENTICATED: 'Sua sessão expirou. Entre novamente.',
    };
    throw new Error(
      mensagens[r.erro.codigo ?? ''] ??
        (r.erro.tipo === 'configuracao'
          ? 'Serviço indisponível. Tente novamente mais tarde.'
          : 'Não foi possível confirmar o envio. Tente novamente; um reenvio idêntico não duplica o registro.'),
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancelar);
  }
}
async function gravar(path: string, body: unknown, signal?: AbortSignal) {
  const r = await chamada<ResultadoFeedback>(path, 'POST', body, signal);
  if (!r || !uuidValido(r.id))
    throw new Error('Não foi possível confirmar a gravação. Tente novamente.');
  return r;
}
export const avaliar = (
  alvo: AlvoAvaliacao,
  dados: DadosAvaliacao,
  signal?: AbortSignal,
) => gravar('/avaliacoes', { ...alvo, ...dados }, signal);
export const denunciar = (dados: DadosDenuncia, signal?: AbortSignal) =>
  gravar('/denuncias', dados, signal);

export function useContextoAvaliacao(
  tipo: 'doacoes' | 'instituicoes',
  id: string,
) {
  const { sessao } = useSessao();
  const usuario = sessao?.user.id;
  const chave = `${usuario}:${tipo}:${id}`;
  const [tentativa, setTentativa] = useState(0);
  const [estado, setEstado] = useState<{
    chave: string;
    dados?: ContextoAvaliacao;
    erro?: string;
  }>({ chave: '' });
  const requisicao = useMemo(() => ({ usuario, id, tipo, chave, tentativa }), [usuario, id, tipo, chave, tentativa]);
  useFocusEffect(
    useCallback(() => {
      const { usuario, id, tipo, chave } = requisicao;
      const controller = new AbortController();
      if (!usuario || !uuidValido(id)) {
        setEstado({ chave, erro: 'Contexto indisponível para avaliação.' });
        return;
      }
      setEstado({ chave });
      void chamada<ContextoAvaliacao>(
        `/${tipo}/${id}/avaliacao`,
        'GET',
        undefined,
        controller.signal,
      )
        .then((dados) => {
          if (
            !dados ||
            typeof dados.pode_avaliar !== 'boolean' ||
            (dados.avaliacao &&
              (!uuidValido(dados.avaliacao.id) ||
                !Number.isInteger(dados.avaliacao.nota) ||
                dados.avaliacao.nota < 1 ||
                dados.avaliacao.nota > 5 ||
                typeof dados.avaliacao.comentario !== 'string' ||
                !Array.isArray(dados.avaliacao.feedback) ||
                !dados.avaliacao.feedback.every(
                  (item) => typeof item === 'string',
                )))
          )
            throw new Error('Resposta de elegibilidade inválida.');
          if (!controller.signal.aborted) setEstado({ chave, dados });
        })
        .catch((e: unknown) => {
          if (!controller.signal.aborted)
            setEstado({
              chave,
              erro:
                e instanceof Error
                  ? e.message
                  : 'Não foi possível consultar a elegibilidade.',
            });
        });
      return () => controller.abort();
      // A tentativa explícita repete a mesma consulta após uma falha de rede.
    }, [requisicao]),
  );
  const atual = estado.chave === chave ? estado : undefined;
  return {
    contexto: atual?.dados,
    erro: atual?.erro ?? '',
    carregando: !atual?.dados && !atual?.erro,
    recarregar: () => setTentativa((n) => n + 1),
  };
}

// A tela é identificada pelo alvo e pela sessão. Ao perder foco, descarta respostas antigas.
export function useEnvioFeedback() {
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');
  const trava = useRef(false);
  const foco = useRef<AbortController | null>(null);
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      foco.current = controller;
      trava.current = false;
      setEnviando(false);
      return () => controller.abort();
    }, []),
  );
  async function enviar(
    operacao: (signal: AbortSignal) => Promise<ResultadoFeedback>,
  ) {
    const controller = foco.current;
    if (!controller || controller.signal.aborted || trava.current || enviado)
      return;
    trava.current = true;
    setEnviando(true);
    setErro('');
    try {
      await operacao(controller.signal);
      if (!controller.signal.aborted) setEnviado(true);
    } catch (e) {
      if (!controller.signal.aborted)
        setErro(e instanceof Error ? e.message : 'Não foi possível enviar.');
    } finally {
      if (!controller.signal.aborted) {
        trava.current = false;
        setEnviando(false);
      }
    }
  }
  return { enviar, enviando, enviado, erro };
}
