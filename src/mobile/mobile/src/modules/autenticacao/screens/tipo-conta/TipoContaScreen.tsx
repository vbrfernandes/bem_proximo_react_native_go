
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import {
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import {
    TipoContaCard,
    type TipoConta,
} from '@/modules/autenticacao/components/TipoContaCard';
import { UI } from '@/styles/tokens';

import { styles } from './tipo-conta.styles';

const OPCOES: {
    tipo: TipoConta;
    titulo: string;
    descricao: string;
}[] = [
        {
            tipo: 'pessoa-fisica',
            titulo: 'Pessoa física',
            descricao: 'Cadastro com CPF',
        },
        {
            tipo: 'empresa',
            titulo: 'Empresa',
            descricao: 'Cadastro com CNPJ · lotes e excedentes',
        },
        {
            tipo: 'ong',
            titulo: 'ONG',
            descricao: 'Cadastro com CNPJ · necessidades e campanhas',
        },
        {
            tipo: 'instituicao-religiosa',
            titulo: 'Instituição ou grupo religioso',
            descricao: 'Cadastro com CNPJ',
        },
    ];

export default function TipoContaScreen() {
    function voltar() {
        if (router.canGoBack()) {
            router.back();
            return;
        }

        router.replace('/inicio_bem_proximo');
    }


    function selecionarTipo(tipo: TipoConta) {
        if (tipo === 'pessoa-fisica') {
            router.push('/autenticacao/cadastro-pessoa-fisica');
            return;
        }

        const nome = OPCOES.find(
            (opcao) => opcao.tipo === tipo,
        )?.titulo;

        Alert.alert(
            nome ?? 'Tipo de conta',
            'O formulário específico deste tipo de conta será implementado em uma próxima etapa.',
        );
    }


    function irParaLogin() {
        router.push('/autenticacao/login');
    }

    return (
        <SafeAreaView
            style={styles.safeArea}
            edges={['top', 'bottom', 'left', 'right']}
        >
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.content}>
                    {/* Cabeçalho */}
                    <View style={styles.navigationHeader}>
                        <Pressable
                            onPress={voltar}
                            accessibilityRole="button"
                            accessibilityLabel="Voltar"
                            hitSlop={8}
                            style={({ pressed }) => [
                                styles.backButton,
                                pressed && styles.backButtonPressed,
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

                    {/* Título e descrição */}
                    <View style={styles.introduction}>
                        <Text style={styles.title}>
                            Que tipo de conta{'\n'}você quer criar?
                        </Text>

                        <Text style={styles.subtitle}>
                            Você poderá doar ou pedir itens com
                            qualquer tipo de conta.
                        </Text>
                    </View>

                    {/* Opções de cadastro */}
                    <View style={styles.optionsContainer}>
                        {OPCOES.map((opcao) => (
                            <TipoContaCard
                                key={opcao.tipo}
                                tipo={opcao.tipo}
                                titulo={opcao.titulo}
                                descricao={opcao.descricao}
                                onPress={() => selecionarTipo(opcao.tipo)}
                            />
                        ))}
                    </View>

                    {/* Acesso para usuários cadastrados */}
                    <View style={styles.footer}>
                        <AppButton
                            title="Já tenho conta"
                            variant="outline"
                            onPress={irParaLogin}
                        />
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
