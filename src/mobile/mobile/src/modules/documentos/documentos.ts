export type TipoDocumento = 'termos' | 'privacidade';

export type Documento = {
  tipo: TipoDocumento;
  titulo: string;
  disponibilidade: 'pendente' | 'publicado';
  conteudo: string | null;
  versao: string | null;
  data: string | null;
  origem: string | null;
};

// Publicar somente o texto integral autorizado pela equipe e sua origem.
// A auditoria da #297 não encontrou textos, versões ou datas aprovados.
export const DOCUMENTOS: Readonly<Record<TipoDocumento, Readonly<Documento>>> = {
  termos: {
    tipo: 'termos', titulo: 'Termos de uso', disponibilidade: 'pendente',
    conteudo: null, versao: null, data: null, origem: null,
  },
  privacidade: {
    tipo: 'privacidade', titulo: 'Política de privacidade', disponibilidade: 'pendente',
    conteudo: null, versao: null, data: null, origem: null,
  },
};

export type LeituraDocumento =
  | { status: 'disponivel'; documento: Readonly<Documento> }
  | { status: 'pendente' | 'erro'; titulo: string; mensagem: string }
  | { status: 'invalido'; titulo: string; mensagem: string };

/** Leitura local: sem autenticação, rede, dados de cadastro ou persistência. */
export function lerDocumento(tipo: string | string[] | undefined): LeituraDocumento {
  if (tipo !== 'termos' && tipo !== 'privacidade') {
    return { status: 'invalido', titulo: 'Documento não encontrado', mensagem: 'Este documento não existe. Volte à tela anterior.' };
  }

  const titulo = tipo === 'termos' ? 'Termos de uso' : 'Política de privacidade';
  try {
    const documento = DOCUMENTOS[tipo];
    if (documento.disponibilidade === 'pendente') {
      return {
        status: 'pendente', titulo,
        mensagem: 'O conteúdo oficial deste documento ainda não foi disponibilizado pelo projeto. Sua abertura não registra aceite.',
      };
    }
    if (documento.disponibilidade !== 'publicado' || documento.tipo !== tipo ||
        !documento.titulo.trim() || !documento.conteudo?.trim() || !documento.origem?.trim()) {
      throw new Error('Documento incompleto');
    }
    return { status: 'disponivel', documento };
  } catch {
    return { status: 'erro', titulo, mensagem: 'Não foi possível carregar o documento. Tente novamente ou volte à tela anterior.' };
  }
}
