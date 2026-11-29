import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { CampoFeedback, estilosFeedback, FormularioFeedback } from '@/components/ui/FormularioFeedback';
import { Avatar } from '@/modules/mensagens/components/Avatar';
import { obterPerfilPublicoInstituicao, type PerfilPublicoInstituicao } from '@/modules/instituicoes/service';
import { UI, spacing } from '@/styles/tokens';
import { rotuloTipoInstituicao } from '@/modules/instituicoes/rotulos';

const opcoesFeedback = ['Atendimento cordial', 'Informações claras', 'Boa organização'] as const;
type OpcaoFeedback = (typeof opcoesFeedback)[number];

export default function AvaliarInstituicaoScreen() {
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
  const id = typeof parametro === 'string' ? parametro : '';
  const [perfil, setPerfil] = useState<PerfilPublicoInstituicao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [feedback, setFeedback] = useState<OpcaoFeedback[]>([]);
  const [erro, setErro] = useState('');
  const [revisao, setRevisao] = useState(0);

  useEffect(() => {
    let ativo = true;
    setPerfil(null);
    setCarregando(true);
    setErro('');
    void obterPerfilPublicoInstituicao(id).then((p) => {
      if (ativo) setPerfil(p);
    }).catch((e: unknown) => {
      if (ativo) setErro(e instanceof Error ? e.message : 'Não foi possível carregar a instituição.');
    }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [id, revisao]);

  useEffect(() => { setNota(0); setComentario(''); setFeedback([]); }, [id]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else if (id) router.replace({ pathname: '/instituicoes/[id]', params: { id } });
    else router.replace('/principal/explorar');
  }

  return (
    <FormularioFeedback
      titulo="Como foi sua experiência?"
      subtitulo="Sua avaliação ajuda outras pessoas a decidirem como apoiar a instituição."
      erro={!carregando && !perfil ? erro || 'Instituição não encontrada.' : undefined}
      voltar={voltar}
      rodape={
        <>
          {perfil && !carregando ? (
            <>
              <Text style={styles.aviso}>Envio de avaliação ainda indisponível.</Text>
              <AppButton title="Enviar avaliação" disabled onPress={() => {}} />
            </>
          ) : null}
          <Pressable accessibilityRole="button" onPress={voltar} style={estilosFeedback.acaoSecundaria}>
            <Text style={estilosFeedback.acaoTexto}>{perfil ? 'Pular' : 'Voltar'}</Text>
          </Pressable>
        </>
      }
    >
      {carregando ? <ActivityIndicator color={UI.teal} size="large" /> : !perfil ? (
        <AppButton title="Tentar novamente" variant="outline" onPress={() => setRevisao((n) => n + 1)} />
      ) : (
        <>
          <View style={styles.participante}>
            <Avatar tamanho={54} />
            <View style={styles.identificacao}>
              <Text style={styles.nome}>{perfil.nome}</Text>
              <Text style={estilosFeedback.ajuda}>{[rotuloTipoInstituicao(perfil.tipo), perfil.localidade].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
          <View accessibilityRole="radiogroup" accessibilityLabel="Nota da instituição" style={styles.estrelas}>
            {[1, 2, 3, 4, 5].map((valor) => (
              <Pressable key={valor} accessibilityRole="radio"
                accessibilityLabel={valor === 1 ? '1 estrela' : `${valor} estrelas`}
                accessibilityState={{ checked: nota === valor }}
                style={styles.estrelaBotao} onPress={() => setNota(valor)}>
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
                    <Pressable key={opcao} accessibilityRole="checkbox"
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
          <CampoFeedback rotulo="Comentário (opcional)" placeholder="Conte como foi a experiência."
            valor={comentario} onChangeText={setComentario} />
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
