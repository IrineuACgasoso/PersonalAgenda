// src/utils/projetos.js
//
// PURO. Projetos pessoais/da faculdade (VisaoProjetos, TelaProjeto): um
// repositório de ideias organizado como PASTAS. O projeto é a raiz; módulos
// são pastas (podem ter submódulos: Login › Autenticação) e as ideias são os
// "arquivos" de uma pasta. Cada projeto guarda os próprios módulos e ideias
// em listas planas (a árvore sai do `paiId`), então editar/excluir é sempre
// um único `.map()` no projeto pelo id — nunca "remover + adicionar".
//
//   projetos[] { id, titulo, cor, link?, criadoEm, modulos[], ideias[] }
//     modulos[] { id, nome, paiId? }   ← sem paiId = direto no projeto
//     ideias[]  { id, titulo, descricao?, urgencia 1|2|3, moduloId?, feito, concluidoEm?, criadoEm }
//                                      ← sem moduloId = direto no projeto
//
// Opcional no doc (fora das Rules, sem migração): ausente ⇒ [].
// ATENÇÃO: campo novo em projeto/módulo/ideia ⇒ registrar na sanitização abaixo.

import { CORES } from "../constants.js";
import { corVisivel } from "./calendario.js";
import { normalizarUrl } from "./links.js";

const ehObjeto = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const listaDeObjetos = (v) => (Array.isArray(v) ? v.filter(ehObjeto) : []);
const texto = (v) => (typeof v === "string" ? v : "");
const textoOpcional = (v) => (typeof v === "string" && v.trim() ? v : undefined);
const numeroOpcional = (v) => (Number(v) > 0 ? Number(v) : undefined);

export const URGENCIAS = [3, 2, 1];
export const urgenciaValida = (n) => (n === 1 || n === 2 || n === 3 ? n : 1);

/* ---------- sanitização (chamada pelo sanitizarDados) ---------- */

function sanitizarIdeia(i, idsModulos) {
  return {
    ...i,
    titulo: texto(i.titulo),
    descricao: textoOpcional(i.descricao),
    urgencia: urgenciaValida(i.urgencia),
    // Módulo excluído (ou de lixo) ⇒ a ideia fica "sem módulo", nunca some.
    moduloId: typeof i.moduloId === "string" && idsModulos.has(i.moduloId) ? i.moduloId : undefined,
    feito: !!i.feito,
    concluidoEm: i.feito ? numeroOpcional(i.concluidoEm) : undefined,
    criadoEm: numeroOpcional(i.criadoEm),
  };
}

/**
 * `paiId` só sobrevive se aponta para outro módulo que existe e não fecha um
 * ciclo (A dentro de B dentro de A): o ciclo é quebrado no primeiro módulo da
 * lista que cai nele, que vai para a raiz. Nada some, só sobe de nível.
 */
function sanitizarModulos(lista) {
  const modulos = listaDeObjetos(lista).filter((m) => m.id);
  const ids = new Set(modulos.map((m) => m.id));
  const valido = (m) => typeof m.paiId === "string" && m.paiId !== m.id && ids.has(m.paiId);
  const pai = new Map(modulos.map((m) => [m.id, valido(m) ? m.paiId : undefined]));
  for (const m of modulos) {
    const vistos = new Set([m.id]);
    for (let atual = pai.get(m.id); atual; atual = pai.get(atual)) {
      if (vistos.has(atual)) {
        pai.set(m.id, undefined);
        break;
      }
      vistos.add(atual);
    }
  }
  return modulos.map((m) => ({ ...m, nome: texto(m.nome), paiId: pai.get(m.id) }));
}

export function sanitizarProjetos(valor) {
  return listaDeObjetos(valor)
    .filter((p) => p.id)
    .map((p) => {
      const modulos = sanitizarModulos(p.modulos);
      const ids = new Set(modulos.map((m) => m.id));
      return {
        ...p,
        titulo: texto(p.titulo),
        cor: typeof p.cor === "string" && p.cor ? p.cor : undefined,
        link: textoOpcional(p.link),
        criadoEm: numeroOpcional(p.criadoEm),
        modulos,
        ideias: listaDeObjetos(p.ideias)
          .filter((i) => i.id)
          .map((i) => sanitizarIdeia(i, ids)),
      };
    });
}

