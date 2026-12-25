// ESP-14 (2026-12-25): tabela de decisao da aliquota da multa estimada.
// Condicoes: grau de infracao (leve, media, grave, invalido) e grau do
// dano (0, 3, fora da faixa, nao finito). Colunas viaveis: 3 graus por
// 2 extremos = 6, mais clamp acima, clamp abaixo, nao finito e grau
// invalido = 10 colunas, todas exercidas abaixo. Cobertura: 10 de 10.
import { describe, expect, it } from "vitest";
import { rateBpsFor } from "../src/engine/fine.js";

describe("tabela de decisao: rateBpsFor", () => {
  const colunas: Array<[string, number, number]> = [
    ["leve", 0, 8], ["leve", 3, 15],
    ["media", 0, 13], ["media", 3, 50],
    ["grave", 0, 45], ["grave", 3, 150],
  ];
  for (const [grau, dano, esperado] of colunas) {
    it(`${grau} com dano ${dano} da ${esperado} bps`, () => {
      expect(rateBpsFor(grau as never, dano)).toBe(esperado);
    });
  }
  it("dano acima de 3 e limitado ao teto da faixa", () => {
    expect(rateBpsFor("grave", 99)).toBe(150);
  });
  it("dano negativo e limitado ao piso da faixa", () => {
    expect(rateBpsFor("leve", -2)).toBe(8);
  });
  it("dano nao finito cai no piso, sem propagar NaN", () => {
    expect(rateBpsFor("media", Number.NaN)).toBe(13);
  });
  it("grau invalido e recusado com TypeError", () => {
    expect(() => rateBpsFor("gravissimo" as never, 1)).toThrow(TypeError);
  });
});
