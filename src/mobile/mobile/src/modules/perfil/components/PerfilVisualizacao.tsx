import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { formatarCNPJ } from '@/modules/autenticacao/utils/validacoes';
import { UI } from '@/styles/tokens';
import type { PerfilUsuario } from '@/types/api';

import {
  mascararCPF,
  nomeExibicao,
  rotuloTipoConta,
  telefoneParaExibicao,
} from '../utils/perfil';
import { styles } from './PerfilVisualizacao.styles';

type PerfilVisualizacaoProps = {
  perfil: PerfilUsuario;
  onEditar: () => void;
  onAlterarSenha: () => void;
  onPrivacidade?: () => void;
  onExcluirConta?: () => void;
};

/** Tela 35 — Meu perfil (sem indicadores, cidade/bairro e "Sobre você" nesta etapa). */
export function PerfilVisualizacao({
  perfil,
  onEditar,
  onAlterarSenha,
  onPrivacidade,
  onExcluirConta,
}: PerfilVisualizacaoProps) {
  const nome = nomeExibicao(perfil);
  const telefone = telefoneParaExibicao(perfil.telefone);

  return (
    <View style={styles.container}>
      <View style={styles.identityCard}>
        <View style={styles.avatar}>
          <SymbolView
            name={{ ios: 'person', android: 'person', web: 'person' }}
            size={40}
            tintColor={UI.teal}
          />
        </View>

        <View style={styles.identityText}>
          <Text style={styles.name} accessibilityRole="header">
            {nome}
          </Text>
          <Text style={styles.accountType}>{rotuloTipoConta(perfil)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          Dados da conta
        </Text>

        {perfil.tipo_conta === 'CPF' ? (
          <>
            <LinhaDado
              icone={ICONES.pessoa}
              rotulo="Nome"
              valor={perfil.dados_cpf.nome_completo}
            />
            <LinhaDado
              icone={ICONES.documento}
              rotulo="CPF"
              valor={mascararCPF(perfil.dados_cpf.cpf)}
            />
          </>
        ) : (
          <>
            <LinhaDado
              icone={ICONES.empresa}
              rotulo="Razão social"
              valor={perfil.dados_cnpj.razao_social}
            />
            <LinhaDado
              icone={ICONES.empresa}
              rotulo="Nome fantasia"
              valor={perfil.dados_cnpj.nome_fantasia}
            />
            <LinhaDado
              icone={ICONES.documento}
              rotulo="CNPJ"
              valor={formatarCNPJ(perfil.dados_cnpj.cnpj)}
            />
            {perfil.instituicao && (
              <LinhaDado
                icone={ICONES.pessoa}
                rotulo="Responsável"
                valor={perfil.instituicao.nome_responsavel}
              />
            )}
          </>
        )}

        <LinhaDado icone={ICONES.email} rotulo="E-mail" valor={perfil.email} />
        <LinhaDado
          icone={ICONES.telefone}
          rotulo="Telefone"
          valor={telefone || 'Não informado'}
          vazio={!telefone}
        />
        <LinhaDado
          icone={ICONES.pessoa}
          rotulo="Perfil"
          valor={rotuloTipoConta(perfil)}
        />
      </View>

      <AppButton title="Editar perfil" onPress={onEditar} />

      <AppButton
        title="Alterar senha"
        variant="outline"
        onPress={onAlterarSenha}
      />
      {onPrivacidade && (
        <AppButton
          title="Privacidade"
          variant="outline"
          onPress={onPrivacidade}
        />
      )}
      {onExcluirConta && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Excluir conta"
          onPress={onExcluirConta}
          style={({ pressed }) => [
            styles.deleteAction,
            pressed && styles.deleteActionPressed,
          ]}
        >
          <SymbolView
            name={{ ios: 'trash', android: 'delete', web: 'delete' }}
            size={18}
            tintColor="#B42318"
          />
          <Text style={styles.deleteActionText}>Excluir conta</Text>
        </Pressable>
      )}
    </View>
  );
}

const ICONES = {
  pessoa: { ios: 'person', android: 'person', web: 'person' },
  documento: { ios: 'person.text.rectangle', android: 'badge', web: 'badge' },
  empresa: { ios: 'building.2', android: 'business', web: 'business' },
  email: { ios: 'envelope', android: 'mail', web: 'mail' },
  telefone: { ios: 'phone', android: 'call', web: 'call' },
} satisfies Record<string, SymbolViewProps['name']>;

function LinhaDado({
  icone,
  rotulo,
  valor,
  vazio,
}: {
  icone: SymbolViewProps['name'];
  rotulo: string;
  valor: string;
  vazio?: boolean;
}) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${rotulo}: ${valor}`}>
      <SymbolView name={icone} size={20} tintColor={UI.muted} />
      <Text style={styles.rowLabel}>{rotulo}</Text>
      <Text style={[styles.rowValue, vazio && styles.rowValueEmpty]}>
        {valor}
      </Text>
    </View>
  );
}