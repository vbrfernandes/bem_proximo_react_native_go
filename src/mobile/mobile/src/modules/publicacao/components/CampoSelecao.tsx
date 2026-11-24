import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './CampoFormulario.styles';
import { ModalOpcoes, type OpcaoModal } from './ModalOpcoes';

type CampoSelecaoProps = {
  rotulo: string;
  icone: SymbolViewProps['name'];
  opcoes: OpcaoModal[];
  selecionado: string | null;
  onSelecionar: (valor: string) => void;
  placeholder: string;
  erro?: string;
  /** Desabilita o campo e mostra o motivo no lugar do valor. */
  desabilitadoMotivo?: string;
  /** Título da lista; usa o rótulo quando não informado. */
  tituloLista?: string;
  /** Menos espaço interno, para dois campos lado a lado. */
  compacto?: boolean;
};

/**
 * Campo que abre uma lista de opções (categoria, item, urgência, endereço).
 * Reutilizável nos formulários de oferta (UI-C02) e campanha (UI-C03).
 */
export function CampoSelecao({
  rotulo,
  icone,
  opcoes,
  selecionado,
  onSelecionar,
  placeholder,
  erro,
  desabilitadoMotivo,
  tituloLista,
  compacto = false,
}: CampoSelecaoProps) {
  const [aberto, setAberto] = useState(false);
  const atual = opcoes.find((opcao) => opcao.valor === selecionado);
  const desabilitado = Boolean(desabilitadoMotivo);

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${rotulo}: ${atual?.rotulo ?? desabilitadoMotivo ?? placeholder}`}
        accessibilityHint={erro}
        accessibilityState={{ disabled: desabilitado, expanded: aberto }}
        disabled={desabilitado}
        onPress={() => setAberto(true)}
        style={({ pressed }) => [
          styles.campo,
          desabilitado && styles.campoDesabilitado,
          compacto && styles.campoCompacto,
          erro ? styles.campoErro : null,
          pressed && styles.pressionado,
        ]}
      >
        <SymbolView name={icone} size={compacto ? 20 : 22} tintColor={UI.muted} />

        <View style={styles.conteudo}>
          <Text style={styles.rotulo} numberOfLines={1}>
            {rotulo}
          </Text>
          <Text style={[styles.valor, !atual && styles.valorVazio]} numberOfLines={1}>
            {atual?.rotulo ?? desabilitadoMotivo ?? placeholder}
          </Text>
          {atual?.detalhe ? (
            <Text style={styles.detalhe} numberOfLines={1}>
              {atual.detalhe}
            </Text>
          ) : null}
        </View>

        <SymbolView
          name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }}
          size={compacto ? 18 : 20}
          tintColor={UI.muted}
        />
      </Pressable>

      {erro ? <Text style={styles.erro}>{erro}</Text> : null}

      <ModalOpcoes
        visivel={aberto}
        titulo={tituloLista ?? rotulo}
        opcoes={opcoes}
        selecionado={selecionado}
        onSelecionar={(valor) => {
          setAberto(false);
          onSelecionar(valor);
        }}
        onFechar={() => setAberto(false)}
      />
    </View>
  );
}
