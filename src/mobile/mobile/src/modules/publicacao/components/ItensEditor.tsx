import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';
import type { CategoriaPublicacao, CondicaoItem } from '@/types/api';

import {
  itemVazio,
  LIMITES,
  limparQuantidade,
  OPCOES_CONDICAO,
  OPCOES_UNIDADE,
  type Erros,
  type RascunhoItem,
} from '../utils/publicacao';
import { CampoSelecao } from './CampoSelecao';
import { CampoTexto } from './CampoTexto';
import { styles } from './ItensEditor.styles';

type ItensEditorProps = {
  titulo: string;
  itens: RascunhoItem[];
  onChange: (itens: RascunhoItem[]) => void;
  categorias: CategoriaPublicacao[];
  /** Erros com os nomes da API: `itens` e `itens[0].nome`. */
  erros: Erros;
  /** A pessoa mexeu num campo: apaga o erro dele. */
  onLimparErro: (campo: string) => void;
  /** Mostra a condição (só em ofertas). */
  comCondicao?: boolean;
};

/**
 * Lista de itens livres da oferta e da campanha (#222): categoria fixa, nome
 * digitado, quantidade e unidade. Começa com um item e aceita até 20.
 */
export function ItensEditor({
  titulo,
  itens,
  onChange,
  categorias,
  erros,
  onLimparErro,
  comCondicao = false,
}: ItensEditorProps) {
  const opcoesCategoria = categorias.map((c) => ({ valor: c.id, rotulo: c.nome }));

  function alterar(indice: number, mudanca: Partial<RascunhoItem>) {
    onChange(itens.map((item, i) => (i === indice ? { ...item, ...mudanca } : item)));
    for (const campo of Object.keys(mudanca)) {
      const nomeApi =
        campo === 'categoriaId' ? 'categoria_id' : campo === 'condicao' ? 'condicao' : campo;
      onLimparErro(`itens[${indice}].${nomeApi}`);
    }
    onLimparErro('itens');
  }

  function remover(indice: number) {
    onChange(itens.filter((_, i) => i !== indice));
    // Os erros por índice deixam de bater com a lista: some com todos os de itens.
    Object.keys(erros)
      .filter((campo) => campo.startsWith('itens'))
      .forEach(onLimparErro);
  }

  function adicionar() {
    const ultimaCategoria = itens[itens.length - 1]?.categoriaId ?? null;
    onChange([...itens, itemVazio(ultimaCategoria)]);
    onLimparErro('itens');
  }

  return (
    <View style={styles.secao}>
      <Text style={styles.titulo} accessibilityRole="header">
        {titulo}
      </Text>

      {itens.map((item, i) => {
        const prefixo = `itens[${i}].`;
        return (
          <View key={item.chave} style={styles.cartao}>
            <View style={styles.cabecalho}>
              <Text style={styles.numero}>Item {i + 1}</Text>
              {itens.length > 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remover item ${i + 1}`}
                  onPress={() => remover(i)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.remover, pressed && styles.pressionado]}
                >
                  <SymbolView
                    name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                    size={18}
                    tintColor={UI.error}
                  />
                  <Text style={styles.removerTexto}>Remover</Text>
                </Pressable>
              ) : null}
            </View>

            <CampoSelecao
              rotulo="Categoria"
              icone={{ ios: 'square.grid.2x2', android: 'category', web: 'category' }}
              placeholder="Selecione a categoria"
              opcoes={opcoesCategoria}
              selecionado={item.categoriaId}
              onSelecionar={(valor) => alterar(i, { categoriaId: valor })}
              erro={erros[prefixo + 'categoria_id']}
            />

            <CampoTexto
              rotulo="Item"
              icone={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
              placeholder="Ex.: Arroz, Casaco, Caderno"
              valor={item.nome}
              onChangeText={(valor) => alterar(i, { nome: valor })}
              maxLength={LIMITES.itemNomeMax}
              erro={erros[prefixo + 'nome']}
            />

            <View style={styles.linha}>
              <View style={styles.coluna}>
                <CampoTexto
                  rotulo="Quantidade"
                  icone={{ ios: 'tag', android: 'sell', web: 'sell' }}
                  placeholder="Ex.: 1"
                  valor={item.quantidade}
                  onChangeText={(valor) => alterar(i, { quantidade: limparQuantidade(valor) })}
                  teclado="number-pad"
                  maxLength={4}
                  compacto
                  erro={erros[prefixo + 'quantidade']}
                />
              </View>
              <View style={styles.coluna}>
                <CampoSelecao
                  rotulo="Unidade"
                  icone={{ ios: 'scalemass', android: 'scale', web: 'scale' }}
                  placeholder="Selecione"
                  opcoes={OPCOES_UNIDADE}
                  selecionado={item.unidade}
                  onSelecionar={(valor) => alterar(i, { unidade: valor })}
                  compacto
                  erro={erros[prefixo + 'unidade']}
                />
              </View>
            </View>

            {comCondicao ? (
              <CampoSelecao
                rotulo="Condição (opcional)"
                icone={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                placeholder="Não informar"
                opcoes={OPCOES_CONDICAO}
                selecionado={item.condicao}
                onSelecionar={(valor) =>
                  alterar(i, {
                    condicao: OPCOES_CONDICAO.find((o) => o.valor === valor)?.valor ?? (null as CondicaoItem | null),
                  })
                }
                erro={erros[prefixo + 'condicao']}
              />
            ) : null}
          </View>
        );
      })}

      {erros.itens ? <Text style={styles.erro}>{erros.itens}</Text> : null}

      {itens.length < LIMITES.itensMax ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Adicionar item"
          onPress={adicionar}
          style={({ pressed }) => [styles.adicionar, pressed && styles.pressionado]}
        >
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={18} tintColor={UI.teal} />
          <Text style={styles.adicionarTexto}>Adicionar item</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
