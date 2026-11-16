const DIAS_DA_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function doisDigitos(valor: number): string {
  return valor.toString().padStart(2, '0');
}

function mesmoDia(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** "14:20" */
export function horarioMensagem(iso: string): string {
  const data = new Date(iso);
  return `${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`;
}

/** Lista de conversas: "14:20" (hoje), "ontem", "seg" (até 6 dias) ou "12/11". */
export function horarioConversa(iso: string, agora = new Date()): string {
  const data = new Date(iso);
  if (mesmoDia(data, agora)) return horarioMensagem(iso);

  const ontem = new Date(agora);
  ontem.setDate(agora.getDate() - 1);
  if (mesmoDia(data, ontem)) return 'ontem';

  // Conta dias do calendário (não 24 h), para não repetir o nome do dia de hoje.
  const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((inicioDoDia(agora) - inicioDoDia(data)) / 86_400_000);
  if (dias < 7) return DIAS_DA_SEMANA[data.getDay()];

  return `${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)}`;
}
