import { SymbolView } from 'expo-symbols';
import { Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { formatarCNPJ, formatarTelefone } from '@/modules/autenticacao/utils/validacoes';
import { UI } from '@/styles/tokens';
import type { PerfilUsuario } from '@/types/api';

import {
  mascararCPF,
  rotuloTipoInstituicao,
  type CampoFormulario,
  type ErrosFormulario,
  type FormularioPerfil,
} from '../utils/perfil';
import { CampoPerfil } from './CampoPerfil';
import { styles } from './PerfilEdicao.styles';

type PerfilEdicaoProps = {
  perfil: PerfilUsuario;
  formulario: FormularioPerfil;
  erros: ErrosFormulario;
  alterado: boolean;
  salvando: boolean;
  onAlterarCampo: (campo: CampoFormulario, valor: string) => void;
  onSalvar: () => void;
  onCancelar: () => void;
};

/** Tela 36 — Editar perfil. Os campos editáveis variam conforme o tipo de conta. */
export function PerfilEdicao({
  perfil,
  formulario,
  erros,
  alterado,
  salvando,
  onAlterarCampo,
  onSalvar,
  onCancelar,
}: PerfilEdicaoProps) {
  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <SymbolView
          name={{ ios: 'person', android: 'person', web: 'person' }}
          size={44}
          tintColor={UI.teal}
        />
      </View>

      <View style={styles.formCard}>
        {perfil.tipo_conta === 'CPF' ? (
          <CampoPerfil
            rotulo="Nome completo"
            icone={{ ios: 'person', android: 'person', web: 'person' }}
            valor={formulario.nome_completo}
            onChangeText={(v) => onAlterarCampo('nome_completo', v)}
            erro={erros.nome_completo}
            maxLength={150}
            autoCapitalize="words"
          />
        ) : (
          <>
            <CampoPerfil
              rotulo="Razão social"
              icone={{ ios: 'building.2', android: 'business', web: 'business' }}
              valor={formulario.razao_social}
              onChangeText={(v) => onAlterarCampo('razao_social', v)}
              erro={erros.razao_social}
              maxLength={200}
              autoCapitalize="words"
            />
            <CampoPerfil
              rotulo="Nome fantasia"
              icone={{ ios: 'building.2', android: 'business', web: 'business' }}
              valor={formulario.nome_fantasia}
              onChangeText={(v) => onAlterarCampo('nome_fantasia', v)}
              erro={erros.nome_fantasia}
              maxLength={200}
              autoCapitalize="words"
            />
            {perfil.instituicao && (
              <CampoPerfil
                rotulo="Responsável"
                icone={{ ios: 'person', android: 'person', web: 'person' }}
                valor={formulario.nome_responsavel}
                onChangeText={(v) => onAlterarCampo('nome_responsavel', v)}
                erro={erros.nome_responsavel}
                maxLength={150}
                autoCapitalize="words"
              />
            )}
          </>
        )}

        <CampoPerfil
          rotulo="Telefone"
          icone={{ ios: 'phone', android: 'call', web: 'call' }}
          valor={formulario.telefone}
          onChangeText={(v) => onAlterarCampo('telefone', formatarTelefone(v))}
          erro={erros.telefone}
          teclado="phone-pad"
          maxLength={15}
        />

        <CampoPerfil
          rotulo="E-mail"
          icone={{ ios: 'envelope', android: 'mail', web: 'mail' }}
          valor={perfil.email}
          somenteLeitura
        />

        {perfil.tipo_conta === 'CPF' ? (
          <CampoPerfil
            rotulo="CPF"
            icone={{ ios: 'person.text.rectangle', android: 'badge', web: 'badge' }}
            valor={mascararCPF(perfil.dados_cpf.cpf)}
            somenteLeitura
          />
        ) : (
          <>
            <CampoPerfil
              rotulo="CNPJ"
              icone={{ ios: 'person.text.rectangle', android: 'badge', web: 'badge' }}
              valor={formatarCNPJ(perfil.dados_cnpj.cnpj)}
              somenteLeitura
            />
            {perfil.instituicao && (
              <CampoPerfil
                rotulo="Tipo de organização"
                icone={{ ios: 'tag', android: 'sell', web: 'sell' }}
                valor={rotuloTipoInstituicao(perfil.instituicao.tipo_instituicao)}
                somenteLeitura
              />
            )}
          </>
        )}
      </View>

      <Text style={styles.hint}>
        E-mail e documento não podem ser alterados por aqui.
      </Text>

      <View style={styles.actions}>
        <AppButton
          title={salvando ? 'Salvando…' : 'Salvar alterações'}
          onPress={onSalvar}
          disabled={!alterado || salvando}
        />
        <AppButton title="Cancelar" variant="outline" onPress={onCancelar} disabled={salvando} />
      </View>
    </View>
  );
}
