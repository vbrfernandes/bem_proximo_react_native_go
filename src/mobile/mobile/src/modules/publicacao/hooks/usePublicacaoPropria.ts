import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { buscarPropria, type PublicacaoPropria } from "../services/proprias";
export function usePublicacaoPropria(id: string) {
  const [estado, setEstado] = useState<{
    id: string;
    publicacao: PublicacaoPropria | null;
    carregando: boolean;
    erro: string | null;
  }>({ id, publicacao: null, carregando: true, erro: null });
  const [tentativa, setTentativa] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      setEstado({ id, publicacao: null, carregando: true, erro: null });
      if (!id) {
        setEstado({
          id,
          publicacao: null,
          carregando: false,
          erro: "Publicação não encontrada.",
        });
        return;
      }
      buscarPropria(id).then(
        (publicacao) => {
          if (ativo)
            setEstado({ id, publicacao, carregando: false, erro: null });
        },
        (erro) => {
          if (ativo)
            setEstado({
              id,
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
    }, [id, tentativa]),
  );
  return {
    ...(estado.id === id
      ? estado
      : { id, publicacao: null, carregando: true, erro: null }),
    recarregar: () => setTentativa((v) => v + 1),
  };
}
