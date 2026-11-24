import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import {
  oportunidadesDestaqueMock,
  type TipoOportunidade,
} from '@/mocks/oportunidades';
import { obterPerfil } from '@/modules/perfil/services/perfil';
import { UI, spacing } from '@/styles/tokens';

import { styles } from './inicio-principal.styles';

type Filtro = 'todas' | TipoOportunidade;

const filtros: { valor: Filtro; rotulo: string }[] = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'necessidade', rotulo: 'Pedidos' },
  { valor: 'oferta', rotulo: 'Ofertas' },
  { valor: 'campanha', rotulo: 'Campanhas' },
];

/**
 * UI-00: início do usuário. O conteúdo de oportunidades é demonstrativo;
 * a listagem e seus detalhes serão integrados nas issues do fluxo B.
 */
export default function InicioPrincipalScreen() {
  const [primeiroNome, setPrimeiroNome] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todas');

  // Reaproveita o serviço atual de perfil (ainda mockado).
  // Ao voltar do perfil, recupera eventuais edições feitas na mesma sessão.
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      void obterPerfil()
        .then((perfil) => {
          if (!ativo) return;
          const nomeCompleto =
            perfil.tipo_conta === 'CPF'
              ? perfil.dados_cpf.nome_completo
              : perfil.dados_cnpj.nome_fantasia;
          setPrimeiroNome(nomeCompleto.trim().split(/\s+/)[0] || null);
        })
        .catch(() => {
          if (ativo) setPrimeiroNome(null);
        });
      return () => {
        ativo = false;
      };
    }, []),
  );

  const oportunidades =
    filtro === 'todas'
      ? oportunidadesDestaqueMock
      : oportunidadesDestaqueMock.filter((item) => item.tipo === filtro);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.brandRow}>
            <Image
              source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Bem Próximo"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir meu perfil"
              onPress={() => router.navigate('/principal/perfil')}
              style={({ pressed }) => [
                styles.perfilAtalho,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView
                name={{ ios: 'person.fill', android: 'person', web: 'person' }}
                size={23}
                tintColor={UI.teal}
              />
            </Pressable>
          </View>

          <View style={styles.introducao}>
            <Text style={styles.boasVindas}>
              {primeiroNome ? 'Olá, ' + primeiroNome + '!' : 'Olá!'}
            </Text>
            <Text style={styles.titulo} accessibilityRole="header">
              O bem começa por perto.
            </Text>
            <Text style={styles.subtitulo}>
              Encontre quem precisa de ajuda e descubra oportunidades de doação.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buscar oportunidades"
            onPress={() => router.navigate('/principal/explorar')}
            style={({ pressed }) => [
              styles.busca,
              pressed && styles.pressed,
            ]}
          >
            <SymbolView
              name={{
                ios: 'magnifyingglass',
                android: 'search',
                web: 'search',
              }}
              tintColor={UI.teal}
              size={22}
            />
            <Text style={styles.buscaTexto}>Buscar itens, doações ou campanhas</Text>
          </Pressable>

          <View style={styles.atalhos}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Explorar oportunidades"
              onPress={() => router.navigate('/principal/explorar')}
              style={({ pressed }) => [
                styles.atalho,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.atalhoIcone}>
                <SymbolView
                  name={{
                    ios: 'heart.fill',
                    android: 'favorite',
                    web: 'favorite',
                  }}
                  tintColor={UI.teal}
                  size={24}
                />
              </View>
              <Text style={styles.atalhoTitulo}>Quero ajudar</Text>
              <Text style={styles.atalhoDescricao}>Explorar oportunidades</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver oportunidades no mapa"
              onPress={() => router.navigate('/principal/mapa')}
              style={({ pressed }) => [
                styles.atalho,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.atalhoIcone}>
                <SymbolView
                  name={{ ios: 'map.fill', android: 'map', web: 'map' }}
                  tintColor={UI.teal}
                  size={24}
                />
              </View>
              <Text style={styles.atalhoTitulo}>Perto de mim</Text>
              <Text style={styles.atalhoDescricao}>Abrir o mapa</Text>
            </Pressable>
          </View>

          {/* Fluxo C · Publicar (tela 19), como o botão "Doar ou receber" do protótipo. */}
          <View style={styles.publicar}>
            <AppButton title="Doar ou receber" onPress={() => router.push('/publicar')} />
          </View>

          <View style={styles.secaoCabecalho}>
            <Text style={styles.secaoTitulo} accessibilityRole="header">
              Oportunidades em destaque
            </Text>
            <Text style={styles.secaoDescricao}>
              Veja exemplos de pedidos, ofertas e campanhas.
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtros}
            accessibilityLabel="Filtrar oportunidades de demonstração"
          >
            {filtros.map((opcao) => {
              const selecionado = filtro === opcao.valor;
              return (
                <Pressable
                  key={opcao.valor}
                  accessibilityRole="button"
                  accessibilityLabel={'Filtrar: ' + opcao.rotulo}
                  accessibilityState={{ selected: selecionado }}
                  onPress={() => setFiltro(opcao.valor)}
                  style={({ pressed }) => [
                    styles.filtro,
                    selecionado && styles.filtroAtivo,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.filtroTexto,
                      selecionado && styles.filtroTextoAtivo,
                    ]}
                  >
                    {opcao.rotulo}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.lista}>
            {oportunidades.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardCabecalho}>
                  <View style={styles.categoria}>
                    <Text style={styles.categoriaIcone}>{item.icone}</Text>
                    <Text style={styles.categoriaTexto}>{item.categoria}</Text>
                  </View>
                  <View style={styles.tipoMarcador}>
                    <Text style={styles.tipoTexto}>{item.tipoLabel}</Text>
                  </View>
                </View>

                <Text style={styles.cardTitulo}>{item.titulo}</Text>
                <Text style={styles.cardDescricao}>{item.descricao}</Text>

                <View style={styles.cardRodape}>
                  <SymbolView
                    name={{
                      ios: 'mappin',
                      android: 'location_on',
                      web: 'location_on',
                    }}
                    tintColor={UI.muted}
                    size={17}
                  />
                  <Text style={styles.cardLocal} numberOfLines={2}>
                    {item.local}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.aviso}>
            <Text style={styles.avisoTitulo}>Conteúdo de demonstração</Text>
            <Text style={styles.avisoTexto}>
              Estes exemplos não são doações reais. A pesquisa e os detalhes
              serão integrados nas próximas etapas.
            </Text>
          </View>

          <View style={styles.acaoFinal}>
            <AppButton
              title="Explorar oportunidades"
              onPress={() => router.navigate('/principal/explorar')}
            />
            <View style={{ marginTop: spacing.md }}>
              <AppButton
                title="Criar campanha"
                variant="outline"
                onPress={() => router.navigate('/publicacao/campanha')}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
