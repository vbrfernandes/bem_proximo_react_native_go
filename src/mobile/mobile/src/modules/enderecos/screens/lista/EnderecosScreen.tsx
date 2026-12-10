import { AppHeader } from '@/components/navigation/AppHeader';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { AvisoPerfil } from '@/modules/perfil/components/AvisoPerfil';
import { UI } from '@/styles/tokens';
import type { EnderecoUsuario } from '@/types/api';

import { EnderecoCard } from '../../components/EnderecoCard';
import { TituloTela } from '../../components/TituloTela';
import {
  consumirAviso,
  EnderecosServiceError,
  listarEnderecos,
  selecionarEnderecoParaPublicacao,
  useEnderecoSelecionado,
} from '../../services/enderecos';
import { styles } from '../enderecos.styles';

/**
 * UI-F01 (#192) — Meus endereços.
 * Com ?selecionar=publicacao vira a tela de escolha usada pelo fluxo C:
 * tocar num endereço guarda a escolha e volta para a publicação.
 * Os endereços vêm da API (#227, docs/15 seção 6.5).
 */
export default function EnderecosScreen() {
  const { selecionar } = useLocalSearchParams<{ selecionar?: string }>();
  const modoSelecao = selecionar === 'publicacao';

  const [enderecos, setEnderecos] = useState<EnderecoUsuario[] | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const selecionado = useEnderecoSelecionado();
  const requisicaoAtual = useRef(0);

  const carregar = useCallback(async () => {
    const requisicao = ++requisicaoAtual.current;
    setCarregando(true);
    setErro(null);
    try {
      const lista = await listarEnderecos();
      if (requisicao !== requisicaoAtual.current) return;
      // O serviço já devolve o endereço principal no topo.
      setEnderecos(lista);
    } catch (e) {
      if (requisicao !== requisicaoAtual.current) return;
      setErro(
        e instanceof EnderecosServiceError
          ? e.message
          : 'Não foi possível carregar seus endereços.',
      );
    } finally {
      if (requisicao === requisicaoAtual.current) setCarregando(false);
    }
  }, []);

  // Recarrega sempre que a tela volta ao foco (por exemplo, depois de salvar).
  useFocusEffect(
    useCallback(() => {
      const mensagem = consumirAviso();
      if (mensagem) setAviso(mensagem);
      void carregar();
    }, [carregar]),
  );

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/perfil');
  }

  function aoTocar(endereco: EnderecoUsuario) {
    if (modoSelecao) {
      selecionarEnderecoParaPublicacao(endereco);
      voltar();
      return;
    }
    router.push({ pathname: '/conta/enderecos/formulario', params: { id: endereco.id } });
  }

  function adicionar() {
    setAviso(null);
    router.push('/conta/enderecos/formulario');
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader onBack={voltar} backLabel={modoSelecao? 'Voltar para a publicação':'Voltar ao perfil'} />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <TituloTela
            titulo={modoSelecao? 'Escolher endereço':'Meus endereços'}
            subtitulo={
              modoSelecao
                ? 'Toque no endereço que será usado na publicação.'
                :'Gerencie os endereços usados nas suas doações e pedidos.'
            }
          />

          {(aviso || erro) && (
            <View style={styles.avisos}>
              {aviso && (
                <AvisoPerfil tipo="sucesso" mensagem={aviso} onFechar={() => setAviso(null)} />
              )}
              {erro && <AvisoPerfil tipo="erro" mensagem={erro} />}
            </View>
          )}

          {carregando && !enderecos ? (
            <View style={styles.carregando}>
              <ActivityIndicator size="large" color={UI.teal} accessibilityLabel="Carregando endereços" />
            </View>
          ) : erro && !enderecos ? (
            <AppButton title="Tentar novamente" variant="outline" onPress={() => void carregar()} />
          ) : enderecos && enderecos.length === 0 ? (
            <View style={styles.vazio}>
              <SymbolView
                name={{ ios: 'mappin.slash', android: 'location_off', web: 'location_off' }}
                size={36}
                tintColor={UI.muted}
              />
              <Text style={styles.vazioTitulo}>Nenhum endereço cadastrado</Text>
              <Text style={styles.vazioTexto}>
                Adicione um endereço para usar nas suas publicações.
              </Text>
            </View>
          ) : (
            <View style={styles.lista}>
              {enderecos?.map((endereco) => (
                <EnderecoCard
                  key={endereco.id}
                  endereco={endereco}
                  principal={endereco.principal}
                  selecionado={selecionado?.id === endereco.id}
                  modoSelecao={modoSelecao}
                  onPress={() => aoTocar(endereco)}
                />
              ))}
            </View>
          )}

          {!modoSelecao && enderecos && enderecos.length > 0 && (
            <Text style={styles.dica}>Toque em um endereço para editar.</Text>
          )}

          {/* Só depois de carregar: evita salvar antes de saber de quem é a lista. */}
          {enderecos && (
            <View style={styles.actions}>
              <AppButton
                title="Adicionar endereço"
                variant={modoSelecao ? 'outline' : 'primary'}
                onPress={adicionar}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
