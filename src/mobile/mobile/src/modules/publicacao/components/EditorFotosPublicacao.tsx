
import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { UI, radius } from '@/styles/tokens';

import type { FotoPublicacaoApi } from '@/types/api';

import {
  prepararFoto,
  novaChaveFoto,
  type FotoSelecionada,
} from '../services/fotos';

import { FotoPublicacaoImagem } from './FotoPublicacaoImagem';
import { SeletorFotosPublicacao } from './SeletorFotosPublicacao';

export type AlteracoesFotos = {
  removidas: string[];
  substituicoes: Record<string, FotoSelecionada>;
  novas: FotoSelecionada[];
};

export function alteracoesFotosVazias(): AlteracoesFotos {
  return {
    removidas: [],
    substituicoes: {},
    novas: [],
  };
}

export function temAlteracoesFotos(
  alteracoes: AlteracoesFotos,
): boolean {
  return (
    alteracoes.removidas.length > 0 ||
    Object.keys(alteracoes.substituicoes).length > 0 ||
    alteracoes.novas.length > 0
  );
}

export function substituicoesSemAlvo(fotos: FotoPublicacaoApi[], alteracoes: AlteracoesFotos) {
  const ids = new Set(fotos.map((foto) => foto.id));
  return Object.entries(alteracoes.substituicoes).filter(([id]) => !ids.has(id));
}

type Props = {
  publicacaoId: string;
  fotos: FotoPublicacaoApi[];
  alteracoes: AlteracoesFotos;
  onChange: (alteracoes: AlteracoesFotos) => void;
  desabilitado?: boolean;
  onSelecionandoChange: (selecionando: boolean) => void;
  chavesRecuperaveis?: string[];
  onReconciliarSubstituicoes?: () => void;
};

