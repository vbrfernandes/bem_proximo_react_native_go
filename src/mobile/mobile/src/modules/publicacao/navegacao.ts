/**
 * Destinos do fluxo C · Publicar que ainda não existem.
 *
 * Enquanto as telas não ficam prontas, cada destino mostra um aviso e leva a um
 * lugar seguro. Quando a tela existir, troque só a função correspondente.
 */
import { router } from 'expo-router';
import { Alert } from 'react-native';

import type { TipoPublicacao } from './tipos';

/** Tela 21 (Quero doar, UI-C02) e tela 22 (Criar campanha, UI-C03). */
export function abrirFormularioIndisponivel(tipo: Exclude<TipoPublicacao, 'necessidade'>) {
  const titulo = tipo === 'oferta' ? 'Quero doar' : 'Criar campanha';
  Alert.alert(titulo, 'Este formulário ainda está em desenvolvimento.', [
    { text: 'Entendi' },
  ]);
}

/**
 * Tela 23 (Publicação enviada, UI-C03). Por enquanto avisa que o envio foi
 * simulado e volta para o Início, sem empilhar o formulário.
 */
export function irParaConfirmacao(_tipo: TipoPublicacao) {
  Alert.alert(
    'Publicação pronta',
    'Os dados foram validados. O envio ainda é simulado: nada foi salvo, e a tela de confirmação chega na UI-C03.',
    [{ text: 'Ir para o início', onPress: () => router.dismissTo('/principal') }],
    { cancelable: false },
  );
}

export function sairDoFluxo() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/principal');
  }
}
