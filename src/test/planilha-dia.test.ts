import { describe, expect, it } from "vitest";
import { diasComPagamento, filtrarPorDia } from "@/lib/pagamentos";

const pags = [
  { id: "1", data: "2026-11-30" },
  { id: "2", data: "2026-11-29" },
  { id: "3", data: "2026-11-30" },
];

describe("planilha por dia", () => {
  it("lista cada dia uma vez, do mais recente ao mais antigo", () => {
    expect(diasComPagamento(pags)).toEqual(["2026-11-30", "2026-11-29"]);
  });

  it("mantém só os pagamentos do dia escolhido", () => {
    expect(filtrarPorDia(pags, "2026-11-30").map((p) => p.id)).toEqual(["1", "3"]);
  });

  it("não mostra nenhum pagamento quando o dia não tem lançamento", () => {
    expect(filtrarPorDia(pags, "2026-11-28")).toEqual([]);
  });
});