export function EditorFotosPublicacao({
  publicacaoId,
  fotos,
  alteracoes,
  onChange,
  desabilitado = false,
  onSelecionandoChange,
  chavesRecuperaveis = [],
  onReconciliarSubstituicoes,
}: Props) {
  const [selecionando, setSelecionando] =
    useState(false);

  const [erro, setErro] = useState('');

  const bloqueio = useRef(false);

  const bloqueado = desabilitado || selecionando;

  const fotosRestantes = fotos.filter(
    (foto) => !alteracoes.removidas.includes(foto.id),
  );

  async function selecionarSubstituicao(fotoId: string) {
    if (bloqueado || bloqueio.current) return;

    bloqueio.current = true;

    setSelecionando(true);
    setErro('');
    onSelecionandoChange(true);

    try {
      const resultado =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: false,
          allowsEditing: false,
          quality: 1,
          exif: false,
          base64: false,
        });

      if (resultado.canceled) return;

      const foto = prepararFoto(resultado.assets[0]);

      onChange({
        ...alteracoes,
        substituicoes: {
          ...alteracoes.substituicoes,
          [fotoId]: foto,
        },
      });
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : 'Não foi possível selecionar a imagem.',
      );
    } finally {
      bloqueio.current = false;

      setSelecionando(false);
      onSelecionandoChange(false);
    }
  }

  function marcarRemocao(fotoId: string) {
    if (bloqueado) return;

    const substituicoes = {
      ...alteracoes.substituicoes,
    };

    delete substituicoes[fotoId];

    onChange({
      ...alteracoes,
      substituicoes,
      removidas: [...alteracoes.removidas, fotoId],
    });
  }

  function desfazerRemocao(fotoId: string) {
    if (bloqueado) return;

    if (
      fotosRestantes.length + alteracoes.novas.length >= 5
    ) {
      setErro(
        'Remova uma das novas fotos antes de restaurar esta imagem.',
      );

      return;
    }

    setErro('');

    onChange({
      ...alteracoes,
      removidas: alteracoes.removidas.filter(
        (id) => id !== fotoId,
      ),
    });
  }

  function desfazerSubstituicao(fotoId: string) {
    if (bloqueado) return;

    const substituicoes = {
      ...alteracoes.substituicoes,
    };

    delete substituicoes[fotoId];

    onChange({
      ...alteracoes,
      substituicoes,
    });
  }

  function recuperarSubstituicao(fotoId: string, comoNova: boolean) {
    const foto = alteracoes.substituicoes[fotoId];
    if (bloqueado || !foto || !chavesRecuperaveis.includes(foto.chaveEnvio)) return;
    if (comoNova && fotosRestantes.length + alteracoes.novas.length >= 5) return;
    const substituicoes = { ...alteracoes.substituicoes };
    delete substituicoes[fotoId];
    onChange({
      ...alteracoes,
      substituicoes,
      novas: comoNova
        ? [...alteracoes.novas, { ...foto, chaveEnvio: novaChaveFoto() }]
        : alteracoes.novas,
    });
  }

  return (
    <View style={styles.container}>
      {fotos.length > 0 && (
        <Text style={styles.titulo}>
          Fotos salvas
        </Text>
      )}

      {[...fotos]
        .sort((a, b) => a.ordem - b.ordem)
        .map((foto) => {
          const removida =
            alteracoes.removidas.includes(foto.id);

          const substituicao =
            alteracoes.substituicoes[foto.id];

          return (
            <View
              key={foto.id}
              style={styles.cartao}
            >
              {substituicao ? (
                <Image
                  source={{
                    uri: substituicao.asset.uri,
                  }}
                  style={styles.imagem}
                  contentFit="cover"
                  cachePolicy="none"
                  accessibilityLabel="Nova foto selecionada"
                />
              ) : (
                <FotoPublicacaoImagem
                  publicacaoId={publicacaoId}
                  fotoId={foto.id}
                  style={styles.imagem}
                />
              )}

              {removida ? (
                <>
                  <Text style={styles.aviso}>
                    Será removida ao salvar.
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    disabled={bloqueado}
                    style={styles.botao}
                    onPress={() =>
                      desfazerRemocao(foto.id)
                    }
                  >
                    <Text style={styles.acao}>
                      Desfazer remoção
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={styles.info}>
                    {substituicao
                      ? 'Substituição pendente'
                      : `Foto ${foto.ordem}`}
                  </Text>

                  <View style={styles.acoes}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={bloqueado}
                      style={styles.botao}
                      onPress={() =>
                        void selecionarSubstituicao(foto.id)
                      }
                    >
                      <Text style={styles.acao}>
                        Substituir
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      disabled={bloqueado}
                      style={styles.botao}
                      onPress={() =>
                        marcarRemocao(foto.id)
                      }
                    >
                      <Text style={styles.remover}>
                        Remover
                      </Text>
                    </Pressable>
                  </View>

                  {substituicao && (
                    <Pressable
                      accessibilityRole="button"
                      disabled={bloqueado}
                      style={styles.botao}
                      onPress={() =>
                        desfazerSubstituicao(foto.id)
                      }
                    >
                      <Text style={styles.acao}>
                        Desfazer substituição
                      </Text>
                    </Pressable>
                  )}
                </>
              )}
            </View>
          );
        })}

      {substituicoesSemAlvo(fotos, alteracoes).map(([id, foto]) => {
        const segura = chavesRecuperaveis.includes(foto.chaveEnvio);
        const semVaga = fotosRestantes.length + alteracoes.novas.length >= 5;
        return (
          <View key={id} style={styles.cartao}>
            <Image source={{ uri: foto.asset.uri }} style={styles.imagem}
              contentFit="cover" cachePolicy="none" accessibilityLabel="Substituição sem foto original" />
            <Text accessibilityRole="alert" style={styles.aviso}>
              A foto original não está mais disponível. Você pode descartar esta substituição ou usar a imagem como nova foto após confirmar a operação anterior.
            </Text>
            <View style={styles.acoes}>
              <Pressable accessibilityRole="button" disabled={bloqueado || !segura}
                style={styles.botao} onPress={() => recuperarSubstituicao(id, false)}>
                <Text style={styles.remover}>Descartar substituição</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={bloqueado || !segura || semVaga}
                style={styles.botao} onPress={() => recuperarSubstituicao(id, true)}>
                <Text style={styles.acao}>Usar como nova foto</Text>
              </Pressable>
              {!segura && (
                <Pressable accessibilityRole="button" disabled={selecionando || !onReconciliarSubstituicoes}
                  style={styles.botao} onPress={onReconciliarSubstituicoes}>
                  <Text style={styles.acao}>Verificar pendência</Text>
                </Pressable>
              )}
            </View>
            {semVaga && <Text style={styles.aviso}>Limite de cinco fotos atingido. Remova uma foto antes de reaproveitar esta imagem.</Text>}
          </View>
        );
      })}

      <SeletorFotosPublicacao
        fotos={alteracoes.novas}
        quantidadeExistentes={fotosRestantes.length}
        desabilitado={bloqueado}
        onSelecionandoChange={(valor) => {
          setSelecionando(valor);
          onSelecionandoChange(valor);
        }}
        onChange={(novas) =>
          onChange({
            ...alteracoes,
            novas,
          })
        }
      />

      <Text style={styles.info}>
        As mudanças nas fotos serão enviadas
        ao pressionar Salvar alterações.
      </Text>

      {erro ? (
        <Text
          accessibilityRole="alert"
          style={styles.aviso}
        >
          {erro}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },

  titulo: {
    fontSize: 16,
    fontWeight: '700',
    color: UI.navy,
  },

  cartao: {
    gap: 6,
    padding: 10,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
  },

  imagem: {
    width: '100%',
    height: 150,
    borderRadius: radius.button,
  },

  info: {
    fontSize: 13,
    color: UI.muted,
  },

  aviso: {
    fontSize: 13,
    color: UI.error,
  },

  acoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  botao: {
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },

  acao: {
    fontSize: 14,
    color: UI.teal,
    fontWeight: '700',
  },

  remover: {
    fontSize: 14,
    color: UI.error,
    fontWeight: '700',
  },
});
