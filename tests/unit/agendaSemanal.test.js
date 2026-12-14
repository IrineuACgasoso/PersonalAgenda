import { describe, expect, it } from "vitest";
import {
  blocosDaSemana,
  datasDaSemana,
  faixaDeHoras,
  percentualNaGrade,
  MIN_HORAS_GRADE,
} from "../../src/utils/agendaSemanal.js";
import { chaveAula, chaveRotina } from "../../src/utils/projecao.js";
import { cadeira, compromisso, horario, rotina } from "../fixtures/fabricas.js";
import { HORA_FIM, HORA_INICIO } from "../../src/constants.js";

const bloco = (inicio, fim) => ({ inicio, fim });

describe("faixaDeHoras (Agenda da semana)", () => {
  it("sem blocos ⇒ grade inteira 06h–23h", () => {
    expect(faixaDeHoras([])).toEqual({ inicio: HORA_INICIO, fim: HORA_FIM });
    expect(faixaDeHoras(undefined)).toEqual({ inicio: HORA_INICIO, fim: HORA_FIM });
  });

  it("corta manhãs e noites vazias, em horas cheias", () => {
    expect(faixaDeHoras([bloco("07:30", "09:10"), bloco("13:00", "16:50")])).toEqual({ inicio: 7, fim: 17 });
  });

  it("garante o mínimo de horas, crescendo primeiro para o fim do dia", () => {
    expect(faixaDeHoras([bloco("08:00", "10:00")])).toEqual({ inicio: 8, fim: 8 + MIN_HORAS_GRADE });
    // Perto das 23h não dá para crescer para baixo: cresce para cima.
    expect(faixaDeHoras([bloco("21:00", "22:30")])).toEqual({ inicio: HORA_FIM - MIN_HORAS_GRADE, fim: HORA_FIM });
  });

  it("fica dentro de 06h–23h mesmo com horários fora", () => {
    expect(faixaDeHoras([bloco("05:00", "23:59")])).toEqual({ inicio: HORA_INICIO, fim: HORA_FIM });
  });

  it("ignora horários inválidos", () => {
    expect(faixaDeHoras([bloco("", "x"), bloco("09:00", "18:00")])).toEqual({ inicio: 9, fim: 18 });
    expect(faixaDeHoras([bloco("", "")])).toEqual({ inicio: HORA_INICIO, fim: HORA_FIM });
  });
});

describe("percentualNaGrade", () => {
  it("posiciona proporcionalmente à faixa", () => {
    expect(percentualNaGrade("08:00", 8, 18)).toBe(0);
    expect(percentualNaGrade("13:00", 8, 18)).toBe(50);
    expect(percentualNaGrade("18:00", 8, 18)).toBe(100);
  });

  it("limita a 0–100% e trata lixo como 0", () => {
    expect(percentualNaGrade("06:00", 8, 18)).toBe(0);
    expect(percentualNaGrade("23:00", 8, 18)).toBe(100);
    expect(percentualNaGrade("", 8, 18)).toBe(0);
  });
});

