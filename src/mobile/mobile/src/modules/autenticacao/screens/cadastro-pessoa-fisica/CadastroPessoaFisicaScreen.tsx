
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
import {
    formatarCPF,
    formatarTelefone,
    MENSAGEM_SENHA_INVALIDA,
    validarCPF,
    validarEmail,
    validarNomeCompleto,
    validarSenha,
    validarTelefone,
} from '@/modules/autenticacao/utils/validacoes';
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

type Localizacao = {
    cidade: string;
    bairro: string;
};

export default function CadastroPessoaFisicaScreen() {
    const [dados, setDados] = useState(DADOS_INICIAIS);
    const [erros, setErros] = useState<Erros>({});

    const [aceitouTermos, setAceitouTermos] = useState(false);

    const [localizacao, setLocalizacao] = useState<Localizacao>({
        cidade: '',
        bairro: '',
    });

    const [rascunhoLocalizacao, setRascunhoLocalizacao] =
        useState<Localizacao>({
            cidade: '',
            bairro: '',
        });

    const [modalVisivel, setModalVisivel] = useState(false);
    const [erroModal, setErroModal] = useState(false);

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
        setRascunhoLocalizacao(localizacao);
        setErroModal(false);
        setModalVisivel(true);
    }

    function confirmarLocalizacao() {
        const cidade = rascunhoLocalizacao.cidade.trim();
        const bairro = rascunhoLocalizacao.bairro.trim();

        if (!cidade || !bairro) {
            setErroModal(true);
            return;
        }

        setLocalizacao({ cidade, bairro });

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

        if (!localizacao.cidade || !localizacao.bairro) {
            novosErros.localizacao =
                'Informe sua cidade e seu bairro.';
        }

        if (!aceitouTermos) {
            novosErros.termos =
                'É necessário aceitar os termos para continuar.';
        }

        return novosErros;
    }

    function criarConta() {
        const novosErros = validarFormulario();

        setErros(novosErros);

        if (Object.keys(novosErros).length > 0) {
            Alert.alert(
                'Verifique os dados',
                'Corrija os campos destacados antes de continuar.',
            );
            return;
        }

        // Interface pronta para integração futura.
        // Nenhum dado é enviado ou salvo neste momento.
        Alert.alert(
            'Formulário validado',
            'Os dados foram preenchidos corretamente. A criação da conta será conectada ao serviço de autenticação em uma próxima etapa.',
        );
    }

    const localizacaoSelecionada =
        localizacao.cidade && localizacao.bairro
            ? `${localizacao.cidade} / ${localizacao.bairro}`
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
                                    style={styles.termsRow}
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

                                    <Text style={styles.termsText}>
                                        Aceito os{' '}
                                        <Text style={styles.termsBold}>
                                            termos de uso
                                        </Text>{' '}
                                        e a{' '}
                                        <Text style={styles.termsBold}>
                                            política de privacidade
                                        </Text>
                                    </Text>
                                </Pressable>

                                {erros.termos && (
                                    <Text style={styles.errorText}>
                                        {erros.termos}
                                    </Text>
                                )}
                            </View>

                            {/* Ações e mensagem inferior */}
                            <View style={styles.footer}>
                                <AppButton
                                    title="Criar conta"
                                    onPress={criarConta}
                                />

                                <AppButton
                                    title="Já tenho conta"
                                    variant="outline"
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
                                Cidade e bairro
                            </Text>

                            <Text style={styles.modalDescription}>
                                Informe a cidade e o bairro onde você está
                                localizado.
                            </Text>

                            <TextInput
                                style={styles.modalInput}
                                placeholder="Cidade"
                                placeholderTextColor={UI.muted}
                                accessibilityLabel="Cidade"
                                autoCapitalize="words"
                                maxLength={100}
                                value={rascunhoLocalizacao.cidade}
                                onChangeText={(cidade) => {
                                    setRascunhoLocalizacao((anterior) => ({
                                        ...anterior,
                                        cidade,
                                    }));
                                    setErroModal(false);
                                }}
                            />

                            <TextInput
                                style={styles.modalInput}
                                placeholder="Bairro"
                                placeholderTextColor={UI.muted}
                                accessibilityLabel="Bairro"
                                autoCapitalize="words"
                                maxLength={100}
                                value={rascunhoLocalizacao.bairro}
                                onChangeText={(bairro) => {
                                    setRascunhoLocalizacao((anterior) => ({
                                        ...anterior,
                                        bairro,
                                    }));
                                    setErroModal(false);
                                }}
                            />

                            {erroModal && (
                                <Text style={styles.errorText}>
                                    Preencha a cidade e o bairro.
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