import { FotoInstituicao } from "@/modules/instituicoes/FotoInstituicao";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ComponentProps } from "react";

import { UI, spacing } from "@/styles/tokens";
import type { TipoOportunidade } from "@/modules/oportunidades/types";

interface PublicacaoCardData {
  tipo: TipoOportunidade;
  quantidade: number;
  status: string;
  doacoes_em_andamento?: boolean;
  categoria: string;
  titulo: string;
  descricao: string;
  prioridade?: string | null;
  local: string;
  id: ComponentProps<typeof FotoPublicacaoImagem>["publicacaoId"];
  fotos?: Parameters<typeof ordenarFotosPublicacao>[0];
}

import { FotoPublicacaoImagem } from "@/modules/publicacao/components/FotoPublicacaoImagem";
import { ordenarFotosPublicacao } from "@/modules/publicacao/components/GaleriaFotosPublicacao";

interface Props {
  publicacao: PublicacaoCardData;
  onPress?: () => void;
  compact?: boolean;
  resumo?: string;
  statusTexto?: string;
  onEditar?: () => void;
  mostrarSeta?: boolean;
}

const coresTipo = {
  pedido: "#FEAA01",
  oferta: "#0A715C",
  campanha: "#315D91",
  instituicao: "#7653A6",
};

const nomesTipo = {
  pedido: "PEDIDO",
  oferta: "OFERTA",
  campanha: "CAMPANHA",
  instituicao: "INSTITUIÇÃO",
};

