// src/utils/agendaSemanal.js
// Grade da Agenda da semana (VisaoAgenda) e o que entra nela. Funções puras.
import { HORA_FIM, HORA_INICIO } from "../constants.js";
import { parseISO, toISO } from "./afazeres.js";
import { cadeiraEstaAtivaNaData, corVisivel, estaAtivoNaData } from "./calendario.js";
import { chaveAula, chaveRotina } from "./projecao.js";

// Com poucas horas a grade ficaria com blocos gigantes; abaixo disso ela
// cresce para os lados (primeiro para o fim do dia).
export const MIN_HORAS_GRADE = 8;

function horaDecimal(hhmm) {
  const casou = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? "").trim());
  return casou ? Number(casou[1]) + Number(casou[2]) / 60 : NaN;
}

/**
 * Faixa de horas mostrada: só do primeiro início ao último fim (em horas
 * cheias), dentro de 06h–23h. Antes eram sempre as 17 horas, e no celular
 * deitado (grade girada) isso dava ~19px por hora; cortando as manhãs e
 * noites vazias, os blocos ficam maiores sem deformar a semana.
 * Sem blocos (ou horários inválidos) ⇒ 06h–23h.
 */
export function faixaDeHoras(blocos) {
  let ini = Infinity;
  let fim = -Infinity;
  for (const b of blocos || []) {
    const i = horaDecimal(b.inicio);
    const f = horaDecimal(b.fim);
    if (Number.isFinite(i)) ini = Math.min(ini, i);
    if (Number.isFinite(f)) fim = Math.max(fim, f);
  }
  if (!Number.isFinite(ini) || !Number.isFinite(fim)) return { inicio: HORA_INICIO, fim: HORA_FIM };
  let inicio = Math.max(HORA_INICIO, Math.min(HORA_FIM - 1, Math.floor(ini)));
  let final = Math.min(HORA_FIM, Math.max(inicio + 1, Math.ceil(fim)));
  const falta = Math.min(MIN_HORAS_GRADE, HORA_FIM - HORA_INICIO) - (final - inicio);
  if (falta > 0) {
    const depois = Math.min(falta, HORA_FIM - final);
    final += depois;
    inicio -= falta - depois;
  }
  return { inicio, fim: final };
}

/** Posição vertical (0–100%) de "HH:MM" numa grade de `inicio` a `fim` horas. */
export function percentualNaGrade(hhmm, inicio, fim) {
  const frac = (horaDecimal(hhmm) - inicio) / (fim - inicio);
  return Number.isFinite(frac) ? Math.max(0, Math.min(1, frac)) * 100 : 0;
}

// Compromisso sem hora de fim ocupa 1 h na grade (sem passar da meia-noite).
export const DURACAO_PADRAO_MIN = 60;

function somarMinutos(hhmm, minutos) {
  const h = horaDecimal(hhmm);
  if (!Number.isFinite(h)) return "";
  const total = Math.min(Math.round(h * 60) + minutos, 24 * 60 - 1);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Datas (YYYY-MM-DD) de segunda a domingo da semana de `hojeISO`. */
export function datasDaSemana(hojeISO) {
  const hoje = parseISO(hojeISO);
  const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - ((hoje.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) =>
    toISO(new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + i)),
  );
}

const horarioValido = (h) => h && Number.isInteger(h.dia) && h.dia >= 0 && h.dia <= 6 && h.inicio && h.fim;

/**
 * Tudo que realmente acontece na SEMANA de `hojeISO` (seg–dom), para a
 * Agenda da semana. Não depende do período selecionado: entram as cadeiras
 * de todos os períodos e as rotinas, cada horário checado na data do seu dia
 * nesta semana contra a vigência (dataInicio/dataFim) — o que já terminou
 * (ou ainda não começou) some. Ocorrências removidas da agenda
 * (eventosExcluidos) também não aparecem. Compromissos pontuais entram só se
 * a data cai nesta semana (excluir um compromisso apaga o item, não há
 * chave a checar); sem hora de fim, ocupam DURACAO_PADRAO_MIN.
 * `filtros` desligados (false) tiram a fonte inteira.
 */
export function blocosDaSemana(
  { cadeiras = [], rotinas = [], compromissos = [], eventosExcluidos = [] } = {},
  hojeISO,
  filtros = {},
) {
  const datas = datasDaSemana(hojeISO);
  const excluidos = new Set(eventosExcluidos);
  const blocos = [];

  if (filtros.cadeiras !== false) {
    cadeiras.forEach((c) => {
      (c.horarios || []).filter(horarioValido).forEach((h) => {
        const data = datas[h.dia];
        if (!cadeiraEstaAtivaNaData(c, data) || excluidos.has(chaveAula(data, c, h))) return;
        blocos.push({
          ...h,
          chave: `cadeira|${c.id}|${h.id}`,
          data,
          tipo: "cadeira",
          origemId: c.id,
          origemNome: c.nome,
          cor: corVisivel(c.cor),
        });
      });
    });
  }

  if (filtros.rotinas !== false) {
    rotinas.forEach((r) => {
      (r.horarios || []).filter(horarioValido).forEach((h) => {
        const data = datas[h.dia];
        if (!estaAtivoNaData(r, data) || excluidos.has(chaveRotina(data, r, h))) return;
        blocos.push({
          ...h,
          chave: `rotina|${r.id}|${h.id}`,
          data,
          tipo: "rotina",
          origemId: r.id,
          origemNome: r.nome,
          cor: corVisivel(r.cor),
        });
      });
    });
  }

  if (filtros.compromissos !== false) {
    compromissos.forEach((c) => {
      const dia = datas.indexOf(c?.data);
      if (dia === -1 || !Number.isFinite(horaDecimal(c.inicio))) return;
      const fimValido = Number.isFinite(horaDecimal(c.fim)) && c.fim > c.inicio;
      blocos.push({
        id: c.id,
        chave: `compromisso|${c.id}`,
        data: c.data,
        dia,
        inicio: c.inicio,
        fim: fimValido ? c.fim : somarMinutos(c.inicio, DURACAO_PADRAO_MIN),
        tipo: "compromisso",
        origemId: c.id,
        origemNome: c.nome,
        cor: corVisivel(c.cor),
        feito: !!c.feito,
      });
    });
  }

  return blocos;
}
