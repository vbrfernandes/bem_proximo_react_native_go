
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useState } from 'react';
import {
    Alert,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { AuthField } from '@/modules/autenticacao/components/AuthField';
import { useEnvioCadastro } from '@/modules/autenticacao/hooks/useEnvioCadastro';
import { camposParaFormulario } from '@/modules/autenticacao/services/cadastro';
import {
    CAMPOS_ENDERECO,
    ENDERECO_VAZIO,
} from '@/modules/autenticacao/utils/enderecoCampos';
import {
    EnderecoFormulario,
    formatarCPF,
    formatarTelefone,
    MENSAGEM_SENHA_INVALIDA,
    validarCPF,
    validarEmail,
    validarEnderecoFormulario,
    validarNomeCompleto,
    validarSenha,
    validarTelefone,
} from '@/modules/autenticacao/utils/validacoes';
import { useBuscaCep } from '@/modules/enderecos/hooks/useBuscaCep';
import { formatarCEP } from '@/modules/enderecos/utils/endereco';
import { UI } from '@/styles/tokens';

import { styles } from './cadastro-pessoa-fisica.styles';

const DADOS_INICIAIS = {
    nome: '',
    email: '',
    telefone: '',
    cpf: '',
    senha: '',
    confirmacao: '',
};

type Campo = keyof typeof DADOS_INICIAIS;

type Erros = Partial<
    Record<Campo | 'localizacao' | 'termos', string>
>;

// Campos de erro vindos da API, na tela de pessoa física (docs/15, seção 7).
const MAPA_CAMPOS_PF: Record<string, string> = {
    nome_completo: 'nome',
    cpf: 'cpf',
    email: 'email',
    telefone: 'telefone',
    endereco: 'localizacao',
};

export default function CadastroPessoaFisicaScreen() {
    const [dados, setDados] = useState(DADOS_INICIAIS);
    const [erros, setErros] = useState<Erros>({});

    const [aceitouTermos, setAceitouTermos] = useState(false);
    // Uma tentativa de cadastro por vez, com tempo limite (#229).
    const { enviando, enviar } = useEnvioCadastro();

    const [endereco, setEndereco] = useState<EnderecoFormulario>(ENDERECO_VAZIO);
    const [rascunhoEndereco, setRascunhoEndereco] =
        useState<EnderecoFormulario>(ENDERECO_VAZIO);
    // Ao terminar de digitar o CEP, preenche rua, bairro, cidade e UF (#227).
    const buscaCep = useBuscaCep((dadosCep) =>
        setRascunhoEndereco((anterior) => ({ ...anterior, ...dadosCep })),
    );

    const [modalVisivel, setModalVisivel] = useState(false);
    const [erroModal, setErroModal] = useState<string | null>(null);

    function atualizarCampo(campo: Campo, valor: string) {
        setDados((anterior) => ({
            ...anterior,
            [campo]: valor,
        }));

        setErros((anterior) => ({
            ...anterior,
            [campo]: undefined,
        }));
    }

    function voltar() {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/autenticacao/cadastro');
        }
    }

    function abrirLocalizacao() {
        setRascunhoEndereco(endereco);
        buscaCep.limpar();
        setErroModal(null);
        setModalVisivel(true);
    }

    function confirmarLocalizacao() {
        const mensagem = validarEnderecoFormulario(rascunhoEndereco);

        if (mensagem) {
            setErroModal(mensagem);
            return;
        }

        setEndereco({
            cep: rascunhoEndereco.cep.trim(),
            logradouro: rascunhoEndereco.logradouro.trim(),
            numero: rascunhoEndereco.numero.trim(),
            complemento: rascunhoEndereco.complemento.trim(),
            bairro: rascunhoEndereco.bairro.trim(),
            cidade: rascunhoEndereco.cidade.trim(),
            estado: rascunhoEndereco.estado.trim().toUpperCase(),
        });

        setErros((anterior) => ({
            ...anterior,
            localizacao: undefined,
        }));

        setModalVisivel(false);
    }

    function validarFormulario(): Erros {
        const novosErros: Erros = {};

        if (!validarNomeCompleto(dados.nome)) {
            novosErros.nome = 'Informe seu nome completo, com até 150 caracteres.';
        }

        if (!validarEmail(dados.email)) {
            novosErros.email = 'Informe um e-mail válido.';
        }

        // Telefone é opcional no contrato; só valida quando preenchido.
        if (
            dados.telefone.trim() !== '' &&
            !validarTelefone(dados.telefone)
        ) {
            novosErros.telefone = 'Informe um telefone válido com DDD.';
        }

        if (!validarCPF(dados.cpf)) {
            novosErros.cpf = 'Informe um CPF válido.';
        }

        if (!validarSenha(dados.senha)) {
            novosErros.senha = MENSAGEM_SENHA_INVALIDA;
        }

        if (
            !dados.confirmacao ||
            dados.confirmacao !== dados.senha
        ) {
            novosErros.confirmacao = 'As senhas não coincidem.';
        }

        const erroEndereco = validarEnderecoFormulario(endereco);
        if (erroEndereco) {
            novosErros.localizacao = erroEndereco;
        }

        if (!aceitouTermos) {
            novosErros.termos =
                'É necessário aceitar os termos para continuar.';
        }

        return novosErros;
    }

    async function criarConta() {
        if (enviando) {
            return;
        }

        const novosErros = validarFormulario();

        setErros(novosErros);

        if (Object.keys(novosErros).length > 0) {
            Alert.alert(
                'Verifique os dados',
                'Corrija os campos destacados antes de continuar.',
            );
            return;
        }

        const resultado = await enviar({
            tipo: 'CPF',
            email: dados.email.trim(),
            senha: dados.senha,
            telefone: dados.telefone,
            nomeCompleto: dados.nome,
            cpf: dados.cpf,
            endereco,
        });

        // null: já havia uma tentativa em andamento (toque repetido).
        if (!resultado) {
            return;
        }

        if (resultado.status === 'concluido') {
            Alert.alert('Conta criada', 'Seu cadastro foi concluído.');
            router.replace('/principal');
            return;
        }

        if (resultado.status === 'confirmacao_pendente') {
            router.push({
                pathname: '/autenticacao/confirmar-email',
                params: { email: resultado.email },
            });
            return;
        }

        if (resultado.campos) {
            setErros((anterior) => ({
                ...anterior,
                ...(camposParaFormulario(resultado.campos, MAPA_CAMPOS_PF) as Erros),
            }));
        }
        Alert.alert('Não foi possível criar a conta', resultado.mensagem);
    }

    const localizacaoSelecionada =
        endereco.cidade && endereco.bairro
            ? `${endereco.cidade} / ${endereco.bairro}`
            : 'Selecione';

    return (
        <>
            <SafeAreaView style={styles.safeArea}>
                <KeyboardAvoidingView
                    style={styles.flex}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.content}>
                            {/* Cabeçalho */}
                            <View style={styles.navigationHeader}>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Voltar"
                                    accessibilityState={{ disabled: enviando }}
                                    disabled={enviando}
                                    onPress={voltar}
                                    style={({ pressed }) => [
                                        styles.backButton,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <SymbolView
                                        name={{
                                            ios: 'chevron.left',
                                            android: 'arrow_back',
                                            web: 'arrow_back',
                                        }}
                                        size={24}
                                        tintColor={UI.navy}
                                    />
                                </Pressable>

                                <Image
                                    source={require(
                                        '@/assets/images/bem_proximo_imagens/logo_bem_proximo.png'
                                    )}
                                    style={styles.logo}
                                    resizeMode="contain"
                                    accessibilityLabel="Bem Próximo"
                                />
                            </View>

                            {/* Apresentação */}
                            <View style={styles.header}>
                                <Text style={styles.title}>
                                    Criar conta
                                </Text>

                                <Text style={styles.subtitle}>
                                    Cadastre-se para doar, pedir itens e
                                    acompanhar tudo em um só lugar.
                                </Text>
                            </View>

                            {/* Campos do formulário */}
                            <View style={styles.formCard}>
                                <AuthField
                                    kind="name"
                                    value={dados.nome}
                                    onChangeText={(valor) =>
                                        atualizarCampo('nome', valor)
                                    }
                                    error={erros.nome}
                                />

                                <AuthField
                                    kind="email"
                                    value={dados.email}
                                    onChangeText={(valor) =>
                                        atualizarCampo('email', valor)
                                    }
                                    error={erros.email}
                                />

                                <AuthField
                                    kind="phone"
                                    value={dados.telefone}
                                    onChangeText={(valor) =>
                                        atualizarCampo(
                                            'telefone',
                                            formatarTelefone(valor),
                                        )
                                    }
                                    error={erros.telefone}
                                />

                                <AuthField
                                    kind="document"
                                    value={dados.cpf}
                                    onChangeText={(valor) =>
                                        atualizarCampo('cpf', formatarCPF(valor))
                                    }
                                    error={erros.cpf}
                                />


                                <AuthField
                                    kind="password"
                                    value={dados.senha}
                                    onChangeText={(valor) =>
                                        atualizarCampo('senha', valor)
                                    }
                                    error={erros.senha}
                                    passwordAutoComplete="new-password"
                                />



                                <AuthField
                                    kind="confirm-password"
                                    value={dados.confirmacao}
                                    onChangeText={(valor) =>
                                        atualizarCampo('confirmacao', valor)
                                    }
                                    error={erros.confirmacao}
                                    passwordAutoComplete="new-password"
                                />


                                {/* Cidade e bairro */}
                                <View>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel="Selecionar cidade e bairro"
                                        onPress={abrirLocalizacao}
                                        style={({ pressed }) => [
                                            styles.locationField,
                                            erros.localizacao &&
                                            styles.locationFieldError,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <SymbolView
                                            name={{
                                                ios: 'mappin.circle',
                                                android: 'location_on',
                                                web: 'location_on',
                                            }}
                                            size={25}
                                            tintColor={UI.muted}
                                        />

                                        <View style={styles.locationTextContainer}>
                                            <Text style={styles.locationTitle}>
                                                Cidade / Bairro
                                            </Text>

                                            <Text
                                                style={styles.locationValue}
                                                numberOfLines={2}
                                            >
                                                {localizacaoSelecionada}
                                            </Text>
                                        </View>

                                        <SymbolView
                                            name={{
                                                ios: 'chevron.down',
                                                android: 'keyboard_arrow_down',
                                                web: 'keyboard_arrow_down',
                                            }}
                                            size={22}
                                            tintColor={UI.muted}
                                        />
                                    </Pressable>

                                    {erros.localizacao && (
                                        <Text style={styles.errorText}>
                                            {erros.localizacao}
                                        </Text>
                                    )}
                                </View>
                            </View>

                            {/* Aceite dos termos */}
                            <View>
                                <View style={styles.termsRow}>
                                    <Pressable
                                        accessibilityRole="checkbox"
                                        accessibilityLabel="Aceitar termos de uso e política de privacidade"
                                        accessibilityState={{ checked: aceitouTermos }}
                                        onPress={() => {
                                            setAceitouTermos((anterior) => !anterior);
                                            setErros((anterior) => ({
                                                ...anterior,
                                                termos: undefined,
                                            }));
                                        }}
                                        hitSlop={12}
                                    >
                                        <View
                                            style={[
                                                styles.checkbox,
                                                aceitouTermos && styles.checkboxChecked,
                                            ]}
                                        >
                                            {aceitouTermos && (
                                                <Text style={styles.checkmark}>✓</Text>
                                            )}
                                        </View>
                                    </Pressable>

                                    <Text style={styles.termsText}>
                                        Aceito os{' '}
                                        <Text
                                            style={styles.termsBold}
                                            accessibilityRole="link"
                                            onPress={() => router.push('/documentos/termos')}
                                        >
                                            termos de uso
                                        </Text>{' '}
                                        e a{' '}
                                        <Text
                                            style={styles.termsBold}
                                            accessibilityRole="link"
                                            onPress={() => router.push('/documentos/privacidade')}
                                        >
                                            política de privacidade
                                        </Text>
                                    </Text>
                                </View>

                                {erros.termos && (
                                    <Text style={styles.errorText}>
                                        {erros.termos}
                                    </Text>
                                )}
                            </View>

                            {/* Ações e mensagem inferior */}
                            <View style={styles.footer}>
                                <AppButton
                                    title={enviando ? 'Criando conta…' : 'Criar conta'}
                                    onPress={criarConta}
                                    disabled={enviando}
                                />

                                <AppButton
                                    title="Já tenho conta"
                                    variant="outline"
                                    disabled={enviando}
                                    onPress={() =>
                                        router.push('/autenticacao/login')
                                    }
                                />

                                <View style={styles.informationCard}>
                                    <SymbolView
                                        name={{
                                            ios: 'heart',
                                            android: 'favorite_border',
                                            web: 'favorite_border',
                                        }}
                                        size={31}
                                        tintColor={UI.teal}
                                    />

                                    <View style={styles.informationContent}>
                                        <Text style={styles.informationTitle}>
                                            Doe ou peça ajuda quando precisar
                                        </Text>

                                        <Text style={styles.informationDescription}>
                                            Com a mesma conta você pode oferecer itens
                                            e também pedir apoio.
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>

            {/* Seleção local de cidade e bairro */}
            <Modal
                visible={modalVisivel}
                transparent
                animationType="fade"
                onRequestClose={() => setModalVisivel(false)}
            >
                <KeyboardAvoidingView
                    style={styles.flex}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalCard}>
                            <Text style={styles.modalTitle}>
                                Endereço
                            </Text>

                            <Text style={styles.modalDescription}>
                                Informe o endereço onde você está.
                            </Text>

                            <ScrollView
                                style={{ maxHeight: 360 }}
                                keyboardShouldPersistTaps="handled"
                            >
                                {CAMPOS_ENDERECO.map((campo) => (
                                    <TextInput
                                        key={campo.chave}
                                        style={styles.modalInput}
                                        placeholder={campo.rotulo}
                                        placeholderTextColor={UI.muted}
                                        accessibilityLabel={campo.rotulo}
                                        autoCapitalize={campo.capitalizacao}
                                        keyboardType={campo.teclado}
                                        maxLength={campo.maximo}
                                        value={rascunhoEndereco[campo.chave]}
                                        onChangeText={(valor) => {
                                            const valorTratado =
                                                campo.chave === 'cep' ? formatarCEP(valor) : valor;

                                            setRascunhoEndereco((anterior) => ({
                                                ...anterior,
                                                [campo.chave]: valorTratado,
                                            }));

                                            if (campo.chave === 'cep') {
                                                buscaCep.aoDigitarCep(valorTratado, rascunhoEndereco.cep);
                                            } else {
                                                buscaCep.aoEditarCampo(campo.chave);
                                            }

                                            setErroModal(null);
                                        }}
                                    />
                                ))}
                            </ScrollView>

                            {buscaCep.mensagem && (
                                <Text
                                    accessibilityLiveRegion="polite"
                                    style={
                                        buscaCep.erro
                                            ? styles.errorText
                                            : styles.modalDescription
                                    }
                                >
                                    {buscaCep.mensagem}
                                </Text>
                            )}

                            {erroModal && (
                                <Text style={styles.errorText}>
                                    {erroModal}
                                </Text>
                            )}

                            <AppButton
                                title="Confirmar localização"
                                onPress={confirmarLocalizacao}
                            />

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Cancelar seleção de localização"
                                onPress={() => setModalVisivel(false)}
                                style={styles.modalCancel}
                            >
                                <Text style={styles.modalCancelText}>
                                    Cancelar
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </>
    );
}