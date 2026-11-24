import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CabecalhoPublicacao } from '../../components/CabecalhoPublicacao';
import { CampoSelecao } from '../../components/CampoSelecao';
import { CampoTexto } from '../../components/CampoTexto';
import { ItensEditor } from '../../components/ItensEditor';
import { SeletorEndereco } from '../../components/SeletorEndereco';
import { useDadosPublicacao } from '../../hooks/useDadosPublicacao';
import { useEnvioPublicacao } from '../../hooks/useEnvioPublicacao';
import { useSaidaComConfirmacao } from '../../hooks/useSaidaComConfirmacao';
import { irParaConfirmacao } from '../../navegacao';
import {
  dataParaIso,
  hojeIso,
  itensParaApi,
  itemVazio,
  LIMITES,
  mascaraData,
  semEspacosExtras,
  temErros,
  validarDescricao,
  validarItens,
  validarTitulo,
  type Erros,
  type RascunhoItem,
} from '../../utils/publicacao';
import { styles } from '../formulario-publicacao.styles';

/** Formas de entrega oferecidas na tela; a API grava o texto escolhido. */
const FORMAS_ENTREGA = [
  { valor: 'Retirada no ponto de coleta', rotulo: 'Retirada no ponto de coleta' },
  { valor: 'Entrega combinada com o responsável', rotulo: 'Entrega combinada com o responsável' },
];

const DIAS_MAXIMOS = 366;

/**
 * Tela 22 — Criar campanha (UI-C03 #183, integrada na INT-04 #222, RF-06).
 * Título, descrição, período, itens livres, forma de entrega e local de coleta
 * opcional. Publicar grava de verdade (POST /publicacoes).
 */
export default function CampanhaScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const dados = useDadosPublicacao();
  const envio = useEnvioPublicacao();

  const [itensIniciais] = useState(() => [itemVazio(categoria ?? null)]);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [itens, setItens] = useState<RascunhoItem[]>(itensIniciais);
  const [formaEntrega, setFormaEntrega] = useState<string | null>(null);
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
    () =>
      titulo !== '' ||
      descricao !== '' ||
      inicio !== '' ||
      fim !== '' ||
      formaEntrega !== null ||
      enderecoId !== null ||
      itens !== itensIniciais,
    [titulo, descricao, inicio, fim, formaEntrega, enderecoId, itens, itensIniciais],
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

  function validarPeriodo(novosErros: Erros): { inicioIso: string; fimIso: string } | null {
    const inicioIso = dataParaIso(inicio);
    const fimIso = dataParaIso(fim);
    if (!inicioIso) novosErros.inicio = 'Use uma data válida (DD/MM/AAAA).';
    if (!fimIso) novosErros.fim = 'Use uma data válida (DD/MM/AAAA).';
    if (!inicioIso || !fimIso) return null;

    // Comparar AAAA-MM-DD como texto equivale a comparar as datas.
    if (fimIso < inicioIso) novosErros.fim = 'A data final deve ser igual ou depois da inicial.';
    else if (fimIso < hojeIso()) novosErros.fim = 'A campanha não pode terminar no passado.';
    else {
      const dias = (Date.parse(fimIso) - Date.parse(inicioIso)) / 86_400_000;
      if (dias > DIAS_MAXIMOS) novosErros.fim = `A campanha pode durar no máximo ${DIAS_MAXIMOS} dias.`;
    }
    return { inicioIso, fimIso };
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
    const periodo = validarPeriodo(novosErros);
    if (!formaEntrega) novosErros.forma_entrega = 'Escolha a forma de entrega.';
    if (enderecoId !== null && !dados.enderecos.some((e) => e.id === enderecoId)) {
      novosErros.endereco_id = 'Este endereço não está mais disponível. Escolha outro.';
    }
    setErrosLocais(novosErros);
    if (temErros(novosErros) || !periodo || !formaEntrega) return;

    const publicacao = await envio.enviar({
      tipo: 'CAMPANHA',
      titulo: semEspacosExtras(titulo),
      descricao: descricao.trim(),
      endereco_id: enderecoId,
      inicio: periodo.inicioIso,
      fim: periodo.fimIso,
      forma_entrega: formaEntrega,
      itens: itensParaApi(itens),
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
              titulo="Criar campanha"
              subtitulo="Reúna doações de vários itens até uma data final."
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
                    rotulo="Título da campanha"
                    icone={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                    placeholder="Ex.: Campanha do agasalho"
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
                    placeholder="Explique o objetivo da campanha e para quem vão as doações."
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

                  <View style={styles.linha}>
                    <View style={styles.coluna}>
                      <CampoTexto
                        rotulo="Início"
                        icone={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }}
                        placeholder="DD/MM/AAAA"
                        valor={inicio}
                        onChangeText={(valor) => {
                          setInicio(mascaraData(valor));
                          limparErro('inicio');
                        }}
                        teclado="number-pad"
                        maxLength={10}
                        compacto
                        erro={erros.inicio}
                      />
                    </View>
                    <View style={styles.coluna}>
                      <CampoTexto
                        rotulo="Fim"
                        icone={{ ios: 'calendar', android: 'event', web: 'event' }}
                        placeholder="DD/MM/AAAA"
                        valor={fim}
                        onChangeText={(valor) => {
                          setFim(mascaraData(valor));
                          limparErro('fim');
                        }}
                        teclado="number-pad"
                        maxLength={10}
                        compacto
                        erro={erros.fim}
                      />
                    </View>
                  </View>

                  <ItensEditor
                    titulo="Itens necessários"
                    itens={itens}
                    onChange={setItens}
                    categorias={dados.categorias}
                    erros={erros}
                    onLimparErro={limparErro}
                  />

                  <CampoSelecao
                    rotulo="Forma de entrega"
                    icone={{ ios: 'shippingbox', android: 'local_shipping', web: 'local_shipping' }}
                    placeholder="Selecione"
                    opcoes={FORMAS_ENTREGA}
                    selecionado={formaEntrega}
                    onSelecionar={(valor) => {
                      setFormaEntrega(valor);
                      limparErro('forma_entrega');
                    }}
                    erro={erros.forma_entrega}
                  />

                  <SeletorEndereco
                    rotulo="Local de coleta (opcional)"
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
                    title={envio.enviando ? 'Publicando...' : 'Publicar campanha'}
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
