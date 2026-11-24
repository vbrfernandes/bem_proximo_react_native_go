import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CabecalhoPublicacao } from '../../components/CabecalhoPublicacao';
import { CampoTexto } from '../../components/CampoTexto';
import { ItensEditor } from '../../components/ItensEditor';
import { SeletorEndereco } from '../../components/SeletorEndereco';
import { useDadosPublicacao } from '../../hooks/useDadosPublicacao';
import { useEnvioPublicacao } from '../../hooks/useEnvioPublicacao';
import { useSaidaComConfirmacao } from '../../hooks/useSaidaComConfirmacao';
import { irParaConfirmacao } from '../../navegacao';
import {
  itensParaApi,
  itemVazio,
  LIMITES,
  semEspacosExtras,
  temErros,
  validarDescricao,
  validarItens,
  validarTitulo,
  type Erros,
  type RascunhoItem,
} from '../../utils/publicacao';
import { styles } from '../formulario-publicacao.styles';

/**
 * Tela 21 — Quero doar (UI-C02 #182, integrada na INT-04 #222, RF-05).
 * Título, descrição, itens livres com condição opcional e endereço de
 * retirada opcional. Publicar grava de verdade (POST /publicacoes).
 */
export default function OfertaScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const dados = useDadosPublicacao();
  const envio = useEnvioPublicacao();

  const [itensIniciais] = useState(() => [itemVazio(categoria ?? null)]);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [itens, setItens] = useState<RascunhoItem[]>(itensIniciais);
  const [enderecoId, setEnderecoId] = useState<string | null>(null);
  const [errosLocais, setErrosLocais] = useState<Erros>({});

  // Categoria vinda da tela 19 que não existe no catálogo é descartada.
  useEffect(() => {
    if (dados.carregando) return;
    const validas = new Set(dados.categorias.map((c) => c.id));
    setItens((atual) =>
      atual.some((item) => item.categoriaId && !validas.has(item.categoriaId))
        ? atual.map((item) =>
            item.categoriaId && !validas.has(item.categoriaId) ? { ...item, categoriaId: null } : item,
          )
        : atual,
    );
  }, [dados.carregando, dados.categorias]);

  const alterado = useMemo(
    () => titulo !== '' || descricao !== '' || enderecoId !== null || itens !== itensIniciais,
    [titulo, descricao, enderecoId, itens, itensIniciais],
  );
  const pedirSaida = useSaidaComConfirmacao(alterado, envio.enviando);
  const erros: Erros = { ...errosLocais, ...envio.camposApi };

  function limparErro(campo: string) {
    setErrosLocais((atual) => {
      if (!atual[campo]) return atual;
      const proximo = { ...atual };
      delete proximo[campo];
      return proximo;
    });
    envio.limparCampoApi(campo);
  }

  async function publicar() {
    if (envio.enviando) return;
    // Envio anterior sem resposta: recupera ele antes de validar o formulário.
    if (envio.envioIncerto) {
      setErrosLocais({});
      const recuperada = await envio.repetirEnvioIncerto();
      if (recuperada) irParaConfirmacao(recuperada, dados.enderecos);
      return;
    }
    const novosErros: Erros = validarItens(itens, new Set(dados.categorias.map((c) => c.id)));
    const erroTitulo = validarTitulo(titulo);
    if (erroTitulo) novosErros.titulo = erroTitulo;
    const erroDescricao = validarDescricao(descricao);
    if (erroDescricao) novosErros.descricao = erroDescricao;
    if (enderecoId !== null && !dados.enderecos.some((e) => e.id === enderecoId)) {
      novosErros.endereco_id = 'Este endereço não está mais disponível. Escolha outro.';
    }
    setErrosLocais(novosErros);
    if (temErros(novosErros)) return;

    const publicacao = await envio.enviar({
      tipo: 'OFERTA',
      titulo: semEspacosExtras(titulo),
      descricao: descricao.trim(),
      endereco_id: enderecoId,
      itens: itensParaApi(itens, (item) => (item.condicao ? { condicao: item.condicao } : {})),
    });
    if (publicacao) irParaConfirmacao(publicacao, dados.enderecos);
  }

  const mensagemErro = envio.erro ?? (temErros(erros) ? 'Revise os campos destacados.' : null);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <CabecalhoPublicacao
              titulo="Quero doar"
              subtitulo="Informe o que você pode doar e, se quiser, onde a pessoa pode retirar."
              onVoltar={pedirSaida}
            />

            {dados.carregando ? (
              <ActivityIndicator size="large" color={UI.teal} style={styles.carregando} />
            ) : dados.erroCategorias ? (
              <View style={styles.campos}>
                <AvisoPublicacao tipo="alerta" titulo="Não foi possível abrir o formulário" texto={dados.erroCategorias} />
                <AppButton title="Tentar de novo" onPress={() => void dados.recarregar()} />
              </View>
            ) : (
              <>
                <View style={styles.campos}>
                  <CampoTexto
                    rotulo="Título da oferta"
                    icone={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                    placeholder="Ex.: Doação de roupas infantis"
                    valor={titulo}
                    onChangeText={(valor) => {
                      setTitulo(valor);
                      limparErro('titulo');
                    }}
                    maxLength={LIMITES.tituloMax}
                    erro={erros.titulo}
                  />

                  <CampoTexto
                    rotulo="Descrição"
                    icone={{ ios: 'text.bubble', android: 'chat_bubble_outline', web: 'chat_bubble_outline' }}
                    placeholder="Conte o estado dos itens, como e quando a pessoa pode retirar."
                    valor={descricao}
                    onChangeText={(valor) => {
                      setDescricao(valor);
                      limparErro('descricao');
                    }}
                    maxLength={LIMITES.descricaoMax}
                    multilinha
                    mostrarContador
                    erro={erros.descricao}
                  />

                  <ItensEditor
                    titulo="Itens para doar"
                    itens={itens}
                    onChange={setItens}
                    categorias={dados.categorias}
                    erros={erros}
                    onLimparErro={limparErro}
                    comCondicao
                  />

                  <SeletorEndereco
                    rotulo="Local de retirada (opcional)"
                    enderecos={dados.enderecos}
                    erroCarregamento={dados.erroEnderecos}
                    selecionado={enderecoId}
                    onSelecionar={(valor) => {
                      setEnderecoId(valor);
                      limparErro('endereco_id');
                    }}
                    erro={erros.endereco_id}
                  />
                </View>

                {mensagemErro ? (
                  <View style={styles.aviso}>
                    <AvisoPublicacao tipo="alerta" titulo="Não foi possível publicar" texto={mensagemErro} />
                  </View>
                ) : null}

                <View style={styles.acoes}>
                  <AppButton
                    title={envio.enviando ? 'Publicando...' : 'Publicar oferta'}
                    onPress={() => void publicar()}
                    disabled={envio.enviando}
                  />
                  <AppButton title="Cancelar" variant="outline" onPress={pedirSaida} disabled={envio.enviando} />
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
