import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CabecalhoPublicacao } from '../../components/CabecalhoPublicacao';
import { useDadosPublicacao } from '../../hooks/useDadosPublicacao';
import { useEnvioPublicacao } from '../../hooks/useEnvioPublicacao';
import { useSaidaComConfirmacao } from '../../hooks/useSaidaComConfirmacao';
import { irParaConfirmacao } from '../../navegacao';
import {
  CAMPO_API,
  criarFormularioNecessidade,
  formularioAlterado,
  montarNecessidade,
  validarNecessidade,
  type FormularioNecessidade,
} from '../../utils/necessidade';
import {
  temErros,
  type Erros,
} from '../../utils/publicacao';
import { styles } from './preciso-receber.styles';
import { CamposNecessidade } from '../../components/CamposNecessidade';

/**
 * Tela 20 — Preciso receber (UI-C01 #181, integrada na INT-04 #222, RF-04).
 * Categorias e endereços vêm da API; o item é digitado. Publicar grava de
 * verdade (POST /publicacoes) e leva à confirmação.
 */
export default function PrecisoReceberScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const dados = useDadosPublicacao();
  const envio = useEnvioPublicacao();

  const inicial = useMemo(() => criarFormularioNecessidade(categoria ?? null), [categoria]);
  const [formulario, setFormulario] = useState<FormularioNecessidade>(inicial);
  const [errosLocais, setErrosLocais] = useState<Erros>({});

  // Categoria vinda da tela 19 que não existe no catálogo é descartada.
  useEffect(() => {
    if (dados.carregando || !formulario.categoriaId) return;
    if (!dados.categorias.some((c) => c.id === formulario.categoriaId)) {
      setFormulario((atual) => ({ ...atual, categoriaId: null }));
    }
  }, [dados.carregando, dados.categorias, formulario.categoriaId]);

  const erros: Erros = { ...errosLocais, ...envio.camposApi };
  const pedirSaida = useSaidaComConfirmacao(formularioAlterado(formulario, inicial), envio.enviando);

  function alterar<C extends keyof FormularioNecessidade>(campo: C, valor: FormularioNecessidade[C]) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
    const chave = CAMPO_API[campo];
    setErrosLocais((atual) => {
      if (!atual[chave]) return atual;
      const proximo = { ...atual };
      delete proximo[chave];
      return proximo;
    });
    envio.limparCampoApi(chave);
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
    const novosErros = validarNecessidade(
      formulario,
      new Set(dados.categorias.map((c) => c.id)),
      new Set(dados.enderecos.map((e) => e.id)),
    );
    setErrosLocais(novosErros);
    if (temErros(novosErros)) return;

    const publicacao = await envio.enviar(montarNecessidade(formulario));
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
              titulo="Preciso receber"
              subtitulo="Preencha os dados para publicar sua necessidade e ser encontrado por pessoas próximas."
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
                <CamposNecessidade
                  dados={dados}
                  formulario={formulario}
                  erros={erros}
                  alterar={alterar}
                />

                {mensagemErro ? (
                  <View style={styles.aviso}>
                    <AvisoPublicacao tipo="alerta" titulo="Não foi possível publicar" texto={mensagemErro} />
                  </View>
                ) : null}

                <View style={styles.acoes}>
                  <AppButton
                    title={envio.enviando ? 'Publicando...' : 'Publicar pedido'}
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
