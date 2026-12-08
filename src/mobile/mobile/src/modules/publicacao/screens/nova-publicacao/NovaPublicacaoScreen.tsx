import { AppHeader } from '@/components/navigation/AppHeader';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';

import type { CategoriaPublicacao } from '@/types/api';
import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CategoriaGrid } from '../../components/CategoriaGrid';
import { TipoPublicacaoCard } from '../../components/TipoPublicacaoCard';
import { TituloPublicacao } from '../../components/TituloPublicacao';
import { abrirFormulario, sairDoFluxo } from '../../navegacao';
import { listarCategorias } from '../../services/publicacoes';
import type { TipoPublicacao } from '../../tipos';
import { styles } from './nova-publicacao.styles';

/**
 * Tela 19 — Nova publicação (UI-C01 #181, integrada na INT-04 #222).
 * Escolhe o tipo e, opcionalmente, a categoria (fixa, vinda da API), que já
 * chega marcada no formulário de necessidade, oferta ou campanha.
 */
export default function NovaPublicacaoScreen() {
  const [tipo, setTipo] = useState<TipoPublicacao>('necessidade');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [categorias, setCategorias] = useState<CategoriaPublicacao[]>([]);
  const [semCategorias, setSemCategorias] = useState(false);

  // A categoria aqui é só um atalho: se não carregar, escolhe no formulário.
  useEffect(() => {
    let ativo = true;
    listarCategorias()
      .then((lista) => ativo && setCategorias(lista))
      .catch(() => ativo && setSemCategorias(true));
    return () => {
      ativo = false;
    };
  }, []);

  function continuar() {
    abrirFormulario(tipo, categoria);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader onBack={sairDoFluxo} />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <TituloPublicacao
            titulo="Nova publicação"
            subtitulo="Escolha como deseja publicar seu pedido de ajuda."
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
          <Text style={styles.secaoTexto}>
            {semCategorias
              ? 'Não foi possível carregar as categorias agora. Você escolhe no formulário.'
              : 'Opcional: você também pode escolher no formulário.'}
          </Text>
          <CategoriaGrid
            categorias={categorias}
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
