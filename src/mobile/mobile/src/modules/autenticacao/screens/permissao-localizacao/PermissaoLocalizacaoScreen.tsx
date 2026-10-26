
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';

import {
  ScrollView,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { styles } from './permissao-localizacao.styles';

type EstadoLocalizacao =
  | 'inicial'
  | 'pendente-integracao'
  | 'ignorada';

export default function PermissaoLocalizacaoScreen() {
  const [estado, setEstado] =
    useState<EstadoLocalizacao>('inicial');

  function permitirLocalizacao() {
    // TODO: integrar a solicitação de permissão
    // usando o serviço de localização do aplicativo.
    //
    // Nenhuma permissão é solicitada nesta versão.
    // Nenhuma coordenada é coletada.

    setEstado('pendente-integracao');
  }

  function continuarSemLocalizacao() {
    // A localização é opcional.
    // TODO: conectar ao fluxo principal quando
    // a rota de destino estiver disponível.
    //
    // A escolha é apenas local nesta etapa.

    setEstado('ignorada');
  }

  const mensagemFeedback =
    estado === 'pendente-integracao'
      ? 'A solicitação de localização ainda não está integrada. Nenhuma permissão foi solicitada.'
      : estado === 'ignorada'
        ? 'Você escolheu continuar sem compartilhar sua localização. A navegação para a próxima etapa será integrada posteriormente.'
        : null;

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Conteúdo principal */}
          <View style={styles.main}>

            {/* Ícone de localização */}
            <View style={styles.iconCircle}>
              <SymbolView
                name={{
                  ios: 'mappin',
                  android: 'location_on',
                  web: 'location_on',
                }}
                size={55}
                tintColor={UI.teal}
              />
            </View>

            {/* Título */}
            <Text style={styles.title}>
              Encontre doações{'\n'}perto de você
            </Text>

            {/* Explicação */}
            <Text style={styles.description}>
              Usamos sua localização apenas para
              mostrar necessidades, ofertas e
              campanhas próximas. O uso é opcional
              e depende da sua autorização.
            </Text>

            {/* Informação de privacidade */}
            <View style={styles.informationCard}>
              <SymbolView
                name={{
                  ios: 'shield',
                  android: 'shield',
                  web: 'shield',
                }}
                size={30}
                tintColor={UI.teal}
              />

              <View style={styles.informationContent}>
                <Text style={styles.informationTitle}>
                  Você no controle
                </Text>

                <Text style={styles.informationDescription}>
                  Dá para desativar a localização
                  quando quiser, em Privacidade.
                </Text>
              </View>
            </View>

            {/* Retorno das ações nesta etapa */}
            {mensagemFeedback ? (
              <View
                style={styles.feedbackCard}
                accessibilityLiveRegion="polite"
              >
                <Text style={styles.feedbackText}>
                  {mensagemFeedback}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Botões inferiores */}
          <View style={styles.footer}>
            <AppButton
              title="Permitir localização"
              onPress={permitirLocalizacao}
            />

            <AppButton
              title="Agora não"
              variant="outline"
              onPress={continuarSemLocalizacao}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}