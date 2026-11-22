import { useLocalSearchParams } from 'expo-router';

import {
  ConfirmacaoPublicacaoScreen,
  TipoPublicacao,
} from '@/modules/publicacao/screens/confirmacao/ConfirmacaoPublicacaoScreen';

const TIPOS: TipoPublicacao[] = ['necessidade', 'oferta', 'campanha'];

export default function ConfirmacaoRota() {
  const { tipo, titulo, resumo } = useLocalSearchParams<{
    tipo?: string;
    titulo?: string;
    resumo?: string;
  }>();

  const tipoValido = TIPOS.find((t) => t === tipo) ?? 'campanha';
  let linhas: string[] = [];
  try {
    const lidas = JSON.parse(resumo ?? '[]');
    if (Array.isArray(lidas)) linhas = lidas.filter((l): l is string => typeof l === 'string');
  } catch {
    linhas = [];
  }

  return (
    <ConfirmacaoPublicacaoScreen
      tipo={tipoValido}
      titulo={titulo ?? 'Publicação'}
      resumo={linhas}
    />
  );
}
