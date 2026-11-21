
/** UI-D02 (#185). Simula salvar sem PATCH, API, Supabase ou persistência. */
export async function simularSalvarEdicao(
  _publicacao: { id: string; tipo: 'oferta' | 'necessidade' },
): Promise<void> {
  await new Promise<void>((resolver) => setTimeout(resolver, 650));
}
