
import { router, useLocalSearchParams } from 'expo-router';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { obterDoacaoMock, registrarInicioDoacao } from '@/modules/doacoes/doacoes.mock';

import { styles } from './doacoes.styles';

export default function InicioDoacaoScreen() {
  const { sessao } = useSessao();
const usuarioId = sessao?.user.id;
  const { publicacaoId } = useLocalSearchParams<{
    publicacaoId?: string;
  }>();

  const doacao =
  typeof publicacaoId === 'string' && usuarioId
    ? obterDoacaoMock(publicacaoId, usuarioId)
    : null;

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/principal/explorar');
    }
  }

  function iniciarDoacao() {
    if (!doacao || !usuarioId) return;
    registrarInicioDoacao(usuarioId, doacao);

    router.push({
      pathname: '/doacao/[id]',
      params: {
        id: doacao.id,
        publicacaoId: doacao.publicacao.id,
      },
    });
  }

  if (!doacao) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.estadoVazio}>
          <Text style={styles.tituloTela}>
            Publicação não encontrada
          </Text>

          <Text style={styles.subtituloTela}>
            Não foi possível iniciar uma doação para esta
            publicação simulada.
          </Text>

          <AppButton
            title="Voltar para explorar"
            variant="outline"
            onPress={voltar}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={voltar}
            style={styles.botaoVoltar}
          >
            <Text style={styles.setaVoltar}>‹</Text>
          </Pressable>

          <Image
            source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Bem Próximo"
          />
        </View>

        <Text style={styles.tituloTela}>
          Iniciar doação
        </Text>

        <Text style={styles.subtituloTela}>
          Confirme seu interesse nesta oportunidade
          para acompanhar a negociação.
        </Text>

        <View style={styles.avisoMock}>
          <Text style={styles.avisoMockTexto}>
            Esta é uma simulação. Nenhuma doação real será
            registrada e nenhuma transação será iniciada.
          </Text>
        </View>

        <View style={styles.cartao}>
          <View style={styles.etiqueta}>
            <Text style={styles.etiquetaTexto}>
              {doacao.categoria}
            </Text>
          </View>

          <Text style={styles.tituloDoacao}>
            {doacao.publicacao.titulo}
          </Text>

          <Text style={styles.descricao}>
            {doacao.publicacao.descricao}
          </Text>

          <View style={styles.linhaDetalhe}>
            <Text style={styles.rotuloDetalhe}>
              Quantidade
            </Text>
            <Text style={styles.valorDetalhe}>
              {doacao.quantidade}
            </Text>
          </View>

          <View style={styles.linhaDetalhe}>
            <Text style={styles.rotuloDetalhe}>
              Localização
            </Text>
            <Text style={styles.valorDetalhe}>
              {doacao.publicacao.local}
            </Text>
          </View>

          <View style={styles.linhaDetalhe}>
            <Text style={styles.rotuloDetalhe}>
              Tipo
            </Text>
            <Text style={styles.valorDetalhe}>
              {doacao.publicacao.tipo === 'pedido'
                ? 'Pedido de doação'
                : 'Oferta de doação'}
            </Text>
          </View>
        </View>

        <View style={styles.cartao}>
          <Text style={styles.tituloSecao}>
            Como funciona?
          </Text>

          <Text style={styles.descricao}>
            1. Você manifesta interesse na publicação.
          </Text>

          <Text style={styles.descricao}>
            2. A negociação simulada é iniciada.
          </Text>

          <Text style={styles.descricao}>
            3. Você acompanha as etapas e combina a entrega.
          </Text>
        </View>

        <View style={styles.espacoBotoes}>
          <AppButton
            title="Iniciar doação simulada"
            onPress={iniciarDoacao}
          />

          <AppButton
            title="Voltar para explorar"
            variant="outline"
            onPress={voltar}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
