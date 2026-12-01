export function totalPagamento(diarias: number, valorDiaria: number): number {
  return Math.round(diarias * valorDiaria * 100) / 100;
}
export const brl = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function diasComPagamento<T extends { data: string }>(pags: T[]): string[] {
  return [...new Set(pags.map((p) => p.data))].sort().reverse();
}

export function filtrarPorDia<T extends { data: string }>(pags: T[], dia: string): T[] {
  return pags.filter((p) => p.data === dia);
}

export type GrupoObra<T> = {
  obra: string;
  pagamentos: T[];
  total: number;
};

export function agruparPorObra<T extends { obras: { nome: string } | null; diarias: number; valor_diaria: number }>(
  pags: T[],
): GrupoObra<T>[] {
  const grupos = new Map<string, GrupoObra<T>>();
  for (const p of pags) {
    const nome = p.obras?.nome ?? "Sem obra";
    let grupo = grupos.get(nome);
    if (!grupo) {
      grupo = { obra: nome, pagamentos: [], total: 0 };
      grupos.set(nome, grupo);
    }
    grupo.pagamentos.push(p);
    grupo.total = Math.round((grupo.total + totalPagamento(p.diarias, p.valor_diaria)) * 100) / 100;
  }
  return [...grupos.values()].sort((a, b) =>
    a.obra === b.obra ? 0 : a.obra === "Sem obra" ? 1 : b.obra === "Sem obra" ? -1 : a.obra.localeCompare(b.obra, "pt-BR"),
  );
}

type FuncObra = { id: string; obra_id: string | null };
type PagObra = { funcionario_id: string | null; obra_id: string; data: string };

/** Funcionários da obra que ainda não têm pagamento registrado na data. */
export function funcionariosSemDias<F extends FuncObra>(funcs: F[], pags: PagObra[], obraId: string, data: string): F[] {
  const feitos = new Set(pags.filter((p) => p.obra_id === obraId && p.data === data).map((p) => p.funcionario_id));
  return funcs.filter((f) => f.obra_id === obraId && !feitos.has(f.id));
}

/** Obras cujo último dia registrado ainda tem funcionários sem os dias informados. */
export function obrasIncompletas(funcs: FuncObra[], pags: PagObra[]) {
  const ultimo = new Map<string, string>();
  for (const p of pags) if ((ultimo.get(p.obra_id) ?? "") < p.data) ultimo.set(p.obra_id, p.data);
  return [...ultimo].map(([obraId, data]) => ({ obraId, data, faltam: funcionariosSemDias(funcs, pags, obraId, data).length }))
    .filter((o) => o.faltam > 0);
}
