import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { CampoFeedback, estilosFeedback, FormularioFeedback } from '@/components/ui/FormularioFeedback';
import { chamada, type Doacao } from '@/modules/doacoes/service';
import { denunciar, useEnvioFeedback, uuidValido, type DadosDenuncia } from '@/modules/feedback/service';
import { consultarOportunidade } from '@/modules/oportunidades/service';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { buscarConversa } from '@/modules/mensagens/services/conversas';
import { radius, spacing, UI } from '@/styles/tokens';

const motivos = [
  'Suspeita de golpe',
  'Conteúdo inadequado',
  'Informação falsa ou desatualizada',
  'Item não permitido',
  'Outro',
] as const;

export default function DenunciarPublicacaoScreen() {
  const { id, tipo } = useLocalSearchParams<{ id: string; tipo: string }>();
  const { sessao } = useSessao();
  return <FormularioDenuncia key={`${tipo}:${id}:${sessao?.user.id}`} />;
}
function FormularioDenuncia() {
  const { tipo, id, conversaId } = useLocalSearchParams<{ tipo: string; id: string; conversaId?: string }>();
  const [motivo, setMotivo] = useState('');
  const [detalhes, setDetalhes] = useState('');
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [alvo, setAlvo] = useState<{ titulo: string; local: string; publicacao_id: string } | null>(null);
  const envio = useEnvioFeedback();
  const { enviado } = envio;
  const publicacaoValida = (tipo === 'pedido' || tipo === 'oferta' || tipo === 'campanha') && uuidValido(id);
  const doacao = tipo === 'doacao';
  const requisicao = useMemo(() => ({ tipo, id, conversaId, tentativa }), [tipo, id, conversaId, tentativa]);
  useFocusEffect(useCallback(() => {
    const { tipo, id, conversaId } = requisicao;
    const controller = new AbortController();
    setAlvo(null); setCarregando(true); setErro('');
    async function carregar() {
      if (!uuidValido(id)) throw new Error('Identificador inválido.');
      if (tipo === 'doacao') {
        const d = await chamada<Doacao>(`/doacoes/${encodeURIComponent(id)}`);
        return { titulo: d.titulo, local: d.local, publicacao_id: d.publicacao_id };
      }
      if (tipo === 'conversa' && uuidValido(conversaId)) {
        const c = await buscarConversa(conversaId);
        if (c.publicacao.id !== id) throw new Error('A publicação não pertence à conversa.');
        return { titulo: c.publicacao.titulo, local: c.publicacao.local, publicacao_id: c.publicacao.id };
      }
      if (tipo === 'pedido' || tipo === 'oferta' || tipo === 'campanha') {
        const p = await consultarOportunidade(tipo, id, controller.signal);
        return { titulo: p.titulo, local: p.local, publicacao_id: p.id };
      }
      throw new Error('Tipo de denúncia indisponível.');
    }
    void carregar().then((p) => { if (!controller.signal.aborted) setAlvo(p); })
      .catch((e: unknown) => { if (!controller.signal.aborted) setErro(e instanceof Error ? e.message : 'Não foi possível consultar a publicação.'); })
      .finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => controller.abort();
    // A tentativa explícita repete a mesma consulta após uma falha de rede.
  }, [requisicao]));
  const contextoPublico = alvo?.local ?? '';
  function voltar() {
    if (router.canGoBack()) router.back();
    else if (publicacaoValida) router.replace({ pathname: '/oportunidades/[tipo]/[id]', params: { tipo, id } });
    else if (tipo === 'conversa' && uuidValido(conversaId)) router.replace({ pathname: '/conversa/[id]', params: { id: conversaId } });
    else if (doacao && uuidValido(id)) router.replace({ pathname: '/doacao/[id]', params: { id } });
    else router.replace('/principal/explorar');
  }
  function enviar() {
    if (!alvo) return;
    if (!motivo) { setErro('Selecione um motivo para a denúncia.'); return; }
    setErro('');
    const dados: DadosDenuncia = { publicacao_id: alvo.publicacao_id, motivo, descricao: detalhes };
    if (doacao) dados.doacao_id = id;
    else if (tipo === 'conversa') dados.conversa_id = conversaId;
    void envio.enviar((signal) => denunciar(dados, signal));
  }
  const podeDenunciar = !!alvo && !enviado;

  return (
    <FormularioFeedback
      titulo="Reportar publicação"
      subtitulo={doacao
        ? 'Esta denúncia será vinculada à publicação desta doação. Conte por que a publicação parece irregular.'
        : 'Conte por que esta publicação parece suspeita, inadequada ou irregular. Nossa equipe vai analisar.'}
      erro={erro || envio.erro || undefined}
      sucesso={enviado ? 'Denúncia registrada com sucesso.' : undefined}
      voltar={voltar}
      rodape={
        <>
          {podeDenunciar ? <AppButton title={envio.enviando ? "Enviando…" : "Enviar denúncia"} variant="danger" onPress={enviar} disabled={envio.enviando} /> : null}
          <AppButton title={podeDenunciar ? 'Cancelar' : 'Voltar'} variant="outline" onPress={voltar} />
        </>
      }
    >
      {carregando ? <Text style={estilosFeedback.ajuda}>Carregando publicação…</Text> : !alvo ? <AppButton title="Tentar novamente" variant="outline" onPress={() => setTentativa((n) => n + 1)} /> : null}
      {alvo ? (
        <View style={estilos.publicacao}>
          <View style={estilos.iconePublicacao}>
            <SymbolView
              name={{ ios: 'basket', android: 'shopping_basket', web: 'shopping_basket' }}
              size={22}
              tintColor={UI.muted}
            />
          </View>
          <View style={estilos.identificacao}>
            <Text style={estilosFeedback.rotulo}>{alvo.titulo}</Text>
            {contextoPublico ? <Text style={estilosFeedback.ajuda}>{contextoPublico}</Text> : null}
          </View>
        </View>
      ) : null}
      {podeDenunciar ? (
        <>
          <View accessibilityRole="radiogroup" accessibilityLabel="Motivo da denúncia" style={estilos.motivos}>
            <Text style={estilosFeedback.rotulo}>Motivo</Text>
            {motivos.map((opcao) => {
              const selecionado = motivo === opcao;
              return (
                <Pressable
                  key={opcao}
                  disabled={envio.enviando} accessibilityRole="radio"
                  accessibilityState={{ checked: selecionado }}
                  style={[estilos.motivo, selecionado && estilos.escolhido]}
                  onPress={() => {
                    setMotivo(opcao);
                    setErro('');
                  }}
                >
                  <View style={[estilos.radio, selecionado && estilos.radioSelecionado]}>
                    {selecionado ? <View style={estilos.radioCentro} /> : null}
                  </View>
                  <Text style={[estilosFeedback.rotulo, estilos.motivoTexto]}>{opcao}</Text>
                </Pressable>
              );
            })}
          </View>
          <CampoFeedback editable={!envio.enviando}
            rotulo="Detalhes (opcional)"
            placeholder="Descreva o que aconteceu."
            valor={detalhes}
            onChangeText={setDetalhes}
          />
        </>
      ) : null}
    </FormularioFeedback>
  );
}

const estilos = StyleSheet.create({
  publicacao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
  },
  iconePublicacao: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
    backgroundColor: UI.softBackground,
  },
  identificacao: { flex: 1, gap: spacing.xs },
  motivos: { gap: spacing.sm },
  motivo: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    backgroundColor: UI.surface,
  },
  motivoTexto: { flex: 1 },
  escolhido: { borderColor: UI.orange },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: UI.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelecionado: { borderColor: UI.teal },
  radioCentro: { width: 13, height: 13, borderRadius: 7, backgroundColor: UI.teal },
});
