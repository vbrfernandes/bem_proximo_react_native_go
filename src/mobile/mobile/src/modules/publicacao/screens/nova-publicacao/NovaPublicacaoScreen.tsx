import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CabecalhoPublicacao } from '../../components/CabecalhoPublicacao';
import { CategoriaGrid } from '../../components/CategoriaGrid';
import { TipoPublicacaoCard } from '../../components/TipoPublicacaoCard';
import { categoriasMock } from '../../mocks/catalogo';
import { abrirFormularioIndisponivel, sairDoFluxo } from '../../navegacao';
import type { TipoPublicacao } from '../../tipos';
import { styles } from './nova-publicacao.styles';

/**
 * Tela 19 — Nova publicação (UI-C01, #181).
 * Escolhe o tipo e, opcionalmente, a categoria, que já chega marcada no formulário.
 * Só "Preciso receber" tem formulário nesta issue; os outros mostram um aviso.
 */
export default function NovaPublicacaoScreen() {
  const [tipo, setTipo] = useState<TipoPublicacao>('necessidade');
  const [categoria, setCategoria] = useState<string | null>(null);

  function continuar() {
    if (tipo !== 'necessidade') {
      abrirFormularioIndisponivel(tipo);
      return;
    }
    router.push({
      pathname: '/publicar/necessidade',
      params: categoria ? { categoria } : {},
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <CabecalhoPublicacao
            titulo="Nova publicação"
            subtitulo="Escolha como deseja publicar seu pedido de ajuda."
            onVoltar={sairDoFluxo}
          />

          <View style={styles.tipos} accessibilityRole="radiogroup" accessibilityLabel="Tipo de publicação">
            <TipoPublicacaoCard
              titulo="Preciso receber"
              descricao="Publicar necessidade"
              explicacao="Peça itens de que você ou sua família precisam."
              icone={{ ios: 'person.2', android: 'group', web: 'group' }}
              selecionado={tipo === 'necessidade'}
              onPress={() => setTipo('necessidade')}
            />
            <TipoPublicacaoCard
              titulo="Quero doar"
              descricao="Publicar oferta"
              explicacao="Ofereça itens que você pode doar para alguém próximo."
              icone={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
              selecionado={tipo === 'oferta'}
              onPress={() => setTipo('oferta')}
            />
            <TipoPublicacaoCard
              titulo="Criar campanha"
              descricao="Arrecadação com itens e prazo"
              explicacao="Reúna doações de vários itens até uma data final."
              icone={{ ios: 'heart', android: 'favorite', web: 'favorite' }}
              selecionado={tipo === 'campanha'}
              onPress={() => setTipo('campanha')}
              selo="Novo"
            />
          </View>

          <Text style={styles.secaoTitulo} accessibilityRole="header">
            Categorias
          </Text>
          <Text style={styles.secaoTexto}>Opcional: você também pode escolher no formulário.</Text>
          <CategoriaGrid
            categorias={categoriasMock}
            selecionada={categoria}
            onAlternar={(id) => setCategoria((atual) => (atual === id ? null : id))}
          />

          <View style={styles.aviso}>
            <AvisoPublicacao
              titulo="Seu pedido poderá aparecer no mapa"
              texto="É opcional: se você escolher um endereço no formulário, pessoas próximas poderão encontrar sua publicação. Só o bairro e a cidade ficam visíveis."
            />
          </View>

          <View style={styles.acoes}>
            <AppButton title="Continuar" onPress={continuar} />
            <AppButton title="Cancelar" variant="outline" onPress={sairDoFluxo} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
