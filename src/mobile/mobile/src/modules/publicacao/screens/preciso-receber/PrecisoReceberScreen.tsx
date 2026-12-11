import { AppHeader } from '@/components/navigation/AppHeader';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CamposNecessidade } from '../../components/CamposNecessidade';
import { SeletorFotosPublicacao } from '../../components/SeletorFotosPublicacao';
import { TituloPublicacao } from '../../components/TituloPublicacao';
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

  const erros: Erros = { ...errosLocais, ...envio.camposApi };

  const pedirSaida = useSaidaComConfirmacao(
    formularioAlterado(formulario, inicial) ||
    envio.fotos.length > 0 ||
    envio.envioIncerto ||
    envio.publicacaoCriada,
    envio.bloqueado,
    envio.publicacaoCriada
      ? {
        titulo: 'Sair da publicação?',
        mensagem:
          'A publicação já foi criada. As fotos ainda não ' +
          'confirmadas poderão ficar pendentes. Você poderá ' +
          'consultar a publicação em Minhas publicações.',
      }
      : envio.envioIncerto
        ? {
          titulo: 'Sair da publicação?',
          mensagem:
            'Ainda não foi possível confirmar se a publicação ' +
            'foi criada. Consulte Minhas publicações antes de tentar novamente.',
        }
        : undefined,
  );

  function alterar<C extends keyof FormularioNecessidade>(
    campo: C,
    valor: FormularioNecessidade[C],
  ) {
    if (envio.formularioBloqueado) return;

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
    if (envio.bloqueado) return;

    // Recupera a publicação ou conclui o envio
    // das fotos pendentes antes de validar novamente.
    if (envio.envioIncerto || envio.publicacaoCriada) {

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
      <AppHeader onBack={pedirSaida} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <TituloPublicacao
              titulo="Preciso receber"
              subtitulo="Preencha os dados para publicar sua necessidade e ser encontrado por pessoas próximas."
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

                <View
                  pointerEvents={
                    envio.formularioBloqueado ? 'none' : 'auto'
                  }
                >
                  <CamposNecessidade
                    dados={dados}
                    formulario={formulario}
                    erros={erros}
                    alterar={alterar}
                    limparErro={(campo) => {
                      if (envio.formularioBloqueado) return;

                      setErrosLocais((atual) => {
                        const prox = { ...atual };
                        delete prox[campo];
                        return prox;
                      });

                      envio.limparCampoApi(campo);
                    }}
                  />
                </View>

                <View style={styles.aviso}>
                  <SeletorFotosPublicacao
                    fotos={envio.fotos}
                    onChange={envio.setFotos}
                    desabilitado={envio.fotosBloqueadas}
                    quantidadeExistentes={envio.fotosEnviadas}
                    onSelecionandoChange={envio.setSelecionando}
                  />
                </View>

                {mensagemErro ? (
                  <View style={styles.aviso}>
                    <AvisoPublicacao
                      tipo="alerta"
                      titulo={
                        envio.publicacaoCriada
                          ? 'Envio de fotos pendente'
                          : 'Não foi possível publicar'
                      }
                      texto={mensagemErro}
                    />
                  </View>
                ) : null}

                <View style={styles.acoes}>
                  <AppButton
                    title={
                      envio.enviando
                        ? envio.publicacaoCriada
                          ? `Enviando fotos (${envio.fotosEnviadas}/${envio.fotosEnviadas + envio.fotos.length})...`
                          : 'Publicando...'
                        : envio.publicacaoCriada
                          ? 'Tentar concluir envio das fotos'
                          : envio.envioIncerto
                            ? 'Verificar envio da publicação'
                            : 'Publicar pedido'
                    }
                    onPress={() => void publicar()}
                    disabled={envio.bloqueado}
                  />

                  {envio.publicacaoCriada && envio.erro ? (
                    <AppButton
                      title="Concluir com as fotos já salvas"
                      variant="outline"
                      disabled={envio.bloqueado || envio.fotoIncerta}
                      onPress={async () => {
                        const publicacao =
                          await envio.concluirSemPendentes();

                        if (publicacao) {
                          irParaConfirmacao(
                            publicacao,
                            dados.enderecos,
                          );
                        }
                      }}
                    />
                  ) : null}

                  <AppButton
                    title="Cancelar"
                    variant="outline"
                    onPress={pedirSaida}
                    disabled={envio.bloqueado}
                  />
                </View>

              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
