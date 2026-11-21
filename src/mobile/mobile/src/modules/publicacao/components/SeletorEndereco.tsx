import { rotuloCidadeBairro, rotuloEnderecoCompleto } from '../mocks/enderecos';
import type { EnderecoPublicacao } from '../tipos';
import { AvisoPublicacao } from './AvisoPublicacao';
import { CampoSelecao } from './CampoSelecao';

/** Valor interno da opção "sem localização" na lista. */
const SEM_LOCALIZACAO = 'sem-localizacao';

type SeletorEnderecoProps = {
  enderecos: EnderecoPublicacao[];
  /** null = publicar sem localização. */
  selecionado: string | null;
  onSelecionar: (id: string | null) => void;
  erro?: string;
};

/**
 * Escolha opcional do endereço da publicação (telas 20 a 22).
 * A localização é opcional (docs/02 e docs/05): sem endereço, a publicação
 * existe normalmente, só não aparece no mapa.
 * Mostra só bairro e cidade como valor, que é o que fica público; a rua aparece
 * apenas para quem está publicando, como detalhe.
 * Preparado para a UI-F01: a lista vem por props, então a #222 só troca a origem.
 */
export function SeletorEndereco({ enderecos, selecionado, onSelecionar, erro }: SeletorEnderecoProps) {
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
      rotulo="Cidade / Bairro (opcional)"
      tituloLista="Onde a publicação aparece"
      icone={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
      placeholder="Sem localização"
      opcoes={[
        {
          valor: SEM_LOCALIZACAO,
          rotulo: 'Sem localização',
          detalhe: 'Não aparece no mapa',
        },
        ...enderecos.map((endereco) => ({
          valor: endereco.id,
          rotulo: rotuloCidadeBairro(endereco),
          detalhe:
            rotuloEnderecoCompleto(endereco) + (endereco.principal ? ' · Principal' : ''),
        })),
      ]}
      selecionado={selecionado ?? SEM_LOCALIZACAO}
      onSelecionar={(valor) => onSelecionar(valor === SEM_LOCALIZACAO ? null : valor)}
      erro={erro}
    />
  );
}
