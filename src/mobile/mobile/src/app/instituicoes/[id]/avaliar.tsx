import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { CampoFeedback, estilosFeedback, FormularioFeedback } from '@/components/ui/FormularioFeedback';
import { Avatar } from '@/modules/mensagens/components/Avatar';
import { obterPerfilPublicoInstituicao, type PerfilPublicoInstituicao } from '@/modules/instituicoes/service';
import { UI, spacing } from '@/styles/tokens';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { avaliar, useContextoAvaliacao, useEnvioFeedback } from '@/modules/feedback/service';
import { rotuloTipoInstituicao } from '@/modules/instituicoes/rotulos';

import { AvaliacaoEnviada } from '@/modules/feedback/AvaliacaoEnviada';

const opcoesFeedback = ['Atendimento cordial', 'Informações claras', 'Boa organização'] as const;
type OpcaoFeedback = (typeof opcoesFeedback)[number];

export default function AvaliarInstituicaoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sessao } = useSessao();
  return <FormularioAvaliacaoInstituicao key={`${id}:${sessao?.user.id}`} />;
}
function FormularioAvaliacaoInstituicao() {
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
  const id = typeof parametro === 'string' ? parametro : '';
  const [perfil, setPerfil] = useState<PerfilPublicoInstituicao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [feedback, setFeedback] = useState<OpcaoFeedback[]>([]);
  const [erro, setErro] = useState('');
  const [revisao, setRevisao] = useState(0);
  const elegibilidade = useContextoAvaliacao('instituicoes', id);
  const envio = useEnvioFeedback();

  const consulta = useMemo(() => ({ id, revisao }), [id, revisao]);
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setPerfil(null);
    setCarregando(true);
    setErro('');
    void obterPerfilPublicoInstituicao(consulta.id, controller.signal).then((p) => {
      if (!controller.signal.aborted) setPerfil(p);
    }).catch((e: unknown) => {
      if (!controller.signal.aborted) setErro(e instanceof Error ? e.message : 'Não foi possível carregar a instituição.');
    }).finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => controller.abort();
    // A revisão permite repetir a consulta após falha; a chave da tela reinicia o formulário.
  }, [consulta]));

  function voltar() {
    if (router.canGoBack()) router.back();
    else if (id) router.replace({ pathname: '/instituicoes/[id]', params: { id } });
    else router.replace('/principal/explorar');
  }

  function enviar() {
    if (!perfil || !elegibilidade.contexto?.pode_avaliar) return;
    if (!nota) { setErro('Selecione uma nota de 1 a 5.'); return; }
    setErro('');
    void envio.enviar((signal) => avaliar({ instituicao_id: id }, { nota, comentario, feedback }, signal));
  }

  return (
    <FormularioFeedback
      titulo="Como foi sua experiência?"
      subtitulo="Sua avaliação ajuda outras pessoas a decidirem como apoiar a instituição."
      erro={erro || elegibilidade.erro || envio.erro || undefined}
      sucesso={envio.enviado ? 'Avaliação registrada com sucesso.' : elegibilidade.contexto?.avaliacao_id ? 'Você já avaliou esta instituição.' : undefined}
      voltar={voltar}
      rodape={
        <>
          {perfil && !carregando ? (
            <>
              {!envio.enviado && !elegibilidade.contexto?.avaliacao_id ? <AppButton title={envio.enviando ? 'Enviando…' : 'Enviar avaliação'} disabled={envio.enviando || !elegibilidade.contexto?.pode_avaliar} onPress={enviar} /> : null}
              {elegibilidade.erro ? <AppButton title="Tentar novamente" variant="outline" onPress={elegibilidade.recarregar} /> : null}
            </>
          ) : null}
          {!envio.enviado && perfil ? (
            <Pressable accessibilityRole="button" onPress={voltar} style={estilosFeedback.acaoSecundaria}>
              <Text style={estilosFeedback.acaoTexto}>Pular</Text>
            </Pressable>
          ) : null}
        </>
      }
    >
      {carregando ? <ActivityIndicator color={UI.teal} size="large" /> : !perfil ? (
        <AppButton title="Tentar novamente" variant="outline" onPress={() => setRevisao((n) => n + 1)} />
      ) : (
        <>
          <View style={styles.participante}>
            <Avatar tamanho={54} caminho={`/instituicoes/${encodeURIComponent(perfil.id)}/foto`} versao={perfil.foto_perfil} />
            <View style={styles.identificacao}>
              <Text style={styles.nome}>{perfil.nome}</Text>
              <Text style={estilosFeedback.ajuda}>{[rotuloTipoInstituicao(perfil.tipo), perfil.localidade].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
          <AvaliacaoEnviada avaliacao={elegibilidade.contexto?.avaliacao} />
          {elegibilidade.contexto?.pode_avaliar && !envio.enviado ? <>
          <View accessibilityRole="radiogroup" accessibilityLabel="Nota da instituição" style={styles.estrelas}>
            {[1, 2, 3, 4, 5].map((valor) => (
              <Pressable key={valor} disabled={envio.enviando} accessibilityRole="radio"
                accessibilityLabel={valor === 1 ? '1 estrela' : `${valor} estrelas`}
                accessibilityState={{ checked: nota === valor }}
                style={styles.estrelaBotao} onPress={() => { setNota(valor); setErro(''); }}>
                <SymbolView name={{ ios: 'star', android: 'star_border', web: 'star_border' }}
                  size={30} tintColor={valor <= nota ? UI.orange : '#A49D87'} />
              </Pressable>
            ))}
          </View>
          <View style={styles.grupoOpcoes}>
            {[opcoesFeedback.slice(0, 1), opcoesFeedback.slice(1)].map((linha) => (
              <View key={linha[0]} style={styles.opcoes}>
                {linha.map((opcao) => {
                  const selecionada = feedback.includes(opcao);
                  return (
                    <Pressable key={opcao} disabled={envio.enviando} accessibilityRole="checkbox"
                      accessibilityState={{ checked: selecionada }}
                      style={[styles.opcao, selecionada && styles.opcaoSelecionada]}
                      onPress={() => setFeedback((atual) => atual.includes(opcao)
                        ? atual.filter((item) => item !== opcao) : [...atual, opcao])}>
                      <Text style={estilosFeedback.rotulo}>{opcao}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <CampoFeedback editable={!envio.enviando} rotulo="Comentário (opcional)" placeholder="Conte como foi a experiência."
            valor={comentario} onChangeText={setComentario} />
          </> : null}
        </>
      )}
    </FormularioFeedback>
  );
}

const styles = StyleSheet.create({
  participante: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.md },
  identificacao: { flexShrink: 1, gap: spacing.xs },
  nome: { color: UI.navy, fontSize: 17, fontWeight: '800' },
  estrelas: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: spacing.xs },
  estrelaBotao: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  grupoOpcoes: { gap: spacing.sm },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  opcao: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md,
    borderWidth: 1, borderColor: UI.border, borderRadius: 24, backgroundColor: UI.surface },
  opcaoSelecionada: { backgroundColor: '#FFF2CF', borderColor: UI.orange },
  aviso: { color: UI.muted, fontSize: 13, textAlign: 'center' },
});