describe("blocosDaSemana (Agenda da semana: o que realmente acontece nesta semana)", () => {
  // Semana de 18/11/2026 (quarta): seg 16 … dom 22.
  const HOJE = "2026-11-18";
  const chaves = (dados, filtros) =>
    blocosDaSemana(dados, HOJE, filtros)
      .map((b) => b.chave)
      .sort();

  it("datasDaSemana: segunda a domingo; domingo pertence à semana da segunda anterior", () => {
    expect(datasDaSemana(HOJE)).toEqual([
      "2026-11-16",
      "2026-11-17",
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
    expect(datasDaSemana("2026-11-22")[0]).toBe("2026-11-16");
    expect(datasDaSemana("2026-11-23")[0]).toBe("2026-11-23");
  });

  it("rotina: cada horário checado na data do seu dia nesta semana (vigência)", () => {
    const r = rotina({ id: "r", horarios: [horario({ id: "seg", dia: 0 }), horario({ id: "sex", dia: 4 })] });
    const ids = (extra, hoje = HOJE) => blocosDaSemana({ rotinas: [{ ...r, ...extra }] }, hoje).map((b) => b.id);
    expect(ids({})).toEqual(["seg", "sex"]);
    expect(ids({ dataInicio: "2026-11-19" })).toEqual(["sex"]);
    expect(ids({ dataFim: "2026-11-19" })).toEqual(["seg"]);
    expect(ids({ dataFim: "2026-11-01" })).toEqual([]);
    expect(ids({ dataInicio: "2026-11-20" }, "2026-11-22")).toEqual(["sex"]);
  });

  it("cadeira: some depois do fim (e antes do início), de qualquer período", () => {
    const h = horario({ id: "qui", dia: 3 }); // 19/11
    const c = (extra) => cadeira({ id: "c", periodoId: "outro", horarios: [h], ...extra });
    expect(chaves({ cadeiras: [c({})] })).toEqual(["cadeira|c|qui"]);
    expect(chaves({ cadeiras: [c({ dataFim: "2026-11-19" })] })).toEqual(["cadeira|c|qui"]);
    expect(chaves({ cadeiras: [c({ dataFim: "2026-11-18" })] })).toEqual([]);
    expect(chaves({ cadeiras: [c({ dataInicio: "2026-11-20" })] })).toEqual([]);
  });

  it("ocorrência removida da agenda (eventosExcluidos) não aparece", () => {
    const h = horario({ id: "seg", dia: 0 });
    const c = cadeira({ id: "c", horarios: [h] });
    const r = rotina({ id: "r", horarios: [h] });
    const dados = { cadeiras: [c], rotinas: [r] };
    expect(chaves(dados)).toEqual(["cadeira|c|seg", "rotina|r|seg"]);
    const excluidos = [chaveAula("2026-11-16", c, h), chaveRotina("2026-11-16", r, h)];
    expect(chaves({ ...dados, eventosExcluidos: excluidos })).toEqual([]);
    // Excluir a de outra semana não afeta esta.
    expect(chaves({ ...dados, eventosExcluidos: [chaveAula("2026-11-09", c, h)] })).toHaveLength(2);
  });

  it("compromisso: só os desta semana, no dia certo; sem fim ⇒ 1 h", () => {
    const comps = [
      compromisso({ id: "sex", data: "2026-11-20", inicio: "14:00", fim: "15:30" }),
      compromisso({ id: "semfim", data: "2026-11-22", inicio: "09:15" }),
      compromisso({ id: "antes", data: "2026-11-15" }),
      compromisso({ id: "depois", data: "2026-11-23" }),
    ];
    const blocos = blocosDaSemana({ compromissos: comps }, HOJE);
    expect(blocos.map((b) => [b.id, b.dia, b.inicio, b.fim])).toEqual([
      ["sex", 4, "14:00", "15:30"],
      ["semfim", 6, "09:15", "10:15"],
    ]);
  });

  it("compromisso: fim inválido vira 1 h e nunca passa da meia-noite", () => {
    const fim = (extra) => blocosDaSemana({ compromissos: [compromisso(extra)] }, HOJE)[0].fim;
    expect(fim({ inicio: "10:00", fim: "09:00" })).toBe("11:00");
    expect(fim({ inicio: "23:30" })).toBe("23:59");
    expect(blocosDaSemana({ compromissos: [compromisso({ inicio: "" })] }, HOJE)).toEqual([]);
  });

  it("filtros desligados tiram a fonte inteira", () => {
    const dados = {
      cadeiras: [cadeira({ id: "c", horarios: [horario({ id: "h" })] })],
      rotinas: [rotina({ id: "r", horarios: [horario({ id: "h" })] })],
      compromissos: [compromisso({ id: "x" })],
    };
    expect(chaves(dados)).toHaveLength(3);
    expect(chaves(dados, { cadeiras: false, rotinas: false })).toEqual(["compromisso|x"]);
    expect(chaves(dados, { compromissos: false })).toEqual(["cadeira|c|h", "rotina|r|h"]);
  });
});
