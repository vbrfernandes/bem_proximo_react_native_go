import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import {
  formasEntregaMock,
  itensCampanhaMock,
  locaisColetaMock,
} from '@/modules/publicacao/mocks/campanha.mock';
import {
  ErrosCampanha,
  QUANTIDADE_MAXIMA,
  RascunhoCampanha,
  validarCampanha,
} from '@/modules/publicacao/utils/validarCampanha';
import { UI, radius, spacing } from '@/styles/tokens';

/**
 * Tela de publicação de campanha (UI-C03, #183).
 * Envio simulado: ao validar, segue para a confirmação com os dados da campanha.
 * Não grava no banco nem chama a API.
 */
export default function CampanhaScreen() {
  const [rascunho, setRascunho] = useState<RascunhoCampanha>({
    titulo: '',
    descricao: '',
    dataInicio: '',
    dataFim: '',
    itens: [],
    formaEntregaId: null,
    localId: null,
  });
  const [erros, setErros] = useState<ErrosCampanha>({});

  function alterar<K extends keyof RascunhoCampanha>(campo: K, valor: RascunhoCampanha[K]) {
    setRascunho((anterior) => ({ ...anterior, [campo]: valor }));
    setErros((anterior) => ({ ...anterior, [campoDeErro(campo)]: undefined }));
  }

  function quantidadeDo(itemId: string): number {
    return rascunho.itens.find((item) => item.itemId === itemId)?.quantidade ?? 0;
  }

  function definirQuantidade(itemId: string, quantidade: number) {
    setRascunho((anterior) => {
      const semItem = anterior.itens.filter((item) => item.itemId !== itemId);
      if (quantidade <= 0) return { ...anterior, itens: semItem };
      return {
        ...anterior,
        itens: [...semItem, { itemId, quantidade: Math.min(quantidade, QUANTIDADE_MAXIMA) }],
      };
    });
    setErros((anterior) => ({ ...anterior, itens: undefined, quantidades: undefined }));
  }

  function enviar() {
    const novosErros = validarCampanha(rascunho);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const nomes = rascunho.itens.map((selecionado) => {
      const item = itensCampanhaMock.find((i) => i.id === selecionado.itemId);
      return `${selecionado.quantidade}× ${item?.nome ?? ''}`;
    });

    const forma = formasEntregaMock.find((f) => f.id === rascunho.formaEntregaId)?.rotulo ?? '';
    const local = locaisColetaMock.find((l) => l.id === rascunho.localId)?.rotulo ?? '';

    router.push({
      pathname: '/publicacao/confirmacao',
      params: {
        tipo: 'campanha',
        titulo: rascunho.titulo.trim(),
        resumo: JSON.stringify([
          `Período: ${rascunho.dataInicio} a ${rascunho.dataFim}`,
          `Itens: ${nomes.join(', ')}`,
          `Descrição: ${rascunho.descricao.trim()}`,
          `Entrega: ${forma}`,
          `Local: ${local}`,
        ]),
      },
    });
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()}>
          <Text style={styles.voltar}>‹ Voltar</Text>
        </Pressable>

        <Text style={styles.titulo} accessibilityRole="header">Criar campanha</Text>
        <Text style={styles.subtitulo}>Reúna itens para uma arrecadação com prazo definido.</Text>

        <Campo rotulo="Título" erro={erros.titulo}>
          <TextInput
            style={[styles.input, erros.titulo && styles.inputErro]}
            placeholder="Ex.: Campanha de inverno"
            placeholderTextColor={UI.muted}
            value={rascunho.titulo}
            onChangeText={(valor) => alterar('titulo', valor)}
            accessibilityLabel="Título da campanha"
          />
        </Campo>

        <Campo rotulo="Descrição" erro={erros.descricao}>
          <TextInput
            style={[styles.input, styles.multilinha, erros.descricao && styles.inputErro]}
            placeholder="Explique o objetivo da campanha"
            placeholderTextColor={UI.muted}
            multiline
            value={rascunho.descricao}
            onChangeText={(valor) => alterar('descricao', valor)}
            accessibilityLabel="Descrição da campanha"
          />
        </Campo>

        <Campo rotulo="Período (DD/MM/AAAA)" erro={erros.periodo}>
          <View style={styles.linhaDatas}>
            <TextInput
              style={[styles.input, styles.metade, erros.periodo && styles.inputErro]}
              placeholder="DD/MM/AAAA"
              placeholderTextColor={UI.muted}
              value={rascunho.dataInicio}
              onChangeText={(valor) => alterar('dataInicio', valor)}
              autoCapitalize="none"
              accessibilityLabel="Data de início"
            />
            <TextInput
              style={[styles.input, styles.metade, erros.periodo && styles.inputErro]}
              placeholder="DD/MM/AAAA"
              placeholderTextColor={UI.muted}
              value={rascunho.dataFim}
              onChangeText={(valor) => alterar('dataFim', valor)}
              autoCapitalize="none"
              accessibilityLabel="Data de fim"
            />
          </View>
        </Campo>

        <Text style={styles.rotulo}>Itens necessários</Text>
        {itensCampanhaMock.map((item) => {
          const quantidade = quantidadeDo(item.id);
          return (
            <View key={item.id} style={styles.linhaItem}>
              <Text style={styles.nomeItem}>{item.nome}</Text>
              <View style={styles.stepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Diminuir ${item.nome}`}
                  onPress={() => definirQuantidade(item.id, quantidade - 1)}
                  style={styles.stepperBotao}
                >
                  <Text style={styles.stepperTexto}>−</Text>
                </Pressable>
                <Text style={styles.quantidade} accessibilityLabel={`Quantidade de ${item.nome}`}>
                  {quantidade}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Aumentar ${item.nome}`}
                  onPress={() => definirQuantidade(item.id, quantidade + 1)}
                  style={styles.stepperBotao}
                >
                  <Text style={styles.stepperTexto}>+</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
        {erros.itens && <Text style={styles.erro}>{erros.itens}</Text>}
        {erros.quantidades && <Text style={styles.erro}>{erros.quantidades}</Text>}

        <Text style={styles.rotulo}>Forma de entrega</Text>
        {formasEntregaMock.map((forma) => {
          const ativa = rascunho.formaEntregaId === forma.id;
          return (
            <Pressable
              key={forma.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativa }}
              onPress={() => alterar('formaEntregaId', forma.id)}
              style={[styles.opcao, ativa && styles.opcaoAtiva]}
            >
              <Text style={styles.opcaoTexto}>{forma.rotulo}</Text>
            </Pressable>
          );
        })}
        {erros.entrega && <Text style={styles.erro}>{erros.entrega}</Text>}

        <Text style={styles.rotulo}>Local de coleta</Text>
        {locaisColetaMock.map((local) => {
          const ativo = rascunho.localId === local.id;
          return (
            <Pressable
              key={local.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativo }}
              onPress={() => alterar('localId', local.id)}
              style={[styles.opcao, ativo && styles.opcaoAtiva]}
            >
              <Text style={styles.opcaoTexto}>{local.rotulo}</Text>
              <Text style={styles.enderecoLinha}>{local.linha}</Text>
            </Pressable>
          );
        })}
        {erros.local && <Text style={styles.erro}>{erros.local}</Text>}

        <AppButton title="Publicar campanha" onPress={enviar} />
      </ScrollView>
    </SafeAreaView>
  );
}

function campoDeErro(campo: keyof RascunhoCampanha): keyof ErrosCampanha {
  switch (campo) {
    case 'titulo':
      return 'titulo';
    case 'descricao':
      return 'descricao';
    case 'dataInicio':
    case 'dataFim':
      return 'periodo';
    case 'formaEntregaId':
      return 'entrega';
    case 'localId':
      return 'local';
    default:
      return 'itens';
  }
}

function Campo({ rotulo, erro, children }: { rotulo: string; erro?: string; children: React.ReactNode }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      {children}
      {erro && <Text style={styles.erro}>{erro}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.sm },
  voltar: { color: UI.teal, fontSize: 16, fontWeight: '600' },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: '700', marginTop: spacing.sm },
  subtitulo: { color: UI.muted, fontSize: 15, lineHeight: 22, marginBottom: spacing.md },
  campo: { gap: spacing.xs },
  rotulo: { color: UI.navy, fontSize: 15, fontWeight: '600', marginTop: spacing.md },
  input: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 15,
    color: UI.navy,
  },
  multilinha: { minHeight: 80, textAlignVertical: 'top' },
  inputErro: { borderColor: UI.error },
  linhaDatas: { flexDirection: 'row', gap: spacing.sm },
  metade: { flex: 1 },
  erro: { color: UI.error, fontSize: 13 },
  linhaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: UI.surface,
    borderRadius: radius.button,
    padding: spacing.md,
  },
  nomeItem: { color: UI.navy, fontSize: 15, flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepperBotao: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.softBackground,
  },
  stepperTexto: { color: UI.navy, fontSize: 18, fontWeight: '700' },
  quantidade: { minWidth: 28, textAlign: 'center', color: UI.navy, fontWeight: '700' },
  opcao: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  opcaoAtiva: { borderColor: UI.orange, borderWidth: 2 },
  opcaoTexto: { color: UI.navy, fontWeight: '600' },
  enderecoLinha: { color: UI.muted, fontSize: 13, marginTop: spacing.xs },
});
