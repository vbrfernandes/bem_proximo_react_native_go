import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';
import type { EnderecoUsuario } from '@/types/api';

import { linhaCep, linhaCidade, linhaRua } from '../utils/endereco';
import { styles } from './EnderecoCard.styles';

type EnderecoCardProps = {
  endereco: EnderecoUsuario;
  principal: boolean;
  /** Destaca o endereço que está em uso na publicação. */
  selecionado: boolean;
  /** Modo seleção: o card inteiro escolhe o endereço. */
  modoSelecao: boolean;
  onPress: () => void;
};

export function EnderecoCard({
  endereco,
  principal,
  selecionado,
  modoSelecao,
  onPress,
}: EnderecoCardProps) {
  const rua = linhaRua(endereco);
  const cidade = linhaCidade(endereco);
  const cep = linhaCep(endereco);
  const acao = modoSelecao ? 'Usar este endereço' : 'Editar endereço';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${acao}: ${rua}, ${cidade}, ${cep}${principal ? ', endereço principal' : ''}`}
      accessibilityState={{ selected: selecionado }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        selecionado && styles.cardSelecionado,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.icone}>
        <SymbolView
          name={{ ios: 'mappin.circle', android: 'location_on', web: 'location_on' }}
          size={24}
          tintColor={UI.teal}
        />
      </View>

      <View style={styles.textos}>
        {(principal || selecionado) && (
          <View style={styles.selos}>
            {principal && (
              <Text style={[styles.selo, styles.seloPrincipal]}>Principal</Text>
            )}
            {selecionado && (
              <Text style={[styles.selo, styles.seloSelecionado]}>Na publicação</Text>
            )}
          </View>
        )}
        <Text style={styles.rua} numberOfLines={2}>
          {rua}
        </Text>
        <Text style={styles.cidade} numberOfLines={2}>
          {cidade}
        </Text>
        <Text style={styles.cidade}>{cep}</Text>
      </View>

      <SymbolView
        name={
          modoSelecao
            ? selecionado
              ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
              : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
            : { ios: 'pencil', android: 'edit', web: 'edit' }
        }
        size={22}
        tintColor={modoSelecao && selecionado ? UI.orange : UI.muted}
      />
    </Pressable>
  );
}
