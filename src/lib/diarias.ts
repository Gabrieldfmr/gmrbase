import { z } from "zod";

export function alteracaoDiarias(valor: string) {
  const diarias = z.number().positive("Informe uma quantidade de diárias maior que zero")
    .parse(Number(valor.trim().replace(",", ".")));
  return { diarias };
}