import { rotuloCidadeBairro, rotuloEnderecoCompleto } from '../mocks/enderecos';
import type { EnderecoPublicacao } from '../tipos';
import { AvisoPublicacao } from './AvisoPublicacao';
import { CampoSelecao } from './CampoSelecao';

type SeletorEnderecoProps = {
  enderecos: EnderecoPublicacao[];
  selecionado: string | null;
  onSelecionar: (id: string) => void;
  erro?: string;
};

/**
 * Escolha do endereço da publicação (telas 20 a 22).
 * Mostra só bairro e cidade como valor, que é o que fica público; a rua aparece
 * apenas para quem está publicando, como detalhe.
 * Preparado para a UI-F01: a lista vem por props, então a #222 só troca a origem.
 */
export function SeletorEndereco({ enderecos, selecionado, onSelecionar, erro }: SeletorEnderecoProps) {
  if (enderecos.length === 0) {
    return (
      <AvisoPublicacao
        tipo="alerta"
        titulo="Nenhum endereço cadastrado"
        texto="Cadastre um endereço em Perfil › Meus endereços para publicar. Só o bairro e a cidade aparecem para outras pessoas."
      />
    );
  }

  return (
    <CampoSelecao
      rotulo="Cidade / Bairro"
      tituloLista="Onde a publicação aparece"
      icone={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
      placeholder="Selecione sua cidade ou bairro"
      opcoes={enderecos.map((endereco) => ({
        valor: endereco.id,
        rotulo: rotuloCidadeBairro(endereco),
        detalhe:
          rotuloEnderecoCompleto(endereco) + (endereco.principal ? ' · Principal' : ''),
      }))}
      selecionado={selecionado}
      onSelecionar={onSelecionar}
      erro={erro}
    />
  );
}
