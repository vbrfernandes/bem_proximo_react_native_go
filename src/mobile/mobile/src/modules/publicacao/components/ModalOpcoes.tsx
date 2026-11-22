import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UI } from '@/styles/tokens';

import { styles } from './ModalOpcoes.styles';

export type OpcaoModal = {
  valor: string;
  rotulo: string;
  detalhe?: string;
};

type ModalOpcoesProps = {
  visivel: boolean;
  titulo: string;
  opcoes: OpcaoModal[];
  selecionado: string | null;
  onSelecionar: (valor: string) => void;
  onFechar: () => void;
};

/** Lista de opções que sobe da parte de baixo da tela. */
export function ModalOpcoes({
  visivel,
  titulo,
  opcoes,
  selecionado,
  onSelecionar,
  onFechar,
}: ModalOpcoesProps) {
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={onFechar}>
      <Pressable
        style={styles.fundo}
        onPress={onFechar}
        accessibilityRole="button"
        accessibilityLabel="Fechar lista"
      />
      <SafeAreaView style={styles.painel} edges={['bottom']} accessibilityViewIsModal>
        <View style={styles.cabecalho}>
          <Text style={styles.titulo} accessibilityRole="header">
            {titulo}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar"
            onPress={onFechar}
            hitSlop={8}
            style={({ pressed }) => [styles.fechar, pressed && styles.pressionado]}
          >
            <SymbolView
              name={{ ios: 'xmark', android: 'close', web: 'close' }}
              size={20}
              tintColor={UI.navy}
            />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.lista}>
          {opcoes.map((opcao) => {
            const ativo = opcao.valor === selecionado;
            return (
              <Pressable
                key={opcao.valor}
                accessibilityRole="radio"
                accessibilityState={{ selected: ativo }}
                accessibilityLabel={opcao.detalhe ? `${opcao.rotulo}, ${opcao.detalhe}` : opcao.rotulo}
                onPress={() => onSelecionar(opcao.valor)}
                style={({ pressed }) => [
                  styles.opcao,
                  ativo && styles.opcaoAtiva,
                  pressed && styles.pressionado,
                ]}
              >
                <View style={styles.opcaoTextos}>
                  <Text style={styles.opcaoRotulo}>{opcao.rotulo}</Text>
                  {opcao.detalhe ? <Text style={styles.opcaoDetalhe}>{opcao.detalhe}</Text> : null}
                </View>
                {ativo ? (
                  <SymbolView
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    size={20}
                    tintColor={UI.teal}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
