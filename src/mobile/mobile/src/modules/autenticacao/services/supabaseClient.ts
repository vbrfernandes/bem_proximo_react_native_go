import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chavePublicavel = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !chavePublicavel) {
  throw new Error(
    'Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY no arquivo .env.',
  );
}

const conexao = { url, chavePublicavel };

// Na renderização do servidor (web) não há armazenamento disponível. Falhas de
// leitura e escrita viram ausência de sessão, sem derrubar a página.
const armazenamentoTolerante = {
  getItem: async (chave: string) => {
    try {
      return await AsyncStorage.getItem(chave);
    } catch {
      return null;
    }
  },
  setItem: async (chave: string, valor: string) => {
    try {
      await AsyncStorage.setItem(chave, valor);
    } catch {
      // Sem armazenamento, a sessão não persiste; o usuário entra de novo.
    }
  },
  removeItem: async (chave: string) => {
    try {
      await AsyncStorage.removeItem(chave);
    } catch {
      // Sem efeito: a sessão já não existe nesse ambiente.
    }
  },
};

// A chave publicável é a única usada no app. A chave secreta nunca entra aqui.
export const supabase = createClient(url, chavePublicavel, {
  auth: {
    storage: armazenamentoTolerante,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Cada tentativa tem uma sessão em memória que o SessaoProvider não observa.
export function criarAuthRecuperacao() {
  return createClient(conexao.url, conexao.chavePublicavel, {
    auth: {
      storageKey: 'bem-proximo-recuperacao',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }).auth;
}

// Mantém a renovação do token ativa apenas enquanto o aplicativo está em primeiro plano.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
