
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
    Alert,
    BackHandler,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Switch,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';

import { AvisoPublicacao } from '../../components/AvisoPublicacao';
import { CabecalhoPublicacao } from '../../components/CabecalhoPublicacao';
import { CampoSelecao } from '../../components/CampoSelecao';
import { CampoTexto } from '../../components/CampoTexto';
import { GrupoOpcoes } from '../../components/GrupoOpcoes';
import { SeletorEndereco } from '../../components/SeletorEndereco';
import {
    buscarPublicacaoEdicao,
    enderecosEdicaoMock,
    type NecessidadeEdicaoMock,
    type OfertaEdicaoMock,
} from '../../mocks/publicacoesEdicao';
import {
    buscarCategoria,
    buscarItem,
    categoriasMock,
    itensDaCategoria,
} from '../../mocks/catalogo';
import { simularSalvarEdicao } from '../../services/edicaoSimulada';
import {
    formularioAlterado,
    LIMITES,
    limparQuantidade,
    OPCOES_PRIORIDADE,
    OPCOES_RECORRENCIA,
    validarNecessidade,
    type CampoNecessidade,
    type ErrosNecessidade,
    type FormularioNecessidade,
} from '../../utils/necessidade';
import { quantidadeValida } from '../../utils/validarOferta';
import { styles } from './editar-publicacao.styles';

type ErrosEdicaoOferta = Partial<Record<
    'categoriaId' | 'itemId' | 'titulo' |
    'descricao' | 'quantidade' | 'enderecoId',
    string
>>;

// Valida a oferta antes de simular o salvamento.
function validarEdicaoOferta(
    formulario: OfertaEdicaoMock,
): ErrosEdicaoOferta {
    const erros: ErrosEdicaoOferta = {};

    if (!buscarCategoria(formulario.categoriaId)) {
        erros.categoriaId = 'Selecione uma categoria.';
    }

    const item = buscarItem(formulario.itemId);

    if (!item || item.categoria_id !== formulario.categoriaId) {
        erros.itemId = 'Selecione um item da categoria escolhida.';
    }

    const titulo = formulario.titulo.trim();

    if (
        titulo.length < LIMITES.tituloMin ||
        titulo.length > LIMITES.tituloMax
    ) {
        erros.titulo = `Informe um título entre ${LIMITES.tituloMin} e ${LIMITES.tituloMax} caracteres.`;
    }

    const descricao = formulario.descricao.trim();

    if (
        descricao.length < LIMITES.descricaoMin ||
        descricao.length > LIMITES.descricaoMax
    ) {
        erros.descricao = `Informe uma descrição entre ${LIMITES.descricaoMin} e ${LIMITES.descricaoMax} caracteres.`;
    }

    if (
        !formulario.quantidade ||
        !quantidadeValida(Number(formulario.quantidade))
    ) {
        erros.quantidade = 'Informe uma quantidade inteira de 1 a 999.';
    }

    if (
        formulario.enderecoId !== null &&
        !enderecosEdicaoMock.some(
            (endereco) => endereco.id === formulario.enderecoId,
        )
    ) {
        erros.enderecoId = 'Escolha um endereço disponível.';
    }

    if (formulario.mostrarNoMapa && !formulario.enderecoId) {
        erros.enderecoId = 'Selecione um endereço para aparecer no mapa.';
    }

    return erros;
}

// Volta à lista; funciona também quando a edição é aberta diretamente.
function voltarParaLista() {
    if (router.canGoBack()) {
        router.back();
    } else {
        router.replace('/editar-publicacao');
    }
}

// Intercepta o botão físico de voltar no Android.
function useVoltarAndroid(aoVoltar: () => void) {
    useEffect(() => {
        const assinatura = BackHandler.addEventListener(
            'hardwareBackPress',
            () => {
                aoVoltar();
                return true;
            },
        );

        return () => assinatura.remove();
    }, [aoVoltar]);
}

