import { Modal, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';

import { styles } from './ConfirmarDescarteModal.styles';

type ConfirmarDescarteModalProps = {
  visivel: boolean;
  /** Texto do aviso; o padrão fala do perfil. */
  descricao?: string;
  onDescartar: () => void;
  onContinuar: () => void;
};

/** Confirmação ao cancelar a edição com alterações não salvas. */
export function ConfirmarDescarteModal({
  visivel,
  descricao = 'As alterações feitas no perfil ainda não foram salvas e serão perdidas.',
  onDescartar,
  onContinuar,
}: ConfirmarDescarteModalProps) {
  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={onContinuar}>
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            Descartar alterações?
          </Text>
          <Text style={styles.description}>{descricao}</Text>

          {/* A ação segura fica em destaque; o AppButton ainda não tem variante destrutiva. */}
          <AppButton title="Continuar editando" onPress={onContinuar} />
          <AppButton title="Descartar alterações" variant="outline" onPress={onDescartar} />
        </View>
      </View>
    </Modal>
  );
}
