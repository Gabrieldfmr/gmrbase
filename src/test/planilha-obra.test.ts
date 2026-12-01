import { describe, expect, it } from "vitest";
import { agruparPorObra } from "@/lib/pagamentos";
import { dadosPlanilhaPDF, type PagamentoPDF } from "@/lib/planilha-pdf";

const pags = [
  { id: "1", obras: { nome: "Casa Azul" }, diarias: 2, valor_diaria: 200 },
  { id: "2", obras: { nome: "Obra B" }, diarias: 3, valor_diaria: 250 },
  { id: "3", obras: { nome: "Casa Azul" }, diarias: 1, valor_diaria: 100 },
  { id: "4", obras: null, diarias: 4, valor_diaria: 100 },
];

describe("planilha agrupada por obra", () => {
  it("mostra cada obra uma vez, com os pagamentos daquela obra em sequência", () => {
    const grupos = agruparPorObra(pags);
    expect(grupos.map((g) => g.obra)).toEqual(["Casa Azul", "Obra B", "Sem obra"]);
    expect(grupos[0]?.pagamentos.map((p) => p.id)).toEqual(["1", "3"]);
    expect(grupos[1]?.pagamentos.map((p) => p.id)).toEqual(["2"]);
  });

  it("soma o total de cada obra sem armazenar totais", () => {
    const grupos = agruparPorObra(pags);
    expect(grupos[0]?.total).toBe(500);
    expect(grupos[1]?.total).toBe(750);
    expect(grupos[2]?.total).toBe(400);
  });

  it("não cria grupo quando não há pagamento", () => {
    expect(agruparPorObra([])).toEqual([]);
  });
});

const pdfPagamentos: PagamentoPDF[] = [
  { data: "2026-11-30", nome: "José", cpf: "", chave_pix: "jose@example.com", banco: "Exemplo", diarias: 3, valor_diaria: 250, pago: false, obras: { nome: "Casa" } },
  { data: "2026-11-29", nome: "Maria", cpf: "", chave_pix: "maria@example.com", banco: "Exemplo", diarias: 2, valor_diaria: 200, pago: true, obras: { nome: "Reforma" } },
];

describe("PDF agrupado por obra", () => {
  it("agrupa as linhas do PDF por obra, com um total por obra", () => {
    const grupos = dadosPlanilhaPDF(pdfPagamentos).grupos;
    expect(grupos.map((g) => g.obra)).toEqual(["Casa", "Reforma"]);
    expect(grupos[0]?.linhas).toHaveLength(1);
    expect(grupos[0]?.total).toBe(750);
    expect(grupos[1]?.total).toBe(400);
  });
});
