import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { buscarPropria, type PublicacaoPropria } from "../services/proprias";
export function usePublicacaoPropria(id: string) {
  const { sessao } = useSessao();
  const usuarioId = sessao?.user.id ?? null;
  const [estado, setEstado] = useState<{
    id: string;
    usuarioId: string | null;
    publicacao: PublicacaoPropria | null;
    carregando: boolean;
    erro: string | null;
  }>({ id, usuarioId, publicacao: null, carregando: true, erro: null });
  const [tentativa, setTentativa] = useState(0);
  const consulta = useMemo(() => ({ id, usuarioId, tentativa }), [id, usuarioId, tentativa]);
  useFocusEffect(
    useCallback(() => {
      const { id, usuarioId } = consulta;
      let ativo = true;
      setEstado({ id, usuarioId, publicacao: null, carregando: true, erro: null });
      if (!id || !usuarioId) {
        setEstado({
          id,
          usuarioId,
          publicacao: null,
          carregando: false,
          erro: usuarioId ? "Publicação não encontrada." : "Sua sessão expirou. Entre novamente.",
        });
        return;
      }
      buscarPropria(consulta.id).then(
        (publicacao) => {
          if (ativo)
            setEstado({ id, usuarioId, publicacao, carregando: false, erro: null });
        },
        (erro) => {
          if (ativo)
            setEstado({
              id,
              usuarioId,
              publicacao: null,
              carregando: false,
              erro:
                erro instanceof Error
                  ? erro.message
                  : "Não foi possível carregar a publicação.",
            });
        },
      );
      return () => {
        ativo = false;
      };
    }, [consulta]),
  );
  return {
    ...(estado.id === id && estado.usuarioId === usuarioId
      ? estado
      : { id, usuarioId, publicacao: null, carregando: true, erro: null }),
    recarregar: () => setTentativa((v) => v + 1),
  };
}
