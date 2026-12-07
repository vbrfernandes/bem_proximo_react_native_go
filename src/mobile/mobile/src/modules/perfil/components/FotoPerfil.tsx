import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Picker from 'expo-image-picker';
import { SymbolView } from 'expo-symbols';
import { AppButton } from '@/components/ui/AppButton';
import { UI } from '@/styles/tokens';
import { consultarVersaoFoto, fonteFoto, salvarFoto, validarFoto } from '../services/fotoPerfil';
import { styles } from './PerfilVisualizacao.styles';

type Props = { institucional?: boolean; id: string; versao?: string | null; onAlterada: (versao: string | null) => void };
export function FotoPerfil({ id, versao, onAlterada, institucional = false }: Props) {

  const titulo = institucional ? 'Foto da instituição' : 'Foto de perfil';
  const [fonte, setFonte] = useState<Awaited<ReturnType<typeof fonteFoto>>>();
  const [foto, setFoto] = useState<Picker.ImagePickerAsset | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, repetir] = useState(0);
  const ativo = useRef(true);
  const enviando = useRef(false);
  useEffect(() => { ativo.current = true; return () => { ativo.current = false; }; }, []);
  useEffect(() => {
    let atual = true;
    if (versao) fonteFoto(id).then(f => { if (atual) { setFonte(f); setFalhou(false); } })
      .catch(() => { if (atual) setFalhou(true); });
    return () => { atual = false; };
  }, [id, versao, tentativa]);

  function erro(e: unknown) {
    if (ativo.current) Alert.alert(titulo, e instanceof Error ? e.message : 'Verifique a conexão e tente novamente.');
  }
  async function selecionar() {
    try {
      const resultado = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, allowsEditing: true, aspect: [1, 1], quality: 1 });
      if (!ativo.current || resultado.canceled) return;
      validarFoto(resultado.assets[0]);
      setFoto(resultado.assets[0]);
    } catch (e) {
      const codigo = e && typeof e === 'object' && 'code' in e ? String(e.code) : '';
      if (/permission/i.test(codigo) && ativo.current) {
        Alert.alert('Acesso às fotos', 'Permita o acesso às fotos nos ajustes do aparelho e tente novamente.', [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Abrir ajustes', onPress: () => { void Linking.openSettings().catch(erro); } },
        ]);
      } else erro(e);
    }
  }
  async function confirmar(imagem: Picker.ImagePickerAsset | null) {
    if (!ativo.current || enviando.current) return;
    enviando.current = true;
    setOcupado(true);
    try {
      const nova = await salvarFoto(id, imagem);
      if (ativo.current) { setFoto(null); onAlterada(nova); }
    } catch (e) {
      // Uma conexão perdida pode ocultar um upload já confirmado pelo servidor.
      try {
        const atual = await consultarVersaoFoto(id);
        if (ativo.current && atual !== (versao ?? null)) {
          setFoto(null);
          onAlterada(atual);
          return;
        }
      } catch { /* O erro original orienta a reconsulta posterior. */ }
      if (ativo.current) erro(e);
    }
    finally { enviando.current = false; if (ativo.current) setOcupado(false); }
  }
  function opcoes() {
    Alert.alert(titulo, undefined, [
      { text: versao ? 'Alterar foto' : 'Selecionar foto', onPress: selecionar },
      ...(versao ? [{ text: 'Remover foto', onPress: () => Alert.alert('Remover foto?', undefined, [
        { text: 'Cancelar' }, { text: 'Remover', style: 'destructive', onPress: () => confirmar(null) },
      ]) }] : []),
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }
  return <View>
    <Pressable style={styles.avatar} disabled={ocupado} accessibilityRole="button" accessibilityLabel={`Editar ${titulo.toLowerCase()}`} accessibilityState={{ busy: ocupado, disabled: ocupado }} onPress={opcoes}>
      {ocupado ? <ActivityIndicator /> : fonte && !falhou && versao
        ? <Image key={versao} source={fonte} recyclingKey={id + versao} cachePolicy="none" contentFit="cover" style={styles.avatar} onError={() => setFalhou(true)} />
        : <SymbolView name={{ ios: 'person', android: 'person', web: 'person' }} size={42} tintColor={UI.teal} />}
      <Text style={{ position: 'absolute', right: 0, bottom: 0, color: UI.navy, backgroundColor: UI.surface, borderRadius: 12, paddingHorizontal: 5 }}>✎</Text>
    </Pressable>
    {falhou && <AppButton variant="outline" title="Recarregar foto" onPress={() => repetir(n => n + 1)} />}
    <Modal visible={!!foto} transparent animationType="fade" onRequestClose={() => { if (!ocupado) setFoto(null); }}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: UI.background }}>
        <Text accessibilityRole="header" style={{ color: UI.navy, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>{titulo}</Text>
        <Text style={{ color: UI.muted, textAlign: 'center' }}>Confira a imagem antes de salvar. Use JPEG ou PNG de até 5 MiB.</Text>
        {foto && <Image accessibilityLabel="Pré-visualização da foto" source={{ uri: foto.uri }} contentFit="contain" style={{ height: '50%' }} />}
        {ocupado && <ActivityIndicator />}
        <AppButton title="Confirmar" disabled={ocupado} onPress={() => confirmar(foto)} />
        <AppButton variant="outline" title="Cancelar" disabled={ocupado} onPress={() => setFoto(null)} />
      </View>
    </Modal>
  </View>;
}
