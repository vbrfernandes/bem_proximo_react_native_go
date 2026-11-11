import * as SecureStore from 'expo-secure-store';

// Rascunho do cadastro enquanto a conta aguarda confirmação de e-mail.
// Guarda apenas o corpo do POST /usuarios/perfil e o e-mail, sem senha nem token
// (docs/15, seção 2). Fica no armazenamento seguro do dispositivo, que é criptografado.
const CHAVE = 'bemproximo.cadastro_pendente';

export type RascunhoCadastro = {
  email: string;
  corpo: object;
};

// Informa falhas reais de gravação (inclusive no dispositivo móvel), para não
// anunciar a retomada do cadastro quando os dados não foram preservados.
export async function salvarRascunho(rascunho: RascunhoCadastro): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(CHAVE, JSON.stringify(rascunho));
    return true;
  } catch {
    return false;
  }
}

export async function lerRascunho(): Promise<RascunhoCadastro | null> {
  try {
    const valor = await SecureStore.getItemAsync(CHAVE);
    return valor ? (JSON.parse(valor) as RascunhoCadastro) : null;
  } catch {
    return null;
  }
}

export async function apagarRascunho(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(CHAVE);
  } catch {
    // Sem efeito para o usuário: o rascunho será substituído ou ignorado.
  }
}
