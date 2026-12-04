import type { SymbolViewProps } from 'expo-symbols';
import { Fragment } from 'react';
import { Text, View } from 'react-native';

import type { EnderecoFormulario as DadosEndereco } from '@/modules/autenticacao/utils/validacoes';
import { CampoPerfil } from '@/modules/perfil/components/CampoPerfil';
import { UI } from '@/styles/tokens';

import { useBuscaCep } from '../hooks/useBuscaCep';
import { formatarCEP, type ErrosEndereco } from '../utils/endereco';

type EnderecoFormularioProps = {
  valores: DadosEndereco;
  erros: ErrosEndereco;
  onAlterar: (campo: keyof DadosEndereco, valor: string) => void;
};

type ConfigCampo = {
  campo: keyof DadosEndereco;
  rotulo: string;
  icone: SymbolViewProps['name'];
  maxLength: number;
  teclado?: 'default' | 'number-pad';
  autoCapitalize?: 'none' | 'words';
};

const ICONE_LOCAL = { ios: 'mappin', android: 'place', web: 'place' } as const;
const ICONE_CASA = { ios: 'house', android: 'home', web: 'home' } as const;
const ICONE_CIDADE = { ios: 'building.2', android: 'location_city', web: 'location_city' } as const;

// Mesmos limites do cadastro (docs/15, seção 3). O CEP aceita a máscara 00000-000.
const CAMPOS: ConfigCampo[] = [
  { campo: 'cep', rotulo: 'CEP', icone: ICONE_LOCAL, maxLength: 9, teclado: 'number-pad' },
  { campo: 'logradouro', rotulo: 'Logradouro', icone: ICONE_CASA, maxLength: 200, autoCapitalize: 'words' },
  { campo: 'numero', rotulo: 'Número', icone: ICONE_CASA, maxLength: 20 },
  { campo: 'complemento', rotulo: 'Complemento (opcional)', icone: ICONE_CASA, maxLength: 100, autoCapitalize: 'words' },
  { campo: 'bairro', rotulo: 'Bairro', icone: ICONE_CIDADE, maxLength: 100, autoCapitalize: 'words' },
  { campo: 'cidade', rotulo: 'Cidade', icone: ICONE_CIDADE, maxLength: 100, autoCapitalize: 'words' },
  { campo: 'estado', rotulo: 'UF (ex.: MG)', icone: ICONE_CIDADE, maxLength: 2 },
];

/**
 * Formulário reutilizável de endereço (adicionar e editar).
 * Não salva nada: quem usa decide o que fazer com os valores.
 * Ao terminar de digitar o CEP, preenche rua, bairro, cidade e UF (#227).
 */
export function EnderecoFormulario({ valores, erros, onAlterar }: EnderecoFormularioProps) {

  const buscaCep = useBuscaCep((dados) => {
    (Object.keys(dados) as (keyof typeof dados)[]).forEach((campo) => {
      const valor = dados[campo];

      if (valor !== undefined) {
        onAlterar(campo, valor);
      }
    });
  });

  function aoDigitar(campo: keyof DadosEndereco, valor: string) {
    if (campo === 'cep') {
      const cep = formatarCEP(valor);

      onAlterar(campo, cep);
      buscaCep.aoDigitarCep(cep, valores.cep);

      return;
    }

    buscaCep.aoEditarCampo(campo);

    if (campo === 'estado') {
      onAlterar(
        campo,
        valor.replace(/[^a-zA-Z]/g, '').toUpperCase(),
      );
    } else {
      onAlterar(campo, valor);
    }
  }


  return (
    <View style={{ gap: 12 }}>
      {CAMPOS.map((config) => (
        <Fragment key={config.campo}>
          <CampoPerfil
            rotulo={config.rotulo}
            icone={config.icone}
            valor={valores[config.campo]}
            onChangeText={(valor) => aoDigitar(config.campo, valor)}
            erro={erros[config.campo]}
            teclado={config.teclado}
            maxLength={config.maxLength}
            autoCapitalize={config.autoCapitalize}
          />
          {config.campo === 'cep' && buscaCep.mensagem && (
            <Text
              accessibilityLiveRegion="polite"
              style={{ fontSize: 13, color: buscaCep.erro ? UI.error : UI.muted }}
            >
              {buscaCep.mensagem}
            </Text>
          )}
        </Fragment>
      ))}
    </View>
  );
}
