import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { agruparPorObra, brl, totalPagamento } from "@/lib/pagamentos";

export type PagamentoPDF = {
  data: string;
  nome: string;
  cpf: string;
  chave_pix: string;
  banco: string;
  diarias: number;
  valor_diaria: number;
  pago: boolean;
  obras: { nome: string } | null;
};

const linhaPDF = (p: PagamentoPDF) => [
  p.data.split("-").reverse().join("/"), p.obras?.nome ?? "—", p.nome,
  p.cpf || "—", p.chave_pix || "—", p.banco || "—",
  String(p.diarias), brl(p.valor_diaria), brl(totalPagamento(p.diarias, p.valor_diaria)),
  p.pago ? "Pago" : "Pendente",
];

export function dadosPlanilhaPDF(pagamentos: PagamentoPDF[]) {
  return {
    linhas: pagamentos.map(linhaPDF),
    grupos: agruparPorObra(pagamentos).map((g) => ({
      obra: g.obra,
      total: g.total,
      linhas: g.pagamentos.map(linhaPDF),
    })),
    total: pagamentos.reduce((s, p) => s + totalPagamento(p.diarias, p.valor_diaria), 0),
  };
}

export function gerarPlanilhaPDF(pagamentos: PagamentoPDF[], obra: string, dia: string) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const { grupos, total } = dadosPlanilhaPDF(pagamentos);
  doc.setProperties({ title: "MR Materiais — Planilha de pagamentos", author: "MR Materiais" });
  autoTable(doc, {
    head: [["Data", "Obra", "Funcionário", "CPF", "Chave PIX", "Banco", "Diárias", "Valor diária", "Total", "Situação"]],
    body: grupos.length
      ? grupos.flatMap((g) => [
          [{ content: `${g.obra}  ·  ${g.linhas.length} pagamento(s)  ·  ${brl(g.total)}`, colSpan: 10,
             styles: { fontStyle: "bold", fillColor: [240, 240, 240], textColor: [0, 0, 0] } }],
          ...g.linhas,
        ])
      : [[{ content: "Nenhum pagamento neste período", colSpan: 10 }]],
    foot: [[{ content: dia ? "Total do dia" : "Total", colSpan: 8 }, brl(total), ""]],
    showFoot: "lastPage",
    theme: "grid",
    margin: { top: 40, bottom: 18, left: 12, right: 12 },
    styles: { font: "helvetica", fontSize: 7.5, cellPadding: 2, overflow: "linebreak" },
    headStyles: { fontStyle: "bold", fillColor: false, textColor: doc.getTextColor() },
    footStyles: { fontStyle: "bold", fillColor: false, textColor: doc.getTextColor() },
    columnStyles: {
      0: { cellWidth: 20 }, 1: { cellWidth: 24 }, 2: { cellWidth: 40 },
      3: { cellWidth: 26 }, 4: { cellWidth: 43 }, 5: { cellWidth: 27 },
      6: { cellWidth: 13, halign: "right" }, 7: { cellWidth: 27, halign: "right" },
      8: { cellWidth: 28, halign: "right" }, 9: { cellWidth: 25 },
    },
    rowPageBreak: "avoid",
    didDrawPage: () => {
      // Logo de exemplo (trocar pelo logo real depois)
      doc.setFillColor(234, 88, 12);
      doc.roundedRect(12, 8, 22, 22, 3, 3, "F");
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(1.6);
      doc.lines([[7.5, -6], [7.5, 6]], 15.5, 18);
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("MR", 23, 27, { align: "center" });
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(18);
      doc.text("MR Materiais para Construção", 38, 16);
      doc.setFontSize(11);
      doc.text("Planilha de pagamentos", 38, 23);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(doc.splitTextToSize(`Obra: ${obra} | ${pagamentos.length} pagamento(s)`, 170), 38, 29);
      // Data em destaque
      const dataTxt = (dia || new Date().toLocaleDateString("sv-SE")).split("-").reverse().join("/");
      doc.setFillColor(234, 88, 12);
      doc.roundedRect(230, 8, 55, 22, 3, 3, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(dia ? "DIA" : "DATA", 257.5, 14, { align: "center" });
      doc.setFontSize(18);
      doc.text(dataTxt, 257.5, 25, { align: "center" });
      doc.setTextColor(0, 0, 0);
    },
  });
  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Página ${pagina} de ${paginas}`, 285, 201, { align: "right" });
  }
  return doc.output("blob");
}

export async function entregarPDF(blob: Blob, nome: string) {
  const file = new File([blob], nome, { type: "application/pdf" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Planilha de pagamentos" });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}