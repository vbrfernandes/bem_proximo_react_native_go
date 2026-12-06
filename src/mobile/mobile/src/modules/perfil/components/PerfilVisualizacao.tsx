import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Alert, Pressable, Text, View } from "react-native";
import { router } from "expo-router";

import { formatarCNPJ } from "@/modules/autenticacao/utils/validacoes";
import { UI } from "@/styles/tokens";
import type { PerfilUsuario } from "@/types/api";

import {
  mascararCPF,
  nomeExibicao,
  rotuloTipoConta,
  telefoneParaExibicao,
} from "../utils/perfil";

import { FotoPerfil } from "./FotoPerfil";
import { AcessoRapido } from "./AcessoRapido";
import { styles } from "./PerfilVisualizacao.styles";

type PerfilVisualizacaoProps = {
  perfil: PerfilUsuario;
  onFotoAlterada: (versao: string | null) => void;
  onEditar: () => void;
  onMinhasPublicacoes: () => void;
  onAlterarSenha: () => void;
  onEnderecos: () => void;
  onAlterarEmail: () => void;
  onMensagens: () => void;
  onPrivacidade?: () => void;
  onExcluirConta?: () => void;
};

const ICONES = {
  pessoa: {
    ios: "person",
    android: "person",
    web: "person",
  },
  documento: {
    ios: "person.text.rectangle",
    android: "badge",
    web: "badge",
  },
  empresa: {
    ios: "building.2",
    android: "business",
    web: "business",
  },
  email: {
    ios: "envelope",
    android: "mail",
    web: "mail",
  },
  telefone: {
    ios: "phone",
    android: "call",
    web: "call",
  },
  local: {
    ios: "mappin.and.ellipse",
    android: "location_on",
    web: "location_on",
  },
} satisfies Record<string, SymbolViewProps["name"]>;

const ICONES_ATALHOS = {
  editar: {
    ios: "square.and.pencil",
    android: "edit",
    web: "edit",
  },
  publicacoes: {
    ios: "shippingbox",
    android: "inventory_2",
    web: "inventory_2",
  },
  historico: {
    ios: "clock.arrow.circlepath",
    android: "history",
    web: "history",
  },
  mensagens: {
    ios: "bubble.left",
    android: "chat",
    web: "chat",
  },
  email: {
    ios: "envelope",
    android: "mail",
    web: "mail",
  },
  senha: {
    ios: "lock",
    android: "lock",
    web: "lock",
  },
  enderecos: {
    ios: "mappin.and.ellipse",
    android: "location_on",
    web: "location_on",
  },
  privacidade: {
    ios: "hand.raised",
    android: "shield",
    web: "shield",
  },
} satisfies Record<string, SymbolViewProps["name"]>;

function mostrarIndisponivel(titulo: string) {
  Alert.alert(titulo, "Esta funcionalidade ainda está em desenvolvimento.", [
    { text: "Entendi" },
  ]);
}

export function PerfilVisualizacao({
  perfil,
  onFotoAlterada,
  onEditar,
  onMinhasPublicacoes,
  onAlterarSenha,
  onEnderecos,
  onAlterarEmail,
  onMensagens,
  onPrivacidade,
  onExcluirConta,
}: PerfilVisualizacaoProps) {
  const nome = nomeExibicao(perfil);
  const tipoConta = rotuloTipoConta(perfil);
  const telefone = telefoneParaExibicao(perfil.telefone);

  const local = [perfil.endereco.bairro, perfil.endereco.cidade]
    .filter(Boolean)
    .join(", ");

  return (
    <View style={styles.container}>
      {/* Identificação do usuário */}
      <View style={styles.identityCard}>
        <FotoPerfil key={perfil.id + (perfil.foto_perfil ?? "")} institucional={!!perfil.instituicao} id={perfil.id} versao={perfil.foto_perfil} onAlterada={onFotoAlterada} />

        <View style={styles.identityText}>
          <Text style={styles.name} accessibilityRole="header">
            {nome}
          </Text>

          <Text style={styles.accountType}>{tipoConta}</Text>

          {!!local && (
            <View style={styles.locationRow}>
              <SymbolView name={ICONES.local} size={15} tintColor={UI.muted} />
              <Text style={styles.locationText}>{local}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Dados da conta */}
      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          Dados da conta
        </Text>

        {perfil.tipo_conta === "CPF" ? (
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
          valor={telefone || "Não informado"}
          vazio={!telefone}
        />

        <LinhaDado
          icone={ICONES.local}
          rotulo="Cidade / Bairro"
          valor={local || "Não informado"}
          vazio={!local}
        />

        <LinhaDado icone={ICONES.pessoa} rotulo="Perfil" valor={tipoConta} />
      </View>

      {/* Menu de acessos rápidos */}
      <View style={styles.quickSection}>
        <Text style={styles.quickTitle} accessibilityRole="header">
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
              onPress={onMinhasPublicacoes}
            />
          </View>

          <View style={styles.quickRow}>
            <AcessoRapido
              titulo="Histórico"
              icone={ICONES_ATALHOS.historico}
              onPress={() => router.push("/principal/perfil/historico")}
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
              titulo="Alterar e-mail"
              icone={ICONES_ATALHOS.email}
              onPress={onAlterarEmail}
            />
          </View>

          <View style={styles.quickRow}>
            <AcessoRapido
              titulo="Privacidade"
              icone={ICONES_ATALHOS.privacidade}
              onPress={
                onPrivacidade ?? (() => mostrarIndisponivel("Privacidade"))
              }
            />

            <AcessoRapido
              titulo="Meus endereços"
              icone={ICONES_ATALHOS.enderecos}
              onPress={onEnderecos}
            />
          </View>
        </View>
      </View>

      {/* Exclusão de conta */}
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
            name={{ ios: "trash", android: "delete", web: "delete" }}
            size={18}
            tintColor="#B42318"
          />
          <Text style={styles.deleteActionText}>Excluir conta</Text>
        </Pressable>
      )}
    </View>
  );
}

function LinhaDado({
  icone,
  rotulo,
  valor,
  vazio = false,
}: {
  icone: SymbolViewProps["name"];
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
      <SymbolView name={icone} size={20} tintColor={UI.muted} />

      <Text style={styles.rowLabel}>{rotulo}</Text>

      <Text style={[styles.rowValue, vazio && styles.rowValueEmpty]}>
        {valor}
      </Text>
    </View>
  );
}
