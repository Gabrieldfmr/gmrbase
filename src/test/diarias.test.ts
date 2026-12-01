import { describe, expect, it } from "vitest";
import { alteracaoDiarias } from "@/lib/diarias";
import { totalPagamento } from "@/lib/pagamentos";

describe("alteração de diárias registradas", () => {
  it("altera somente a quantidade e recalcula o total sem mudar a diária ou a situação", () => {
    const pagamento = { diarias: 5, valor_diaria: 150, pago: true, data: "2026-11-30" };
    const atualizado = { ...pagamento, ...alteracaoDiarias("2,5") };
    expect(alteracaoDiarias("2,5")).toEqual({ diarias: 2.5 });
    expect(atualizado).toEqual({ diarias: 2.5, valor_diaria: 150, pago: true, data: "2026-11-30" });
    expect(totalPagamento(atualizado.diarias, atualizado.valor_diaria)).toBe(375);
  });
  it("não aceita quantidades vazias, não numéricas, infinitas ou não positivas", () => {
    for (const valor of ["", "abc", "Infinity", "0", "-2"]) {
      expect(() => alteracaoDiarias(valor)).toThrow();
    }
  });
});