function obterCoresStatus(status: string) {
  switch (status) {
    case "URGENTE":
    case "Urgente":
    case "ALTA":
    case "Alta":
      return {
        fundo: "#FCE7E5",
        texto: "#A12D29",
      };

    case "MEDIA":
    case "Média":
    case "BAIXA":
    case "Baixa":
      return {
        fundo: "#FFF0C4",
        texto: "#805000",
      };

    case "Disponível":
    case "Concluída":
    case "Atendido":
    case "Encerrada":
      return {
        fundo: "#E1F3E7",
        texto: "#1E7144",
      };

    case "Aberto":
    case "Em andamento":
    case "Pausada":
      return {
        fundo: "#FFF0C4",
        texto: "#805000",
      };

    case "Aberta":
      return {
        fundo: "#DCECF2",
        texto: "#16445A",
      };

    case "Cancelada":
    case "Expirada":
      return {
        fundo: "#FCE7E5",
        texto: "#A12D29",
      };

    default:
      return {
        fundo: UI.softBackground,
        texto: UI.teal,
      };
  }
}
export default function PublicacaoCard({
  publicacao,
  onPress,
  compact = false,
  resumo,
  onEditar,
  statusTexto,
  mostrarSeta = false,
}: Props) {
  const cor = coresTipo[publicacao.tipo];
  const capa = ordenarFotosPublicacao(publicacao.fotos)[0];

  const tiposDeItem =
    typeof publicacao.quantidade === "number" ? publicacao.quantidade : 0;
  let resumoItens = "Sem itens informados";

  if (publicacao.tipo === "instituicao") {
    resumoItens = "Instituição cadastrada";
  } else if (tiposDeItem === 1) {
    resumoItens = "1 tipo de item";
  } else if (tiposDeItem > 1) {
    resumoItens = `${tiposDeItem} tipos de item`;
  }

  if (compact) {
    const status = statusTexto ?? publicacao.status ?? "";
    const coresStatus = obterCoresStatus(status);

    const roupas = publicacao.categoria.toLowerCase().includes("roup");

    const icone: SymbolViewProps["name"] = roupas
      ? {
        ios: "tshirt",
        android: "checkroom",
        web: "checkroom",
      }
      : {
        ios: "basket",
        android: "shopping_basket",
        web: "shopping_basket",
      };

    return (
      <View style={styles.compactCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ver detalhes de ${publicacao.titulo}`}
          onPress={onPress}
          style={({ pressed }) => [
            styles.compactMain,
            pressed && styles.pressed,
          ]}
        >

          {publicacao.tipo === "instituicao" ? (
            <FotoInstituicao id={publicacao.id} style={styles.compactIconBox} />
          ) : capa ? (
            <FotoPublicacaoImagem
              publicacaoId={publicacao.id}
              fotoId={capa.id}
              style={styles.compactIconBox}
              permitirNovaTentativa={false}
            />
          ) : (
            <View style={styles.compactIconBox}>
              <SymbolView
                name={icone}
                size={25}
                tintColor={UI.muted}
              />
            </View>
          )}


          <View style={styles.compactTexts}>
            <Text style={styles.compactTitle} numberOfLines={2}>
              {publicacao.titulo}
            </Text>

            <Text style={styles.compactSubtitle} numberOfLines={1}>
              {resumo ?? publicacao.descricao}
            </Text>

            {!!status && (
              <View
                style={[
                  styles.compactStatus,
                  { backgroundColor: coresStatus.fundo },
                ]}
              >
                <Text
                  style={[
                    styles.compactStatusText,
                    { color: coresStatus.texto },
                  ]}
                >
                  {status}
                </Text>
              </View>
            )}

            {publicacao.doacoes_em_andamento && (
              <View
                style={[
                  styles.compactStatus,
                  { backgroundColor: UI.softBackground },
                ]}
              >
                <Text style={[styles.compactStatusText, { color: UI.teal }]}>
                  Doação em andamento
                </Text>
              </View>
            )}
          </View>

          {mostrarSeta && (
            <SymbolView
              name={{
                ios: "chevron.right",
                android: "chevron_right",
                web: "chevron_right",
              }}
              size={18}
              tintColor={UI.muted}
            />
          )}
        </Pressable>

        {onEditar && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Editar ${publicacao.titulo}`}
            onPress={onEditar}
            style={({ pressed }) => [
              styles.editButton,
              pressed && styles.pressed,
            ]}
          >
            <SymbolView
              name={{
                ios: "square.and.pencil",
                android: "edit",
                web: "edit",
              }}
              size={23}
              tintColor={UI.navy}
            />
          </Pressable>
        )}
      </View>
    );
  }

  // Apresentação original, preservada para o fluxo Explorar.
  return (
    <Pressable style={styles.card} onPress={onPress}>

      {publicacao.tipo === "instituicao" ? (
        <FotoInstituicao id={publicacao.id} style={styles.capa} />
      ) : (
        <FotoPublicacaoImagem
          publicacaoId={publicacao.id}
          fotoId={capa?.id}
          metadadosDisponiveis={
            Array.isArray(publicacao.fotos)
          }
          style={styles.capa}
        />
      )}

      <View style={styles.topo}>
        <View style={[styles.etiqueta, { backgroundColor: `${cor}18` }]}>
          <Text style={[styles.etiquetaTexto, { color: cor }]}>
            {nomesTipo[publicacao.tipo]}
          </Text>
        </View>

        {publicacao.prioridade ? (
          <Text style={styles.prioridade}>
            Prioridade {publicacao.prioridade}
          </Text>
        ) : null}
      </View>

      {publicacao.doacoes_em_andamento ? (
        <View style={styles.seloDoacao}>
          <Text style={styles.seloDoacaoTexto}>Doação em andamento</Text>
        </View>
      ) : null}

      <Text style={styles.titulo}>{publicacao.titulo}</Text>

      <Text style={styles.categoria}>{publicacao.categoria}</Text>

      <Text style={styles.descricao}>{publicacao.descricao}</Text>

      <Text style={styles.quantidade}>{resumoItens}</Text>

      <View style={styles.rodape}>
        <Text style={styles.local}>{publicacao.local}</Text>
      </View>

      {publicacao.status ? (
        <Text style={styles.status}>{publicacao.status}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  capa: {
    width: "100%",
    height: 140,
    borderRadius: 13,
    marginBottom: spacing.md,
  },
  // Card original do fluxo Explorar.
  card: {
    backgroundColor: UI.surface,
    borderRadius: 18,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: UI.border,
  },
  topo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  categoria: {
    color: UI.teal,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  etiqueta: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  etiquetaTexto: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  prioridade: {
    color: UI.error,
    fontSize: 11,
    fontWeight: "700",
  },
  titulo: {
    color: UI.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  descricao: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  quantidade: {
    color: UI.teal,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  rodape: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  local: {
    color: UI.muted,
    fontSize: 11,
    flex: 1,
  },
  distancia: {
    color: UI.navy,
    fontSize: 11,
    fontWeight: "700",
  },
  status: {
    color: UI.teal,
    fontSize: 11,
    fontWeight: "700",
    marginTop: spacing.sm,
  },

  // UI-D01: apresentação compacta.
  compactCard: {
    minHeight: 90,
    backgroundColor: UI.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: UI.border,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  compactMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
  },
  compactIconBox: {
    width: 52,
    height: 52,
    borderRadius: 13,
    backgroundColor: "#EAE6D8",
    alignItems: "center",
    justifyContent: "center",
  },
  compactTexts: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-start",
  },
  compactTitle: {
    color: UI.navy,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 21,
  },
  compactSubtitle: {
    color: UI.muted,
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  compactStatus: {
    marginTop: 6,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  compactStatusText: {
    fontSize: 12,
    fontWeight: "800",
  },
  editButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    justifyContent: "center",
    alignItems: "center",
  },
  pressed: {
    opacity: 0.7,
  },
    seloDoacao: {
    alignSelf: "flex-start",
    backgroundColor: UI.softBackground,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: spacing.sm,
  },
  seloDoacaoTexto: {
    color: UI.teal,
    fontSize: 11,
    fontWeight: "700",
  },
});
