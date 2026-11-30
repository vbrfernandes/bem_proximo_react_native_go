import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { CampoFeedback, estilosFeedback, FormularioFeedback } from '@/components/ui/FormularioFeedback';
import { useDoacoes, resumoDoacao } from '@/modules/doacoes/service';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { conversaEmCache } from '@/modules/mensagens/services/conversas';
import { radius, spacing, UI } from '@/styles/tokens';

const motivos = [
  'Suspeita de golpe',
  'Conteúdo inadequado',
  'Informação falsa ou desatualizada',
  'Item não permitido',
  'Outro',
] as const;

export default function DenunciarPublicacaoScreen() {
  const { tipo, id, titulo, autor, local, conversaId, simularErro } = useLocalSearchParams<{
    tipo: string;
    id: string;
    titulo?: string;
    autor?: string;
    local?: string;
    conversaId?: string;
    simularErro?: string;
  }>();
  const { sessao } = useSessao();
  const { doacoes: registros } = useDoacoes(tipo === 'doacao' ? id : undefined);
  const doacoes = registros.map(d => resumoDoacao(d, sessao?.user.id));
  const [motivo, setMotivo] = useState('');
  const [detalhes, setDetalhes] = useState('');
  const [erro, setErro] = useState('');
  const [falhaSimulada, setFalhaSimulada] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const tipoPublicacao = tipo === 'pedido' || tipo === 'oferta' || tipo === 'campanha';
  const publicacaoValida = tipoPublicacao && typeof id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const conversa = tipo === 'conversa' && typeof conversaId === 'string' ? conversaEmCache(conversaId) : null;
  const publicacaoDaConversa = conversa && conversa.publicacao.id === id ? conversa.publicacao : null;
  const doacao = tipo === 'doacao' ? doacoes.find((d) => d.id === id && d.situacao === 'CONCLUIDA') ?? null : null;
  const tituloPublico = typeof titulo === 'string' && titulo.trim() ? titulo : id;
  const alvo = publicacaoDaConversa ?? doacao ?? (publicacaoValida ? { titulo: tituloPublico } : null);
  const contexto = publicacaoDaConversa ? [publicacaoDaConversa.local]
    : doacao ? [doacao.participante] : [autor, local];
  const contextoPublico = contexto.filter(Boolean).join(' · ');

  function voltar() {
    if (publicacaoValida) {
      router.dismissTo({ pathname: '/oportunidades/[tipo]/[id]', params: { tipo, id } });
    } else if (publicacaoDaConversa && conversa) {
      router.dismissTo({ pathname: '/conversa/[id]', params: { id: conversa.id } });
    } else if (doacao) {
      router.dismissTo({ pathname: '/doacoes/[id]/avaliar', params: { id: doacao.id } });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/principal/explorar');
    }
  }

  function enviar() {
    if (doacao) { setErro('Denúncia de doação indisponível no momento.'); return; }
    if (!motivo) {
      setErro('Selecione um motivo para a denúncia.');
      return;
    }
    if (simularErro === '1' && !falhaSimulada) {
      setFalhaSimulada(true);
      setErro('Falha simulada ao enviar a denúncia. Tente novamente.');
      return;
    }
    setErro('');
    setEnviado(true);
  }

  const podeDenunciar = !!alvo && !enviado && !doacao;

  return (
    <FormularioFeedback
      titulo={doacao ? 'Reportar irregularidade' : 'Reportar publicação'}
      subtitulo={doacao
        ? 'Conte por que esta doação parece suspeita, inadequada ou irregular.'
        : 'Conte por que esta publicação parece suspeita, inadequada ou irregular. Nossa equipe vai analisar.'}
      erro={alvo ? erro : 'Publicação ou doação indisponível para denúncia.'}
      sucesso={enviado ? 'Denúncia enviada na simulação.' : undefined}
      voltar={voltar}
      rodape={
        <>
          {podeDenunciar ? <AppButton title="Enviar denúncia" variant="danger" onPress={enviar} /> : null}
          <AppButton title={podeDenunciar ? 'Cancelar' : 'Voltar'} variant="outline" onPress={voltar} />
        </>
      }
    >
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
                  accessibilityRole="radio"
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
          <CampoFeedback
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
