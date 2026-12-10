import { AppHeader } from '@/components/navigation/AppHeader';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import type { EnderecoFormulario as DadosEndereco } from '@/modules/autenticacao/utils/validacoes';
import { AvisoPerfil } from '@/modules/perfil/components/AvisoPerfil';
import { ConfirmarDescarteModal } from '@/modules/perfil/components/ConfirmarDescarteModal';

import { EnderecoFormulario } from '../../components/EnderecoFormulario';
import { TituloTela } from '../../components/TituloTela';
import {
  buscarEndereco,
  definirAviso,
  definirEnderecoPrincipal,
  EnderecosServiceError,
  salvarEndereco,
} from '../../services/enderecos';
import {
  enderecoParaFormulario,
  formularioParaEndereco,
  validarCamposEndereco,
  type ErrosEndereco,
} from '../../utils/endereco';
import { styles } from '../enderecos.styles';

/**
 * UI-F01 (#192) — Adicionar ou editar endereço.
 * Sem ?id, cria um endereço; com ?id, edita o existente. Salva na API (#227).
 * Separada do cadastro inicial: não altera o modal de endereço do cadastro.
 */
export default function EnderecoFormularioScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const original = useMemo(() => (id ? buscarEndereco(id) : undefined), [id]);
  const naoEncontrado = Boolean(id) && !original;
  const editando = Boolean(original);
  const podeTornarPrincipal = Boolean(original && !original.principal);

  const inicial = useMemo(() => enderecoParaFormulario(original), [original]);
  const [valores, setValores] = useState<DadosEndereco>(inicial);
  const [erros, setErros] = useState<ErrosEndereco>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);
  const salvandoRef = useRef(false);

  const alterado = (Object.keys(inicial) as (keyof DadosEndereco)[]).some(
    (campo) => valores[campo] !== inicial[campo],
  );

  function alterarCampo(campo: keyof DadosEndereco, valor: string) {
    setValores((anterior) => ({ ...anterior, [campo]: valor }));
    setErros((anterior) => ({ ...anterior, [campo]: undefined }));
    setErroGeral(null);
  }

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/conta/enderecos');
  }

  function cancelar() {
    if (alterado && !salvando) setConfirmarDescarte(true);
    else voltar();
  }

  async function salvar() {
    if (salvandoRef.current) return;

    const novosErros = validarCamposEndereco(valores);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      setErroGeral('Revise os campos destacados.');
      return;
    }
    if (editando && !alterado) {
      voltar();
      return;
    }

    salvandoRef.current = true;
    setSalvando(true);
    try {
      await salvarEndereco(formularioParaEndereco(valores), original?.id);
      definirAviso(editando ? 'Endereço atualizado.' : 'Endereço adicionado.');
      voltar();
    } catch (e) {
      mostrarErro(e, 'Não foi possível salvar o endereço. Tente novamente.');
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  async function tornarPrincipal() {
    if (salvandoRef.current || !original) return;
    if (alterado) {
      setErroGeral('Salve ou cancele as alterações antes de trocar o endereço principal.');
      return;
    }

    salvandoRef.current = true;
    setSalvando(true);
    try {
      await definirEnderecoPrincipal(original.id);
      definirAviso('Endereço principal atualizado. Ele passa a aparecer no seu perfil.');
      voltar();
    } catch (e) {
      mostrarErro(e, 'Não foi possível trocar o endereço principal. Tente novamente.');
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  /** Mostra a mensagem do serviço e marca os campos recusados pela API. */
  function mostrarErro(e: unknown, padrao: string) {
    if (e instanceof EnderecosServiceError) {
      setErroGeral(e.message);
      if (e.campos) setErros(e.campos as ErrosEndereco);
    } else {
      setErroGeral(padrao);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader onBack={cancelar} backDisabled={salvando} backLabel="Voltar para meus endereços" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <TituloTela
              titulo={editando? 'Editar endereço':'Novo endereço'}
              subtitulo={
                editando
                  ? 'Atualize os dados do endereço.'
                  :'Informe o endereço que você quer usar nas publicações.'
              }
            />

            {naoEncontrado? (
              <AvisoPerfil tipo="erro" mensagem="Endereço não encontrado." />
            ):(
              <>
                {erroGeral&&(
                  <View style={styles.avisos}>
                    <AvisoPerfil tipo="erro" mensagem={erroGeral} />
                  </View>
                )}
                <EnderecoFormulario valores={valores} erros={erros} onAlterar={alterarCampo} />
              </>
            )}

            <View style={styles.actions}>
              {!naoEncontrado && (
                <AppButton
                  title={salvando ? 'Salvando…' : 'Salvar endereço'}
                  onPress={() => void salvar()}
                  disabled={salvando}
                />
              )}
              {podeTornarPrincipal && (
                <AppButton
                  title="Tornar endereço principal"
                  variant="outline"
                  onPress={() => void tornarPrincipal()}
                  disabled={salvando}
                />
              )}
              {!naoEncontrado? (
                <AppButton
                  title="Cancelar"
                  variant="outline"
                  onPress={cancelar}
                  disabled={salvando}
                />
              ):null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmarDescarteModal
        visivel={confirmarDescarte}
        descricao="As alterações feitas no endereço ainda não foram salvas e serão perdidas."
        onDescartar={() => {
          setConfirmarDescarte(false);
          voltar();
        }}
        onContinuar={() => setConfirmarDescarte(false)}
      />
    </SafeAreaView>
  );
}
