import { Pressable, Text, View } from 'react-native';

import { styles } from './GrupoOpcoes.styles';

type GrupoOpcoesProps<T extends string> = {
  rotulo: string;
  opcoes: { valor: T; rotulo: string }[];
  selecionado: T | null;
  onSelecionar: (valor: T) => void;
  erro?: string;
};

/**
 * Botões lado a lado em que só um fica marcado (recorrência, forma de entrega).
 * Reutilizável nos formulários de oferta (UI-C02) e campanha (UI-C03).
 */
export function GrupoOpcoes<T extends string>({
  rotulo,
  opcoes,
  selecionado,
  onSelecionar,
  erro,
}: GrupoOpcoesProps<T>) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <View
        style={[styles.grupo, erro ? styles.grupoErro : null]}
        accessibilityRole="radiogroup"
        accessibilityLabel={rotulo}
      >
        {opcoes.map((opcao) => {
          const ativo = opcao.valor === selecionado;
          return (
            <Pressable
              key={opcao.valor}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativo }}
              accessibilityLabel={opcao.rotulo}
              onPress={() => onSelecionar(opcao.valor)}
              style={({ pressed }) => [
                styles.opcao,
                ativo && styles.opcaoAtiva,
                pressed && styles.pressionado,
              ]}
            >
              <Text style={[styles.opcaoTexto, ativo && styles.opcaoTextoAtivo]}>
                {opcao.rotulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {erro ? <Text style={styles.erro}>{erro}</Text> : null}
    </View>
  );
}
