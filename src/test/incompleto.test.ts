import { describe, expect, it } from "vitest";
import { funcionariosSemDias, obrasIncompletas } from "@/lib/pagamentos";

const funcs = [{ id: "a", obra_id: "o1" }, { id: "b", obra_id: "o1" }, { id: "c", obra_id: "o2" }];
describe("pagamento incompleto", () => {
  it("lista quem ainda não teve os dias informados", () => {
    const pags = [{ funcionario_id: "a", obra_id: "o1", data: "2026-11-30" }];
    expect(funcionariosSemDias(funcs, pags, "o1", "2026-11-30").map((f) => f.id)).toEqual(["b"]);
  });
  it("obra com funcionário faltando no último dia fica incompleta", () => {
    const pags = [{ funcionario_id: "a", obra_id: "o1", data: "2026-11-30" }, { funcionario_id: "c", obra_id: "o2", data: "2026-11-30" }];
    expect(obrasIncompletas(funcs, pags)).toEqual([{ obraId: "o1", data: "2026-11-30", faltam: 1 }]);
  });
});
