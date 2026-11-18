
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Alert, Pressable, Text, View } from 'react-native';

import { formatarCNPJ } from '@/modules/autenticacao/utils/validacoes';
import { UI } from '@/styles/tokens';
import type { PerfilUsuario } from '@/types/api';

import {
  mascararCPF,
  nomeExibicao,
  rotuloTipoConta,
  telefoneParaExibicao,
} from '../utils/perfil';

import { AcessoRapido } from './AcessoRapido';
import { styles } from './PerfilVisualizacao.styles';

type PerfilVisualizacaoProps = {
  perfil: PerfilUsuario;
  onEditar: () => void;
  onAlterarSenha: () => void;
  onMensagens: () => void;
  onSair?: () => void;
  saindo?: boolean;
};

const ICONES = {
  pessoa: {
    ios: 'person',
    android: 'person',
    web: 'person',
  },
  documento: {
    ios: 'person.text.rectangle',
    android: 'badge',
    web: 'badge',
  },
  empresa: {
    ios: 'building.2',
    android: 'business',
    web: 'business',
  },
  email: {
    ios: 'envelope',
    android: 'mail',
    web: 'mail',
  },
  telefone: {
    ios: 'phone',
    android: 'call',
    web: 'call',
  },
  local: {
    ios: 'mappin.and.ellipse',
    android: 'location_on',
    web: 'location_on',
  },
} satisfies Record<string, SymbolViewProps['name']>;

const ICONES_ATALHOS = {
  editar: {
    ios: 'square.and.pencil',
    android: 'edit',
    web: 'edit',
  },
  publicacoes: {
    ios: 'shippingbox',
    android: 'inventory_2',
    web: 'inventory_2',
  },
  historico: {
    ios: 'clock.arrow.circlepath',
    android: 'history',
    web: 'history',
  },
  mensagens: {
    ios: 'bubble.left',
    android: 'chat',
    web: 'chat',
  },
  senha: {
    ios: 'lock',
    android: 'lock',
    web: 'lock',
  },
  privacidade: {
    ios: 'hand.raised',
    android: 'shield',
    web: 'shield',
  },
} satisfies Record<string, SymbolViewProps['name']>;

function mostrarIndisponivel(titulo: string) {
  Alert.alert(
    titulo,
    'Esta funcionalidade ainda está em desenvolvimento.',
    [{ text: 'Entendi' }],
  );
}

export function PerfilVisualizacao({
  perfil,
  onEditar,
  onAlterarSenha,
  onMensagens,
  onSair,
  saindo = false,
}: PerfilVisualizacaoProps) {
  const nome = nomeExibicao(perfil);
  const tipoConta = rotuloTipoConta(perfil);
  const telefone = telefoneParaExibicao(perfil.telefone);

  const local = [
    perfil.endereco.bairro,
    perfil.endereco.cidade,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.container}>
      {/* Identificação do usuário */}
      <View style={styles.identityCard}>
        <View style={styles.avatar}>
          <SymbolView
            name={ICONES.pessoa}
            size={42}
            tintColor={UI.teal}
          />
        </View>

        <View style={styles.identityText}>
          <Text
            style={styles.name}
            accessibilityRole="header"
          >
            {nome}
          </Text>

          <Text style={styles.accountType}>
            {tipoConta}
          </Text>

          {!!local && (
            <View style={styles.locationRow}>
              <SymbolView
                name={ICONES.local}
                size={15}
                tintColor={UI.muted}
              />
              <Text style={styles.locationText}>
                {local}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Dados da conta */}
      <View style={styles.card}>
        <Text
          style={styles.cardTitle}
          accessibilityRole="header"
        >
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

        <LinhaDado
          icone={ICONES.email}
          rotulo="E-mail"
          valor={perfil.email}
        />

        <LinhaDado
          icone={ICONES.telefone}
          rotulo="Telefone"
          valor={telefone || 'Não informado'}
          vazio={!telefone}
        />

        <LinhaDado
          icone={ICONES.local}
          rotulo="Cidade / Bairro"
          valor={local || 'Não informado'}
          vazio={!local}
        />

        <LinhaDado
          icone={ICONES.pessoa}
          rotulo="Perfil"
          valor={tipoConta}
        />
      </View>

      {/* Menu de acessos rápidos */}
      <View style={styles.quickSection}>
        <Text
          style={styles.quickTitle}
          accessibilityRole="header"
        >
          Acessos rápidos
        </Text>

        <View style={styles.quickGrid}>
          <View style={styles.quickRow}>
            <AcessoRapido
              titulo="Editar perfil"
              icone={ICONES_ATALHOS.editar}
              onPress={onEditar}
            />

            <AcessoRapido
              titulo="Minhas publicações"
              icone={ICONES_ATALHOS.publicacoes}
              onPress={() =>
                mostrarIndisponivel('Minhas publicações')
              }
            />
          </View>

          <View style={styles.quickRow}>
            <AcessoRapido
              titulo="Histórico"
              icone={ICONES_ATALHOS.historico}
              onPress={() =>
                mostrarIndisponivel('Histórico')
              }
            />

            <AcessoRapido
              titulo="Mensagens"
              icone={ICONES_ATALHOS.mensagens}
              onPress={onMensagens}
            />
          </View>

          <View style={styles.quickRow}>
            <AcessoRapido
              titulo="Alterar senha"
              icone={ICONES_ATALHOS.senha}
              onPress={onAlterarSenha}
            />

            <AcessoRapido
              titulo="Privacidade"
              icone={ICONES_ATALHOS.privacidade}
              onPress={() =>
                mostrarIndisponivel('Privacidade')
              }
            />
          </View>
        </View>
      </View>

      {/* Ações da conta */}

      <View style={styles.accountActions}>


        {onSair && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sair da conta"
            accessibilityState={{ disabled: saindo }}
            disabled={saindo}
            onPress={onSair}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.pressed,
              saindo && styles.disabledButton,
            ]}
          >
            <SymbolView
              name={{
                ios: 'rectangle.portrait.and.arrow.right',
                android: 'logout',
                web: 'logout',
              }}
              size={20}
              tintColor={UI.teal}
            />

            <Text style={styles.logoutText}>
              {saindo ? 'Saindo…' : 'Sair da conta'}
            </Text>
          </Pressable>
        )}
      </View>

    </View>
  );
}

function LinhaDado({
  icone,
  rotulo,
  valor,
  vazio = false,
}: {
  icone: SymbolViewProps['name'];
  rotulo: string;
  valor: string;
  vazio?: boolean;
}) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${rotulo}: ${valor}`}
    >
      <SymbolView
        name={icone}
        size={20}
        tintColor={UI.muted}
      />

      <Text style={styles.rowLabel}>
        {rotulo}
      </Text>

      <Text
        style={[
          styles.rowValue,
          vazio && styles.rowValueEmpty,
        ]}
      >
        {valor}
      </Text>
    </View>
  );
}
