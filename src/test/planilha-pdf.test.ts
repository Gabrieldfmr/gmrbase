import { describe, expect, it } from "vitest";
import { dadosPlanilhaPDF, gerarPlanilhaPDF, type PagamentoPDF } from "@/lib/planilha-pdf";
import { filtrarPorDia } from "@/lib/pagamentos";

const pagamentos: PagamentoPDF[] = [
  { data: "2026-11-30", nome: "José", cpf: "", chave_pix: "jose@example.com", banco: "Exemplo", diarias: 3, valor_diaria: 250, pago: false, obras: { nome: "Casa" } },
  { data: "2026-11-29", nome: "Maria", cpf: "", chave_pix: "maria@example.com", banco: "Exemplo", diarias: 2, valor_diaria: 200, pago: true, obras: { nome: "Casa" } },
];

describe("exportação da planilha", () => {
  it("exporta somente o dia selecionado e calcula o total desses pagamentos", () => {
    const dados = dadosPlanilhaPDF(filtrarPorDia(pagamentos, "2026-11-30"));
    expect(dados.linhas).toHaveLength(1);
    expect(dados.linhas[0]?.[2]).toBe("José");
    expect(dados.total).toBe(750);
  });
  it("calcula o total geral sem armazenar totais individuais", () => {
    expect(dadosPlanilhaPDF(pagamentos).total).toBe(1150);
  });
  it("gera um arquivo PDF não vazio", () => {
    const pdf = gerarPlanilhaPDF(pagamentos, "Casa", "");
    expect(pdf.type).toBe("application/pdf");
    expect(pdf.size).toBeGreaterThan(1000);
  });
});