// Estrutura visual compartilhada pelas duas edições.
function PaginaEdicao({
    titulo,
    subtitulo,
    salvar,
    sair,
    salvando,
    comErros,
    children,
}: {
    titulo: string;
    subtitulo: string;
    salvar: () => void;
    sair: () => void;
    salvando: boolean;
    comErros: boolean;
    children: ReactNode;
}) {
    return (
        <SafeAreaView
            style={styles.safeArea}
            edges={['top', 'bottom', 'left', 'right']}
        >
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    style={styles.flex}
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.content}>
                        <CabecalhoPublicacao
                            titulo={titulo}
                            subtitulo={subtitulo}
                            onVoltar={sair}
                        />

                        {children}

                        {comErros ? (
                            <View style={styles.aviso}>
                                <AvisoPublicacao
                                    tipo="alerta"
                                    titulo="Revise os campos destacados"
                                    texto="Corrija as informações antes de simular o salvamento."
                                />
                            </View>
                        ) : null}

                        <View style={styles.acoes}>
                            <AppButton
                                title={salvando ? 'Salvando...' : 'Salvar alterações'}
                                onPress={salvar}
                                disabled={salvando}
                            />

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Cancelar edição"
                                accessibilityState={{ disabled: salvando }}
                                disabled={salvando}
                                onPress={sair}
                                style={styles.cancelar}
                            >
                                <Text style={styles.cancelarTexto}>
                                    Cancelar edição
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

// --------------------------------------------------
// EDIÇÃO DE OFERTA
// --------------------------------------------------

function EditarOferta({
    publicacao,
}: {
    publicacao: OfertaEdicaoMock;
}) {
    const [formulario, setFormulario] =
        useState<OfertaEdicaoMock>({ ...publicacao });

    const [erros, setErros] = useState<ErrosEdicaoOferta>({});
    const [salvando, setSalvando] = useState(false);

    function alterar<C extends keyof OfertaEdicaoMock>(
        campo: C,
        valor: OfertaEdicaoMock[C],
    ) {
        setFormulario((atual) => ({
            ...atual,
            [campo]: valor,
        }));

        setErros((atual) => ({
            ...atual,
            [campo]: undefined,
        }));
    }

    const pedirSaida = useCallback(() => {
        if (salvando) return;

        const semAlteracoes =
            JSON.stringify(formulario) === JSON.stringify(publicacao);

        if (semAlteracoes) {
            voltarParaLista();
            return;
        }

        Alert.alert(
            'Descartar alterações?',
            'As edições não salvas serão perdidas.',
            [
                {
                    text: 'Continuar editando',
                    style: 'cancel',
                },
                {
                    text: 'Descartar',
                    style: 'destructive',
                    onPress: voltarParaLista,
                },
            ],
        );
    }, [formulario, publicacao, salvando]);

    useVoltarAndroid(pedirSaida);

    async function salvar() {
        if (salvando) return;

        const proximosErros = validarEdicaoOferta(formulario);
        setErros(proximosErros);

        if (Object.keys(proximosErros).length > 0) return;

        setSalvando(true);

        try {
            await simularSalvarEdicao({
                id: publicacao.id,
                tipo: 'oferta',
            });

            Alert.alert(
                'Edição simulada',
                'Oferta validada. Nenhuma alteração foi gravada no banco ou na API.',
                [
                    {
                        text: 'Voltar às publicações',
                        onPress: voltarParaLista,
                    },
                ],
            );
        } catch {
            Alert.alert(
                'Erro',
                'Não foi possível simular o salvamento.',
            );
        } finally {
            setSalvando(false);
        }
    }

    const item = buscarItem(formulario.itemId);

    return (
        <PaginaEdicao
            titulo="Editar oferta"
            subtitulo="Atualize as informações para manter sua oferta correta."
            salvar={() => void salvar()}
            sair={pedirSaida}
            salvando={salvando}
            comErros={Object.keys(erros).length > 0}
        >
            <View style={styles.formulario}>
                <CampoSelecao
                    rotulo="Categoria"
                    icone={{
                        ios: 'basket',
                        android: 'shopping_basket',
                        web: 'shopping_basket',
                    }}
                    placeholder="Escolha uma categoria"
                    opcoes={categoriasMock.map((categoria) => ({
                        valor: categoria.id,
                        rotulo: categoria.nome,
                    }))}
                    selecionado={formulario.categoriaId}
                    onSelecionar={(categoriaId) => {
                        setFormulario((atual) => ({
                            ...atual,
                            categoriaId,
                            itemId:
                                buscarItem(atual.itemId)?.categoria_id === categoriaId
                                    ? atual.itemId
                                    : null,
                        }));

                        setErros((atual) => ({
                            ...atual,
                            categoriaId: undefined,
                            itemId: undefined,
                        }));
                    }}
                    erro={erros.categoriaId}
                />

                <CampoSelecao
                    rotulo="Item"
                    icone={{
                        ios: 'shippingbox',
                        android: 'inventory_2',
                        web: 'inventory_2',
                    }}
                    placeholder="Escolha um item"
                    opcoes={itensDaCategoria(formulario.categoriaId).map(
                        (itemCatalogo) => ({
                            valor: itemCatalogo.id,
                            rotulo: itemCatalogo.nome,
                            detalhe: itemCatalogo.unidade,
                        }),
                    )}
                    selecionado={formulario.itemId}
                    onSelecionar={(valor) => alterar('itemId', valor)}
                    erro={erros.itemId}
                />

                <CampoTexto
                    rotulo="Título da oferta"
                    icone={{
                        ios: 'pencil',
                        android: 'edit',
                        web: 'edit',
                    }}
                    valor={formulario.titulo}
                    onChangeText={(valor) => alterar('titulo', valor)}
                    maxLength={LIMITES.tituloMax}
                    erro={erros.titulo}
                />

                <CampoTexto
                    rotulo="Descrição"
                    icone={{
                        ios: 'text.bubble',
                        android: 'chat_bubble_outline',
                        web: 'chat_bubble_outline',
                    }}
                    valor={formulario.descricao}
                    onChangeText={(valor) => alterar('descricao', valor)}
                    multilinha
                    maxLength={LIMITES.descricaoMax}
                    erro={erros.descricao}
                />

                <View style={styles.linha}>
                    <View style={styles.coluna}>
                        <CampoTexto
                            rotulo="Quantidade"
                            icone={{
                                ios: 'tag',
                                android: 'sell',
                                web: 'sell',
                            }}
                            valor={formulario.quantidade}
                            onChangeText={(valor) =>
                                alterar(
                                    'quantidade',
                                    limparQuantidade(valor).slice(0, 3),
                                )
                            }
                            teclado="number-pad"
                            maxLength={3}
                            sufixo={item?.unidade}
                            compacto
                            erro={erros.quantidade}
                        />
                    </View>

                    <View style={styles.coluna}>
                        <CampoSelecao
                            rotulo="Condição"
                            icone={{
                                ios: 'checkmark.shield',
                                android: 'verified_user',
                                web: 'verified_user',
                            }}
                            placeholder="Selecione"
                            compacto
                            opcoes={[
                                { valor: 'NOVO', rotulo: 'Novo' },
                                { valor: 'BOM_ESTADO', rotulo: 'Bom estado' },
                                { valor: 'USADO', rotulo: 'Usado' },
                            ]}
                            selecionado={formulario.condicao}
                            onSelecionar={(valor) =>
                                alterar(
                                    'condicao',
                                    valor as OfertaEdicaoMock['condicao'],
                                )
                            }
                        />
                    </View>
                </View>

                <SeletorEndereco
                    enderecos={enderecosEdicaoMock}
                    selecionado={formulario.enderecoId}
                    onSelecionar={(enderecoId) => {
                        setFormulario((atual) => ({
                            ...atual,
                            enderecoId,
                            mostrarNoMapa:
                                enderecoId !== null && atual.mostrarNoMapa,
                        }));

                        setErros((atual) => ({
                            ...atual,
                            enderecoId: undefined,
                        }));
                    }}
                    erro={erros.enderecoId}
                />


                <View style={{ gap: 8 }}>
                    <Text style={styles.secao}>Contato</Text>

                    <View
                        style={styles.contatoLinha}
                        accessibilityRole="radiogroup"
                        accessibilityLabel="Forma de contato"
                    >
                        {([
                            {
                                valor: 'CHAT',
                                rotulo: 'Chat',
                                icone: {
                                    ios: 'message',
                                    android: 'chat_bubble_outline',
                                    web: 'chat_bubble_outline',
                                },
                            },
                            {
                                valor: 'TELEFONE',
                                rotulo: 'Telefone',
                                icone: {
                                    ios: 'phone',
                                    android: 'call',
                                    web: 'call',
                                },
                            },
                            {
                                valor: 'EMAIL',
                                rotulo: 'E-mail',
                                icone: {
                                    ios: 'envelope',
                                    android: 'mail_outline',
                                    web: 'mail_outline',
                                },
                            },
                        ] as const).map((opcao) => {
                            const selecionado = formulario.contato === opcao.valor;

                            return (
                                <Pressable
                                    key={opcao.valor}
                                    accessibilityRole="radio"
                                    accessibilityLabel={opcao.rotulo}
                                    accessibilityState={{ selected: selecionado }}
                                    onPress={() => alterar('contato', opcao.valor)}
                                    style={[
                                        styles.contatoBotao,
                                        selecionado && styles.contatoBotaoAtivo,
                                    ]}
                                >
                                    <SymbolView
                                        name={opcao.icone}
                                        size={19}
                                        tintColor={UI.navy}
                                    />

                                    <Text style={styles.contatoTexto}>
                                        {opcao.rotulo}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>


                <Text style={styles.secao}>
                    Fotos (simuladas, opcional)
                </Text>

                <View style={styles.fotos}>
                    {[0, 1, 2].map((indice) => {
                        const preenchida = indice < formulario.fotos;

                        return (
                            <Pressable
                                key={indice}
                                accessibilityRole="button"
                                accessibilityLabel={
                                    preenchida
                                        ? 'Remover foto simulada'
                                        : 'Adicionar foto simulada'
                                }
                                onPress={() =>
                                    alterar(
                                        'fotos',
                                        preenchida
                                            ? indice
                                            : Math.min(indice + 1, 3),
                                    )
                                }
                                style={[
                                    styles.foto,
                                    preenchida && styles.fotoAtiva,
                                ]}
                            >
                                <SymbolView
                                    name={
                                        preenchida
                                            ? {
                                                ios: 'photo',
                                                android: 'image',
                                                web: 'image',
                                            }
                                            : {
                                                ios: 'plus',
                                                android: 'add',
                                                web: 'add',
                                            }
                                    }
                                    tintColor={UI.muted}
                                    size={25}
                                />

                                <Text style={styles.textoFoto}>
                                    {preenchida ? 'Remover' : 'Adicionar'}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            <View style={styles.mapa}>
                <View style={styles.mapaInfo}>
                    <Text style={styles.secao}>
                        Mostrar no mapa
                    </Text>

                    <Text style={styles.mapaDescricao}>
                        {formulario.enderecoId
                            ? 'Sua oferta poderá aparecer para pessoas próximas.'
                            : 'Escolha um endereço para ativar.'}
                    </Text>
                </View>

                <Switch
                    accessibilityLabel="Mostrar oferta no mapa"
                    value={formulario.mostrarNoMapa}
                    onValueChange={(valor) =>
                        alterar('mostrarNoMapa', valor)
                    }
                    disabled={!formulario.enderecoId}
                    trackColor={{
                        false: UI.border,
                        true: UI.orange,
                    }}
                    thumbColor={UI.surface}
                />
            </View>
        </PaginaEdicao>
    );
}

// --------------------------------------------------
// EDIÇÃO DE NECESSIDADE
// --------------------------------------------------

function EditarNecessidade({
    publicacao,
}: {
    publicacao: NecessidadeEdicaoMock;
}) {
    const inicial = publicacao.formulario;

    const [formulario, setFormulario] =
        useState<FormularioNecessidade>({ ...inicial });

    const [erros, setErros] = useState<ErrosNecessidade>({});
    const [salvando, setSalvando] = useState(false);

    function alterar<C extends CampoNecessidade>(
        campo: C,
        valor: FormularioNecessidade[C],
    ) {
        setFormulario((atual) => ({
            ...atual,
            [campo]: valor,
        }));

        setErros((atual) => ({
            ...atual,
            [campo]: undefined,
        }));
    }

    const pedirSaida = useCallback(() => {
        if (salvando) return;

        if (!formularioAlterado(formulario, inicial)) {
            voltarParaLista();
            return;
        }

        Alert.alert(
            'Descartar alterações?',
            'As edições não salvas serão perdidas.',
            [
                {
                    text: 'Continuar editando',
                    style: 'cancel',
                },
                {
                    text: 'Descartar',
                    style: 'destructive',
                    onPress: voltarParaLista,
                },
            ],
        );
    }, [formulario, inicial, salvando]);

    useVoltarAndroid(pedirSaida);

    async function salvar() {
        if (salvando) return;

        const proximosErros = validarNecessidade(
            formulario,
            enderecosEdicaoMock,
        );

        setErros(proximosErros);

        if (Object.keys(proximosErros).length > 0) return;

        setSalvando(true);

        try {
            await simularSalvarEdicao({
                id: publicacao.id,
                tipo: 'necessidade',
            });

            Alert.alert(
                'Edição simulada',
                'Necessidade validada. Nenhuma alteração foi gravada no banco ou na API.',
                [
                    {
                        text: 'Voltar às publicações',
                        onPress: voltarParaLista,
                    },
                ],
            );
        } catch {
            Alert.alert(
                'Erro',
                'Não foi possível simular o salvamento.',
            );
        } finally {
            setSalvando(false);
        }
    }

    return (
        <PaginaEdicao
            titulo="Editar necessidade"
            subtitulo="Atualize as informações do que você precisa receber."
            salvar={() => void salvar()}
            sair={pedirSaida}
            salvando={salvando}
            comErros={Object.keys(erros).length > 0}
        >
            <View style={styles.formulario}>
                <CampoSelecao
                    rotulo="Categoria"
                    icone={{
                        ios: 'basket',
                        android: 'shopping_basket',
                        web: 'shopping_basket',
                    }}
                    placeholder="Escolha uma categoria"
                    opcoes={categoriasMock.map((categoria) => ({
                        valor: categoria.id,
                        rotulo: categoria.nome,
                    }))}
                    selecionado={formulario.categoriaId}
                    onSelecionar={(categoriaId) => {
                        setFormulario((atual) => ({
                            ...atual,
                            categoriaId,
                            itemId:
                                buscarItem(atual.itemId)?.categoria_id === categoriaId
                                    ? atual.itemId
                                    : null,
                        }));

                        setErros((atual) => ({
                            ...atual,
                            categoriaId: undefined,
                            itemId: undefined,
                        }));
                    }}
                    erro={erros.categoriaId}
                />

                <CampoSelecao
                    rotulo="Item"
                    icone={{
                        ios: 'shippingbox',
                        android: 'inventory_2',
                        web: 'inventory_2',
                    }}
                    placeholder="Escolha um item"
                    opcoes={itensDaCategoria(formulario.categoriaId).map(
                        (item) => ({
                            valor: item.id,
                            rotulo: item.nome,
                            detalhe: item.unidade,
                        }),
                    )}
                    selecionado={formulario.itemId}
                    onSelecionar={(valor) =>
                        alterar('itemId', valor)
                    }
                    erro={erros.itemId}
                />

                <CampoTexto
                    rotulo="Título do pedido"
                    icone={{
                        ios: 'pencil',
                        android: 'edit',
                        web: 'edit',
                    }}
                    valor={formulario.titulo}
                    onChangeText={(valor) =>
                        alterar('titulo', valor)
                    }
                    maxLength={LIMITES.tituloMax}
                    erro={erros.titulo}
                />

                <CampoTexto
                    rotulo="Descrição"
                    icone={{
                        ios: 'text.bubble',
                        android: 'chat_bubble_outline',
                        web: 'chat_bubble_outline',
                    }}
                    valor={formulario.descricao}
                    onChangeText={(valor) =>
                        alterar('descricao', valor)
                    }
                    multilinha
                    maxLength={LIMITES.descricaoMax}
                    erro={erros.descricao}
                />

                <View style={styles.linha}>
                    <View style={styles.coluna}>
                        <CampoTexto
                            rotulo="Quantidade"
                            icone={{
                                ios: 'tag',
                                android: 'sell',
                                web: 'sell',
                            }}
                            valor={formulario.quantidade}
                            onChangeText={(valor) =>
                                alterar('quantidade', limparQuantidade(valor))
                            }
                            teclado="number-pad"
                            maxLength={4}
                            sufixo={
                                buscarItem(formulario.itemId)?.unidade
                            }
                            compacto
                            erro={erros.quantidade}
                        />
                    </View>

                    <View style={styles.coluna}>
                        <CampoSelecao
                            rotulo="Urgência"
                            icone={{
                                ios: 'exclamationmark.triangle',
                                android: 'warning',
                                web: 'warning',
                            }}
                            placeholder="Selecione"
                            compacto
                            opcoes={OPCOES_PRIORIDADE}
                            selecionado={formulario.prioridade}
                            onSelecionar={(valor) =>
                                alterar(
                                    'prioridade',
                                    valor as FormularioNecessidade['prioridade'],
                                )
                            }
                            erro={erros.prioridade}
                        />
                    </View>
                </View>

                <GrupoOpcoes
                    rotulo="Recorrência"
                    opcoes={OPCOES_RECORRENCIA}
                    selecionado={formulario.recorrencia}
                    onSelecionar={(valor) =>
                        alterar('recorrencia', valor)
                    }
                />

                <SeletorEndereco
                    enderecos={enderecosEdicaoMock}
                    selecionado={formulario.enderecoId}
                    onSelecionar={(valor) =>
                        alterar('enderecoId', valor)
                    }
                    erro={erros.enderecoId}
                />
            </View>
        </PaginaEdicao>
    );
}

// --------------------------------------------------
// ROTA DINÂMICA: seleciona a publicação pelo ID
// --------------------------------------------------

export default function EditarPublicacaoScreen() {
    const { id } = useLocalSearchParams<{ id?: string }>();

    const publicacao = buscarPublicacaoEdicao(id ?? '');

    if (!publicacao) {
        return (
            <SafeAreaView style={styles.safeArea}>
                <View style={{ padding: 24, gap: 18 }}>
                    <Text
                        style={{
                            color: UI.error,
                            fontSize: 18,
                        }}
                    >
                        Publicação simulada não encontrada.
                    </Text>

                    <AppButton
                        title="Voltar"
                        onPress={voltarParaLista}
                    />
                </View>
            </SafeAreaView>
        );
    }

    return publicacao.tipo === 'oferta' ? (
        <EditarOferta
            key={publicacao.id}
            publicacao={publicacao}
        />
    ) : (
        <EditarNecessidade
            key={publicacao.id}
            publicacao={publicacao}
        />
    );
}
