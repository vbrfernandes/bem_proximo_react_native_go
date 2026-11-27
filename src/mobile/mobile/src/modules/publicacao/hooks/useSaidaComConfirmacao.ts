import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Alert, BackHandler } from "react-native";

import { sairDoFluxo } from "../navegacao";

type OpcoesSaida = {
  onSair?: () => void;
  titulo?: string;
  mensagem?: string;
};

export function useSaidaComConfirmacao(
  alterado: boolean,
  bloqueado: boolean,
  {
    onSair = sairDoFluxo,
    titulo = "Descartar publicação?",
    mensagem = "Os dados preenchidos ainda não foram publicados e serão perdidos.",
  }: OpcoesSaida = {},
) {
  const pedirSaida = useCallback(() => {
    if (bloqueado) return;

    if (!alterado) {
      onSair();
      return;
    }

    Alert.alert(titulo, mensagem, [
      {
        text: "Continuar editando",
        style: "cancel",
      },
      {
        text: "Descartar",
        style: "destructive",
        onPress: onSair,
      },
    ]);
  }, [alterado, bloqueado, onSair, titulo, mensagem]);

  useFocusEffect(
    useCallback(() => {
      const assinatura = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          pedirSaida();
          return true;
        },
      );

      return () => assinatura.remove();
    }, [pedirSaida]),
  );

  return pedirSaida;
}
