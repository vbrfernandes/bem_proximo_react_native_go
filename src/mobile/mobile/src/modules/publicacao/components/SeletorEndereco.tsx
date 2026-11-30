import type { EnderecoUsuario } from '@/types/api';

import { AvisoPublicacao } from './AvisoPublicacao';
import { CampoSelecao } from './CampoSelecao';

/** Valor interno da opção "sem localização" na lista. */
const SEM_LOCALIZACAO = 'sem-localizacao';

/** "Bairro, Cidade": o que fica visível para outras pessoas na publicação. */
export function rotuloCidadeBairro(endereco: EnderecoUsuario): string {
  return [endereco.bairro, endereco.cidade].filter(Boolean).join(', ');
}

/** Linha completa, mostrada só para quem está publicando. */
function rotuloEnderecoCompleto(endereco: EnderecoUsuario): string {
  const rua = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ');
  const complemento = endereco.complemento ? ' · ' + endereco.complemento : '';
  return rua ? rua + complemento : rotuloCidadeBairro(endereco);
}

type SeletorEnderecoProps = {
  enderecos: EnderecoUsuario[];
  /** null = publicar sem localização. */
  selecionado: string | null;
  onSelecionar: (id: string | null) => void;
  erro?: string;
  /** Mensagem quando a lista de endereços não pôde ser carregada. */
  erroCarregamento?: string | null;
  rotulo?: string;
};

/**
 * Escolha opcional do endereço da publicação (telas 20 a 22), com os
 * endereços salvos na conta (#227). A localização é opcional (docs/02 e
 * docs/05): sem endereço, a publicação existe normalmente, só não aparece no
 * mapa. O valor mostra só bairro e cidade, que é o que fica público.
 */
export function SeletorEndereco({
  enderecos,
  selecionado,
  onSelecionar,
  erro,
  erroCarregamento,
  rotulo = 'Cidade / Bairro (opcional)',
}: SeletorEnderecoProps) {
  if (erroCarregamento) {
    return (
      <AvisoPublicacao
        tipo="alerta"
        titulo="Endereços indisponíveis"
        texto={`${erroCarregamento} Você ainda pode publicar sem localização.`}
      />
    );
  }

  if (enderecos.length === 0) {
    return (
      <AvisoPublicacao
        titulo="Publicação sem localização"
        texto="Você não tem endereço cadastrado, então ela não vai aparecer no mapa. Se quiser, cadastre um em Perfil › Meus endereços."
      />
    );
  }

  return (
    <CampoSelecao
      rotulo={rotulo}
      tituloLista="Onde a publicação aparece"
      icone={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
      placeholder="Sem localização"
      opcoes={[
        { valor: SEM_LOCALIZACAO, rotulo: 'Sem localização', detalhe: 'Não aparece no mapa' },
        ...enderecos.map((endereco) => ({
          valor: endereco.id,
          rotulo: rotuloCidadeBairro(endereco),
          detalhe: rotuloEnderecoCompleto(endereco) + (endereco.principal ? ' · Principal' : ''),
        })),
      ]}
      selecionado={selecionado ?? SEM_LOCALIZACAO}
      onSelecionar={(valor) => onSelecionar(valor === SEM_LOCALIZACAO ? null : valor)}
      erro={erro}
    />
  );
}