/** Backup de antes da tela Projetos não tem o campo: mantém os atuais (como o currículo). */
export function projetosDoBackup(backup, atual) {
  return { projetos: Array.isArray(backup?.projetos) ? backup.projetos : atual?.projetos || [] };
}

// Cor quase preta some no fundo escuro (#55): só a exibição clareia.
export const corDoProjeto = (p) => corVisivel(p?.cor || CORES[0]);

/* ---------- validação dos formulários ---------- */

export function erroDoProjeto({ titulo, link }) {
  if (!String(titulo || "").trim()) return "Dê um nome ao projeto.";
  const l = String(link || "").trim();
  if (l && /\s/.test(l)) return "O link não pode ter espaços.";
  if (l && /^[a-z][a-z0-9+.-]*:/i.test(l) && !/^https?:\/\//i.test(l)) return "Use um link http:// ou https://.";
  return null;
}

/** O que o usuário digita sem esquema ("github.com/eu/app") vira https; vazio some. */
export function linkDoProjeto(link) {
  const l = String(link || "").trim();
  return l ? normalizarUrl(l) : undefined;
}

/** "github.com/eu/app" a partir do link (sem esquema, sem "www.", sem barra final). */
export function textoDoLink(link) {
  return String(link || "")
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
}

export const erroDaIdeia = ({ titulo }) => (String(titulo || "").trim() ? null : "Descreva a ideia.");

/** `irmaos` = módulos da mesma pasta (o mesmo nome pode existir em pastas diferentes). */
export function erroDoModulo(nome, irmaos, idAtual) {
  const n = String(nome || "").trim();
  if (!n) return "Dê um nome ao módulo.";
  const igual = (irmaos || []).some((m) => m.id !== idAtual && m.nome.trim().toLowerCase() === n.toLowerCase());
  return igual ? "Já existe um módulo com esse nome aqui." : null;
}

/* ---------- árvore de pastas (pasta = id do módulo; null = raiz do projeto) ---------- */

const pastaDe = (id) => id || null;

/** Módulos que estão direto dentro da pasta, na ordem em que foram criados. */
export const submodulos = (projeto, pastaId = null) =>
  (projeto?.modulos || []).filter((m) => pastaDe(m.paiId) === pastaDe(pastaId));

/** A pasta e tudo que está abaixo dela (ids de módulos). */
function pastasAbaixo(projeto, pastaId) {
  const dentro = new Set([pastaId]);
  // Repete até parar de crescer: não depende da ordem da lista e não trava em ciclo.
  for (let cresceu = true; cresceu;) {
    cresceu = false;
    for (const m of projeto?.modulos || []) {
      if (m.paiId && dentro.has(m.paiId) && !dentro.has(m.id)) {
        dentro.add(m.id);
        cresceu = true;
      }
    }
  }
  return dentro;
}

/**
 * Progresso da pasta: conta as ideias dela E de todos os submódulos (a pasta
 * de cima sempre soma as de baixo). `null` = o projeto inteiro.
 */
export function progressoDaPasta(projeto, pastaId = null) {
  const dentro = pastaId === null ? null : pastasAbaixo(projeto, pastaId);
  const ideias = (projeto?.ideias || []).filter((i) => !dentro || dentro.has(i.moduloId));
  return { concluidas: ideias.filter((i) => i.feito).length, total: ideias.length };
}

/** 0–100 para a barrinha (pasta vazia = 0). */
export const porcentagem = ({ concluidas, total }) => (total ? Math.round((concluidas / total) * 100) : 0);

/** Da raiz até a pasta: [Login, Autenticação]. Pasta que sumiu ⇒ []. */
export function caminhoDaPasta(projeto, pastaId) {
  const porId = new Map((projeto?.modulos || []).map((m) => [m.id, m]));
  const caminho = [];
  for (let m = porId.get(pastaId); m && !caminho.includes(m); m = porId.get(m.paiId)) caminho.unshift(m);
  return caminho;
}

/** Opções do seletor de pasta da ideia, em ordem de árvore: "Login › Autenticação". */
export function opcoesDePasta(projeto) {
  const opcoes = [];
  const visitar = (pastaId, prefixo) => {
    for (const m of submodulos(projeto, pastaId)) {
      const rotulo = prefixo ? `${prefixo} › ${m.nome}` : m.nome;
      opcoes.push({ id: m.id, rotulo });
      visitar(m.id, rotulo);
    }
  };
  visitar(null, "");
  return opcoes;
}

/* ---------- lista e ordem das ideias ---------- */

// Urgência ↓; empate: a mais antiga primeiro (a ordem não pula ao criar outra).
export function compararIdeias(a, b) {
  return b.urgencia - a.urgencia || (a.criadoEm || 0) - (b.criadoEm || 0);
}

/**
 * Ideias que estão DIRETO na pasta (`null` = raiz do projeto; as dos
 * submódulos ficam dentro deles), separadas em pendentes (urgência ↓) e
 * concluídas (mais recente primeiro).
 */
export function ideiasDaPasta(projeto, pastaId = null) {
  const ideias = (projeto?.ideias || []).filter((i) => pastaDe(i.moduloId) === pastaDe(pastaId));
  return {
    pendentes: ideias.filter((i) => !i.feito).sort(compararIdeias),
    concluidas: ideias.filter((i) => i.feito).sort((a, b) => (b.concluidoEm || 0) - (a.concluidoEm || 0)),
  };
}

/* ---------- edição (updaters do persist: recebem e devolvem o AppData) ---------- */

function comProjeto(dados, idProjeto, mudar) {
  const projetos = dados.projetos || [];
  // Projeto excluído enquanto isso (outro aparelho, "Desfazer" antigo): não muda nada.
  if (!projetos.some((p) => p.id === idProjeto)) return dados;
  return { ...dados, projetos: projetos.map((p) => (p.id === idProjeto ? mudar(p) : p)) };
}

/** Cria (id novo) ou edita (id existente) título/cor/link. Módulos e ideias não mudam aqui. */
export function salvarProjeto(dados, { id, titulo, cor, link }, agora) {
  const projetos = dados.projetos || [];
  const campos = { titulo: String(titulo).trim(), cor, link: linkDoProjeto(link) };
  if (!projetos.some((p) => p.id === id)) {
    return { ...dados, projetos: [...projetos, { id, ...campos, criadoEm: agora, modulos: [], ideias: [] }] };
  }
  return { ...dados, projetos: projetos.map((p) => (p.id === id ? { ...p, ...campos } : p)) };
}

export function excluirProjeto(dados, id) {
  const projetos = dados.projetos || [];
  const indice = projetos.findIndex((p) => p.id === id);
  if (indice === -1) return { dados, removido: null };
  return {
    removido: { item: projetos[indice], indice },
    dados: { ...dados, projetos: projetos.filter((p) => p.id !== id) },
  };
}

/** Cria ou edita uma ideia. Concluir/desmarcar é em `alternarIdeia`. */
export function salvarIdeia(dados, idProjeto, ideia, agora) {
  return comProjeto(dados, idProjeto, (p) => {
    const moduloId = p.modulos.some((m) => m.id === ideia.moduloId) ? ideia.moduloId : undefined;
    const campos = {
      titulo: String(ideia.titulo).trim(),
      descricao: textoOpcional(ideia.descricao?.trim()),
      urgencia: urgenciaValida(ideia.urgencia),
      moduloId,
    };
    if (!p.ideias.some((i) => i.id === ideia.id)) {
      return { ...p, ideias: [...p.ideias, { id: ideia.id, ...campos, feito: false, criadoEm: agora }] };
    }
    return { ...p, ideias: p.ideias.map((i) => (i.id === ideia.id ? { ...i, ...campos } : i)) };
  });
}

export function alternarIdeia(dados, idProjeto, idIdeia, agora) {
  return comProjeto(dados, idProjeto, (p) => ({
    ...p,
    ideias: p.ideias.map((i) => {
      if (i.id !== idIdeia) return i;
      // Desmarcar tira o `concluidoEm` (undefined é removido no sanitizarDados, #43).
      return i.feito ? { ...i, feito: false, concluidoEm: undefined } : { ...i, feito: true, concluidoEm: agora };
    }),
  }));
}

export function excluirIdeia(dados, idProjeto, idIdeia) {
  const projeto = (dados.projetos || []).find((p) => p.id === idProjeto);
  const indice = projeto ? projeto.ideias.findIndex((i) => i.id === idIdeia) : -1;
  if (indice === -1) return { dados, removido: null };
  return {
    removido: { item: projeto.ideias[indice], indice },
    dados: comProjeto(dados, idProjeto, (p) => ({ ...p, ideias: p.ideias.filter((i) => i.id !== idIdeia) })),
  };
}

/** Desfazer: volta na posição original, sem duplicar; o módulo dela pode ter sumido nesse meio-tempo. */
export function devolverIdeia(dados, idProjeto, { item, indice }) {
  return comProjeto(dados, idProjeto, (p) => {
    if (p.ideias.some((i) => i.id === item.id)) return p;
    const moduloId = p.modulos.some((m) => m.id === item.moduloId) ? item.moduloId : undefined;
    const ideias = [...p.ideias];
    ideias.splice(Math.min(indice, ideias.length), 0, { ...item, moduloId });
    return { ...p, ideias };
  });
}

/**
 * Cria (dentro de `paiId`; vazio = direto no projeto) ou renomeia. Renomear
 * não muda o módulo de pasta. Pasta de cima que sumiu ⇒ nasce na raiz.
 */
export function salvarModulo(dados, idProjeto, { id, nome, paiId }) {
  return comProjeto(dados, idProjeto, (p) => {
    const n = String(nome).trim();
    if (!p.modulos.some((m) => m.id === id)) {
      const pai = p.modulos.some((m) => m.id === paiId) ? paiId : undefined;
      return { ...p, modulos: [...p.modulos, { id, nome: n, paiId: pai }] };
    }
    return { ...p, modulos: p.modulos.map((m) => (m.id === id ? { ...m, nome: n } : m)) };
  });
}

/**
 * Exclui o módulo; o que estava dentro dele (ideias E submódulos) NÃO é
 * apagado: sobe para a pasta de cima. `removido` guarda quem era dele para o
 * "Desfazer" devolver tudo.
 */
export function excluirModulo(dados, idProjeto, idModulo) {
  const projeto = (dados.projetos || []).find((p) => p.id === idProjeto);
  const indice = projeto ? projeto.modulos.findIndex((m) => m.id === idModulo) : -1;
  if (indice === -1) return { dados, removido: null };
  const modulo = projeto.modulos[indice];
  const ideias = projeto.ideias.filter((i) => i.moduloId === idModulo).map((i) => i.id);
  const filhos = projeto.modulos.filter((m) => m.paiId === idModulo).map((m) => m.id);
  return {
    removido: { modulo, indice, ideias, filhos },
    dados: comProjeto(dados, idProjeto, (p) => ({
      ...p,
      modulos: p.modulos
        .filter((m) => m.id !== idModulo)
        .map((m) => (m.paiId === idModulo ? { ...m, paiId: modulo.paiId } : m)),
      ideias: p.ideias.map((i) => (i.moduloId === idModulo ? { ...i, moduloId: modulo.paiId } : i)),
    })),
  };
}

export function devolverModulo(dados, idProjeto, { modulo, indice, ideias, filhos = [] }) {
  return comProjeto(dados, idProjeto, (p) => {
    if (p.modulos.some((m) => m.id === modulo.id)) return p;
    // A pasta de cima pode ter sido excluída nesse meio-tempo: volta na raiz.
    const paiId = p.modulos.some((m) => m.id === modulo.paiId) ? modulo.paiId : undefined;
    // Só volta quem continua onde a exclusão deixou (se foi movido depois, fica onde está).
    const ondeFicou = pastaDe(modulo.paiId);
    const eramIdeias = new Set(ideias);
    const eramFilhos = new Set(filhos);
    const modulos = p.modulos.map((m) =>
      eramFilhos.has(m.id) && pastaDe(m.paiId) === ondeFicou ? { ...m, paiId: modulo.id } : m,
    );
    modulos.splice(Math.min(indice, modulos.length), 0, { ...modulo, paiId });
    return {
      ...p,
      modulos,
      ideias: p.ideias.map((i) =>
        eramIdeias.has(i.id) && pastaDe(i.moduloId) === ondeFicou ? { ...i, moduloId: modulo.id } : i,
      ),
    };
  });
}
