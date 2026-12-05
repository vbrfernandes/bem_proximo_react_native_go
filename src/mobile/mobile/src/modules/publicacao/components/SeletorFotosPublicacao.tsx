
import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { SymbolView } from 'expo-symbols';

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';

import { UI } from '@/styles/tokens';

import {
  MAX_FOTOS_PUBLICACAO,
  prepararFoto,
  type FotoSelecionada,
} from '../services/fotos';

import { styles } from './SeletorFotosPublicacao.styles';

type Props = {
  fotos: FotoSelecionada[];
  onChange: (fotos: FotoSelecionada[]) => void;
  quantidadeExistentes?: number;
  desabilitado?: boolean;
  onSelecionandoChange?: (selecionando: boolean) => void;
};

export function SeletorFotosPublicacao({
  fotos,
  onChange,
  quantidadeExistentes = 0,
  desabilitado = false,
  onSelecionandoChange,
}: Props) {
  const [selecionando, setSelecionando] = useState(false);
  const [erro, setErro] = useState('');

  const bloqueioSelecao = useRef(false);

  const quantidadeTotal =
    quantidadeExistentes + fotos.length;

  const vagas = Math.max(
    0,
    MAX_FOTOS_PUBLICACAO - quantidadeTotal,
  );

  const bloqueado = desabilitado || selecionando;

  async function selecionarFotos() {
    if (
      bloqueado ||
      bloqueioSelecao.current ||
      vagas === 0
    ) {
      return;
    }

    bloqueioSelecao.current = true;

    setSelecionando(true);
    setErro('');
    onSelecionandoChange?.(true);

    try {
      const resultado =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          selectionLimit: vagas,
          allowsEditing: false,
          quality: 1,
          exif: false,
          base64: false,
        });

      // Cancelar não altera as imagens anteriores.
      if (resultado.canceled) {
        return;
      }

      const novas: FotoSelecionada[] = [];
      const mensagens: string[] = [];

      for (const asset of resultado.assets) {
        if (novas.length >= vagas) {
          mensagens.push(
            'O limite de cinco fotos foi atingido.',
          );

          break;
        }

        const duplicada = [...fotos, ...novas].some(
          (foto) =>
            foto.asset.uri === asset.uri ||
            (
              Boolean(asset.assetId) &&
              foto.asset.assetId === asset.assetId
            ),
        );

        if (duplicada) {
          mensagens.push(
            'Uma das imagens já foi selecionada.',
          );

          continue;
        }

        try {
          novas.push(prepararFoto(asset));
        } catch (falha) {
          mensagens.push(
            falha instanceof Error
              ? falha.message
              : 'Não foi possível selecionar a imagem.',
          );
        }
      }

      if (novas.length > 0) {
        onChange([...fotos, ...novas]);
      }

      if (mensagens.length > 0) {
        setErro(
          [...new Set(mensagens)].join('\n'),
        );
      }
    } catch {
      setErro(
        'Não foi possível acessar as fotos. Confira as permissões do aplicativo e tente novamente.',
      );
    } finally {
      bloqueioSelecao.current = false;

      setSelecionando(false);
      onSelecionandoChange?.(false);
    }
  }

  function removerSelecionada(chaveEnvio: string) {
    if (bloqueado || bloqueioSelecao.current) {
      return;
    }

    onChange(
      fotos.filter(
        (foto) => foto.chaveEnvio !== chaveEnvio,
      ),
    );

    setErro('');
  }

  return (
    <View style={styles.container}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo}>
          Fotos da publicação
        </Text>

        <Text style={styles.contador}>
          {quantidadeTotal}/{MAX_FOTOS_PUBLICACAO}
        </Text>
      </View>

      <Text style={styles.descricao}>
        Adicione fotos para ajudar outras pessoas
        a conhecerem os itens da publicação.
      </Text>

      {fotos.length > 0 && (
        <View style={styles.grade}>
          {fotos.map((foto, indice) => (
            <View
              key={foto.chaveEnvio}
              style={styles.miniatura}
            >
              <Image
                source={{ uri: foto.asset.uri }}
                style={styles.imagem}
                contentFit="cover"
                cachePolicy="none"
                accessibilityLabel={
                  `Foto selecionada ${indice + 1}`
                }
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  `Remover foto ${indice + 1}`
                }
                disabled={bloqueado}
                accessibilityState={{
                  disabled: bloqueado,
                }}
                onPress={() =>
                  removerSelecionada(foto.chaveEnvio)
                }
                style={({ pressed }) => [
                  styles.remover,
                  pressed && styles.pressionado,
                ]}
              >
                <SymbolView
                  name={{
                    ios: 'xmark',
                    android: 'close',
                    web: 'close',
                  }}
                  size={18}
                  tintColor={UI.navy}
                />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {vagas > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Adicionar fotos"
          accessibilityState={{
            disabled: bloqueado,
            busy: selecionando,
          }}
          disabled={bloqueado}
          onPress={selecionarFotos}
          style={({ pressed }) => [
            styles.adicionar,
            bloqueado && styles.desabilitado,
            pressed && styles.pressionado,
          ]}
        >
          {selecionando ? (
            <ActivityIndicator color={UI.teal} />
          ) : (
            <SymbolView
              name={{
                ios: 'photo.on.rectangle',
                android: 'add_photo_alternate',
                web: 'add_photo_alternate',
              }}
              size={30}
              tintColor={UI.teal}
            />
          )}

          <Text style={styles.adicionarTitulo}>
            {selecionando
              ? 'Selecionando fotos...'
              : 'Adicionar fotos'}
          </Text>

          <Text style={styles.adicionarDescricao}>
            Selecione imagens da galeria
          </Text>
        </Pressable>
      )}

      <Text style={styles.orientacao}>
        Opcional. Até 5 fotos em JPEG, PNG ou WebP,
        com até 5 MiB por imagem.
      </Text>

      {vagas === 0 && (
        <Text style={styles.orientacao}>
          Limite de fotos atingido.
        </Text>
      )}

      {erro ? (
        <Text
          accessibilityRole="alert"
          style={styles.erro}
        >
          {erro}
        </Text>
      ) : null}
    </View>
  );
}
