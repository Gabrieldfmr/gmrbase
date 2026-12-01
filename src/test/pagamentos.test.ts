import { describe, it, expect } from "vitest";
import { totalPagamento } from "@/lib/pagamentos";
describe("total", () => {
  it("multiplica diárias pelo valor da diária", () => {
    expect(totalPagamento(5, 150)).toBe(750);
    expect(totalPagamento(2.5, 120.5)).toBe(301.25);
  });
});
