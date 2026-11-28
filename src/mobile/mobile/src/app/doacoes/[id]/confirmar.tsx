import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { CampoFeedback, FormularioFeedback, estilosFeedback } from '@/components/ui/FormularioFeedback';
import { confirmarDoacaoSimulada, rotuloSituacao, useDoacoesSimuladas, type StatusDoacao } from '@/mocks/doacoes';
import { Avatar } from '@/modules/mensagens/components/Avatar';
import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { spacing, UI } from '@/styles/tokens';

const opcoes = [
  { status: 'CONCLUIDA', titulo: 'Concluída', descricao: 'Os itens foram entregues ou retirados' },
  { status: 'AGUARDANDO_ENTREGA', titulo: 'Em andamento', descricao: 'Ainda falta combinar ou entregar' },
  { status: 'CANCELADA', titulo: 'Não aconteceu', descricao: 'Cancelar esta doação' },
] as const;

export default function ConfirmarDoacaoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sessao } = useSessao();
  const usuario = sessao?.user.id;
  const doacao = useDoacoesSimuladas(usuario).find((d) => d.id === id);
  const [selecao, setSelecao] = useState<StatusDoacao | null>(null);
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState('');
  const finalizada = doacao?.situacao === 'CONCLUIDA' || doacao?.situacao === 'CANCELADA';
  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/principal/perfil/historico');
  }
  function avaliar() {
    if (doacao) router.replace({ pathname: '/doacoes/[id]/avaliar', params: { id: doacao.id, origem: 'historico' } });
  }
  function confirmar() {
    if (!usuario || !doacao || !selecao) return;
    if (!confirmarDoacaoSimulada(usuario, doacao.id, selecao, observacao.trim())) {
      setErro('Não foi possível atualizar a situação simulada.');
      return;
    }
    if (selecao === 'CONCLUIDA') {
      Alert.alert('Doação concluída na simulação', 'Deseja avaliar a experiência?', [
        { text: 'Agora não', onPress: voltar }, { text: 'Avaliar', onPress: avaliar },
      ]);
    } else {
      Alert.alert('Situação atualizada', 'Alteração realizada somente na simulação.', [{ text: 'OK', onPress: voltar }]);
    }
  }
  return (
    <FormularioFeedback titulo={finalizada ? 'Detalhes da doação' : 'Confirmar doação'}
      subtitulo={finalizada ? 'Consulte as informações da doação.' : 'Informe como ficou a doação. O status será atualizado e ela será registrada no histórico.'}
      voltar={voltar} erro={doacao ? erro : 'Doação indisponível na simulação.'}
      rodape={<>
        {doacao && !finalizada ? <AppButton title="Confirmar" onPress={confirmar} disabled={!selecao} /> : null}
        {doacao?.situacao === 'CONCLUIDA' ? <AppButton title="Avaliar doação" onPress={avaliar} /> : null}
        <AppButton title="Voltar" variant="outline" onPress={voltar} />
      </>}>
      {doacao ? <>
        <View style={styles.cartao}>
          <View style={styles.linha}>
            <Avatar tamanho={40} />
            <View style={styles.identificacao}>
              <Text style={estilosFeedback.rotulo}>{doacao.titulo}</Text>
              <Text style={estilosFeedback.ajuda}>Publicação: {doacao.publicacao.titulo}</Text>
              <Text style={estilosFeedback.ajuda}>{doacao.direcao === 'realizada' ? 'Você → ' + doacao.participante : doacao.participante + ' → Você'}</Text>
            </View>
          </View>
          {([{ rotulo: 'Quantidade', valor: doacao.quantidade, icone: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' } },
            { rotulo: 'Data combinada', valor: doacao.data, icone: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' } }] as const).map((linha) => (
            <View key={linha.rotulo} style={styles.info}>
              <SymbolView name={linha.icone} size={18} tintColor={UI.muted} />
              <Text style={[estilosFeedback.ajuda, styles.identificacao]}>{linha.rotulo}</Text>
              <Text style={estilosFeedback.rotulo}>{linha.valor}</Text>
            </View>
          ))}
        </View>
        {!finalizada ? <>
          <Text style={estilosFeedback.rotulo}>Como ficou a doação?</Text>
          <View accessibilityRole="radiogroup" style={styles.opcoes}>
            {opcoes.map((opcao) => {
              const marcada = selecao === opcao.status;
              return <Pressable key={opcao.status} accessibilityRole="radio" accessibilityState={{ checked: marcada }}
                onPress={() => { setSelecao(opcao.status); setErro(''); }}
                style={[styles.opcao, marcada && styles.selecionada]}>
                <View style={[styles.radio, marcada && styles.radioMarcado]}>{marcada && <View style={styles.ponto} />}</View>
                <View style={styles.identificacao}>
                  <Text style={estilosFeedback.rotulo}>{opcao.titulo}</Text>
                  <Text style={estilosFeedback.ajuda}>{opcao.descricao}</Text>
                </View>
              </Pressable>;
            })}
          </View>
          <CampoFeedback rotulo="Observações (opcional)" placeholder="Algo importante sobre a entrega." valor={observacao} onChangeText={setObservacao} />
        </> : <>
          <Text style={estilosFeedback.rotulo}>Situação: {rotuloSituacao(doacao.situacao)}</Text>
          {doacao.observacao ? <Text style={estilosFeedback.ajuda}>{doacao.observacao}</Text> : null}
        </>}
        <Text style={styles.aviso}>Dados de demonstração. Nenhuma alteração é enviada ao servidor.</Text>
      </> : null}
    </FormularioFeedback>
  );
}
const styles = StyleSheet.create({
  cartao: { borderWidth: 1, borderColor: UI.border, borderRadius: 15, backgroundColor: UI.surface, padding: spacing.md, gap: spacing.sm },
  linha: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  identificacao: { flex: 1 },
  info: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderTopWidth: 1, borderColor: UI.border, paddingTop: spacing.md, paddingBottom: spacing.sm },
  opcoes: { gap: spacing.sm },
  opcao: { minHeight: 54, backgroundColor: UI.surface, borderWidth: 1, borderColor: UI.border, borderRadius: 12, padding: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  selecionada: { borderColor: UI.orange },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: UI.muted, alignItems: 'center', justifyContent: 'center' },
  radioMarcado: { borderColor: UI.teal },
  ponto: { width: 14, height: 14, borderRadius: 7, backgroundColor: UI.teal },
  aviso: { color: UI.muted, textAlign: 'center', fontSize: 12 },
});
