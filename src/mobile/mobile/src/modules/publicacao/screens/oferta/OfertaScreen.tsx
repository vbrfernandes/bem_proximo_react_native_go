import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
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
  categoriasOfertaMock,
  enderecosOfertaMock,
  itensOfertaMock,
} from '@/modules/publicacao/mocks/ofertaMocks';
import {
  ErrosOferta,
  QUANTIDADE_MAXIMA,
  RascunhoOferta,
  validarOferta,
} from '@/modules/publicacao/utils/validarOferta';
import { montarPayloadOferta } from '@/modules/publicacao/services/enviarPublicacaoSimulada';
import { UI, radius, spacing } from '@/styles/tokens';

/**
 * Tela de publicação de oferta (UI-C02, #182).
 * Somente interface com dados simulados. O envio real e a tela de confirmação
 * compartilhada (UI-C03) pertencem a outras issues.
 */
export default function OfertaScreen() {
  const [rascunho, setRascunho] = useState<RascunhoOferta>({
    descricao: '',
    categoriaId: null,
    itens: [],
    enderecoId: null,
  });
  const [erros, setErros] = useState<ErrosOferta>({});

  const itensDaCategoria = useMemo(
    () =>
      itensOfertaMock.filter((item) => item.categoriaId === rascunho.categoriaId),
    [rascunho.categoriaId],
  );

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

  function escolherCategoria(categoriaId: string) {
    setRascunho((anterior) => ({
      ...anterior,
      categoriaId,
      // Itens de outra categoria não podem continuar selecionados.
      itens: anterior.itens.filter(
        (item) =>
          itensOfertaMock.find((i) => i.id === item.itemId)?.categoriaId === categoriaId,
      ),
    }));
    setErros((anterior) => ({ ...anterior, categoria: undefined }));
  }

  function publicar() {
    const novosErros = validarOferta(rascunho);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const payload = montarPayloadOferta(
      rascunho.descricao,
      rascunho.categoriaId ?? '',
      rascunho.itens,
      rascunho.enderecoId ?? '',
    );

    // Próximo passo: enviar o payload para a confirmação compartilhada (UI-C03, #255)
    // assim que essa PR for mesclada na release.
    Alert.alert(
      'Oferta pronta',
      `Os dados foram validados (${payload.itens.length} item(ns)). A confirmação da publicação será feita na próxima etapa.`,
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()}>
          <Text style={styles.voltar}>‹ Voltar</Text>
        </Pressable>

        <Text style={styles.titulo} accessibilityRole="header">Oferecer itens</Text>
        <Text style={styles.subtitulo}>Informe o que você pode doar e onde a pessoa pode retirar.</Text>

        <Text style={styles.rotulo}>Descrição</Text>
        <TextInput
          style={[styles.input, styles.inputMultilinha, erros.descricao && styles.inputErro]}
          placeholder="Ex.: Doação de alimentos não perecíveis"
          placeholderTextColor={UI.muted}
          multiline
          value={rascunho.descricao}
          onChangeText={(descricao) => {
            setRascunho((anterior) => ({ ...anterior, descricao }));
            setErros((anterior) => ({ ...anterior, descricao: undefined }));
          }}
          accessibilityLabel="Descrição da oferta"
        />
        {erros.descricao && <Text style={styles.erro}>{erros.descricao}</Text>}

        <Text style={styles.rotulo}>Categoria</Text>
        <View style={styles.chips}>
          {categoriasOfertaMock.map((categoria) => {
            const ativa = rascunho.categoriaId === categoria.id;
            return (
              <Pressable
                key={categoria.id}
                accessibilityRole="button"
                accessibilityState={{ selected: ativa }}
                onPress={() => escolherCategoria(categoria.id)}
                style={[styles.chip, ativa && styles.chipAtivo]}
              >
                <Text style={[styles.chipTexto, ativa && styles.chipTextoAtivo]}>{categoria.nome}</Text>
              </Pressable>
            );
          })}
        </View>
        {erros.categoria && <Text style={styles.erro}>{erros.categoria}</Text>}

        {rascunho.categoriaId && (
          <>
            <Text style={styles.rotulo}>Itens e quantidades</Text>
            {itensDaCategoria.map((item) => {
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
          </>
        )}

        <Text style={styles.rotulo}>Endereço de retirada</Text>
        {enderecosOfertaMock.map((endereco) => {
          const ativo = rascunho.enderecoId === endereco.id;
          return (
            <Pressable
              key={endereco.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativo }}
              onPress={() => {
                setRascunho((anterior) => ({ ...anterior, enderecoId: endereco.id }));
                setErros((anterior) => ({ ...anterior, endereco: undefined }));
              }}
              style={[styles.endereco, ativo && styles.enderecoAtivo]}
            >
              <Text style={styles.enderecoRotulo}>{endereco.rotulo}</Text>
              <Text style={styles.enderecoLinha}>{endereco.linha}</Text>
            </Pressable>
          );
        })}
        {erros.endereco && <Text style={styles.erro}>{erros.endereco}</Text>}

        <View style={styles.resumo}>
          <Text style={styles.resumoTitulo}>Resumo</Text>
          <Text style={styles.resumoTexto}>
            {rascunho.itens.length === 0
              ? 'Nenhum item selecionado.'
              : rascunho.itens
                  .map((selecionado) => {
                    const item = itensOfertaMock.find((i) => i.id === selecionado.itemId);
                    return `${selecionado.quantidade}× ${item?.nome ?? ''}`;
                  })
                  .join(', ')}
          </Text>
        </View>

        <AppButton title="Continuar" onPress={publicar} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.sm },
  voltar: { color: UI.teal, fontSize: 16, fontWeight: '600' },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: '700', marginTop: spacing.sm },
  subtitulo: { color: UI.muted, fontSize: 15, lineHeight: 22, marginBottom: spacing.md },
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
  inputMultilinha: { minHeight: 80, textAlignVertical: 'top' },
  inputErro: { borderColor: UI.error },
  erro: { color: UI.error, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.button,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: UI.surface,
  },
  chipAtivo: { backgroundColor: UI.orange, borderColor: UI.orange },
  chipTexto: { color: UI.navy, fontWeight: '600' },
  chipTextoAtivo: { color: UI.navy },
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
  endereco: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  enderecoAtivo: { borderColor: UI.orange, borderWidth: 2 },
  enderecoRotulo: { color: UI.navy, fontWeight: '700' },
  enderecoLinha: { color: UI.muted, fontSize: 14 },
  resumo: {
    marginTop: spacing.lg,
    backgroundColor: UI.softBackground,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  resumoTitulo: { color: UI.navy, fontWeight: '700' },
  resumoTexto: { color: UI.muted, fontSize: 14, lineHeight: 20 },
});
