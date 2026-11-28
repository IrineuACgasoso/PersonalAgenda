// Projetos: src/utils/projetos.js (projetos, módulos e ideias por urgência)
import { describe, it, expect } from "vitest";
import {
  alternarIdeia,
  compararIdeias,
  contarIdeias,
  devolverIdeia,
  devolverModulo,
  erroDaIdeia,
  erroDoModulo,
  erroDoProjeto,
  excluirIdeia,
  excluirModulo,
  excluirProjeto,
  ideiasDoFiltro,
  linkDoProjeto,
  projetosDoBackup,
  salvarIdeia,
  salvarModulo,
  salvarProjeto,
  sanitizarProjetos,
  textoDoLink,
  textoQuantasIdeias,
} from "../../src/utils/projetos.js";
import { sanitizarDados, pareceVazio } from "../../src/utils/sanitizarDados.js";
import { resumoDoBackup } from "../../src/utils/dialogos.js";
import { appData } from "../fixtures/fabricas.js";

const AGORA = Date.now();

// AppData com um projeto "p" (módulos Login e Pagamento) já sanitizado.
function comProjeto(ideias = []) {
  return sanitizarDados(
    appData({
      projetos: [
        {
          id: "p",
          titulo: "App",
          cor: "#ff8800",
          criadoEm: 1,
          modulos: [
            { id: "login", nome: "Login" },
            { id: "pag", nome: "Pagamento" },
          ],
          ideias,
        },
      ],
    }),
  );
}
const ideia = (o) => ({ titulo: "x", urgencia: 1, feito: false, criadoEm: 1, ...o });
const projeto = (d) => d.projetos.find((p) => p.id === "p");

describe("sanitização (nada do projeto some no persist)", () => {
  it("mantém todos os campos de projeto, módulo e ideia", () => {
    const d = comProjeto([
      ideia({
        id: "i1",
        titulo: "Google",
        descricao: "OAuth",
        urgencia: 3,
        moduloId: "login",
        feito: true,
        concluidoEm: 5,
      }),
    ]);
    const p = projeto(d);
    expect(p).toMatchObject({ titulo: "App", cor: "#ff8800", criadoEm: 1 });
    expect(p.modulos).toEqual([
      { id: "login", nome: "Login" },
      { id: "pag", nome: "Pagamento" },
    ]);
    expect(p.ideias[0]).toEqual({
      id: "i1",
      titulo: "Google",
      descricao: "OAuth",
      urgencia: 3,
      moduloId: "login",
      feito: true,
      concluidoEm: 5,
      criadoEm: 1,
    });
  });

  it("campo ausente vira lista vazia; lixo é descartado sem travar", () => {
    expect(sanitizarDados(appData()).projetos).toEqual([]);
    const [p] = sanitizarProjetos([
      null,
      "x",
      { titulo: "sem id" },
      { id: "a", modulos: "x", ideias: [null, { id: "i" }] },
    ]);
    expect(p).toMatchObject({ id: "a", titulo: "", modulos: [] });
    expect(p.ideias).toEqual([{ id: "i", titulo: "", urgencia: 1, feito: false }]);
  });

  it("urgência inválida vira 1 e módulo inexistente deixa a ideia sem módulo", () => {
    const [i] = projeto(comProjeto([ideia({ id: "i", urgencia: 7, moduloId: "sumiu" })])).ideias;
    expect(i.urgencia).toBe(1);
    expect(i).not.toHaveProperty("moduloId");
  });

  it("projetos contam para o pareceVazio (não deixam gravar estado vazio por cima)", () => {
    const vazio = sanitizarDados(null);
    expect(pareceVazio(vazio)).toBe(true);
    expect(pareceVazio(salvarProjeto(vazio, { id: "n", titulo: "Novo", cor: "#fff" }, AGORA))).toBe(false);
  });
});

describe("formulários", () => {
  it("projeto precisa de nome; link é opcional e só http(s)", () => {
    expect(erroDoProjeto({ titulo: "  " })).toMatch(/nome/);
    expect(erroDoProjeto({ titulo: "App" })).toBeNull();
    expect(erroDoProjeto({ titulo: "App", link: "github.com/eu/app" })).toBeNull();
    expect(erroDoProjeto({ titulo: "App", link: "javascript:alert(1)" })).toMatch(/http/);
    expect(erroDoProjeto({ titulo: "App", link: "meu site.com" })).toMatch(/espaços/);
  });

  it("link sem esquema vira https e aparece curto", () => {
    expect(linkDoProjeto(" github.com/eu/app ")).toBe("https://github.com/eu/app");
    expect(linkDoProjeto("http://x.com")).toBe("http://x.com");
    expect(linkDoProjeto("")).toBeUndefined();
    expect(textoDoLink("https://www.github.com/eu/app/")).toBe("github.com/eu/app");
  });

  it("ideia precisa de texto; módulo precisa de nome único no projeto", () => {
    expect(erroDaIdeia({ titulo: "" })).toBeTruthy();
    expect(erroDaIdeia({ titulo: "Ok" })).toBeNull();
    const { modulos } = projeto(comProjeto());
    expect(erroDoModulo(" ", modulos)).toMatch(/nome/);
    expect(erroDoModulo("login", modulos)).toMatch(/Já existe/);
    expect(erroDoModulo("Login", modulos, "login")).toBeNull(); // renomear para o mesmo
    expect(erroDoModulo("Perfil", modulos)).toBeNull();
  });
});

describe("ordem das ideias", () => {
  const d = comProjeto([
    ideia({ id: "baixa", urgencia: 1, criadoEm: 1 }),
    ideia({ id: "alta-nova", urgencia: 3, criadoEm: 9, moduloId: "login" }),
    ideia({ id: "media", urgencia: 2, criadoEm: 2, moduloId: "pag" }),
    ideia({ id: "alta-velha", urgencia: 3, criadoEm: 3, moduloId: "login" }),
    ideia({ id: "feita-antes", urgencia: 3, feito: true, concluidoEm: 10, moduloId: "login" }),
    ideia({ id: "feita-depois", urgencia: 1, feito: true, concluidoEm: 20 }),
  ]);

  it("pendentes por urgência decrescente; empate: a mais antiga primeiro", () => {
    const { pendentes } = ideiasDoFiltro(projeto(d));
    expect(pendentes.map((i) => i.id)).toEqual(["alta-velha", "alta-nova", "media", "baixa"]);
    expect(compararIdeias({ urgencia: 3 }, { urgencia: 1 })).toBeLessThan(0);
  });

  it("concluídas à parte, a mais recente primeiro", () => {
    expect(ideiasDoFiltro(projeto(d)).concluidas.map((i) => i.id)).toEqual(["feita-depois", "feita-antes"]);
  });

  it("escolher um módulo mostra só as ideias dele", () => {
    const { pendentes, concluidas } = ideiasDoFiltro(projeto(d), "login");
    expect(pendentes.map((i) => i.id)).toEqual(["alta-velha", "alta-nova"]);
    expect(concluidas.map((i) => i.id)).toEqual(["feita-antes"]);
  });

  it("contagem de pendentes (todas e por módulo) e texto", () => {
    expect(contarIdeias(projeto(d))).toBe(4);
    expect(contarIdeias(projeto(d), "pag")).toBe(1);
    expect(textoQuantasIdeias(0)).toBe("nenhuma ideia pendente");
    expect(textoQuantasIdeias(1)).toBe("1 ideia");
    expect(textoQuantasIdeias(3)).toBe("3 ideias");
  });
});

describe("edição", () => {
  it("criar projeto nasce sem módulos/ideias; editar não mexe neles", () => {
    let d = salvarProjeto(sanitizarDados(null), { id: "n", titulo: " Site ", cor: "#000", link: "x.com" }, AGORA);
    expect(d.projetos[0]).toEqual({
      id: "n",
      titulo: "Site",
      cor: "#000",
      link: "https://x.com",
      criadoEm: AGORA,
      modulos: [],
      ideias: [],
    });
    d = salvarModulo(d, "n", { id: "m", nome: "Login" });
    d = salvarProjeto(d, { id: "n", titulo: "Site 2", cor: "#111", link: "" }, AGORA + 1);
    expect(d.projetos).toHaveLength(1);
    expect(d.projetos[0]).toMatchObject({ titulo: "Site 2", cor: "#111", criadoEm: AGORA, modulos: [{ id: "m" }] });
    // Link apagado some de vez (undefined é removido ao sanitizar).
    expect(sanitizarDados(d).projetos[0]).not.toHaveProperty("link");
  });

  it("ideia nova entra pendente com criadoEm; editar troca só os campos do formulário", () => {
    let d = salvarIdeia(comProjeto(), "p", { id: "i", titulo: " Google ", urgencia: 3, moduloId: "login" }, AGORA);
    expect(projeto(d).ideias[0]).toMatchObject({
      id: "i",
      titulo: "Google",
      urgencia: 3,
      moduloId: "login",
      feito: false,
      criadoEm: AGORA,
    });
    d = alternarIdeia(d, "p", "i", AGORA + 1);
    d = salvarIdeia(
      d,
      "p",
      { id: "i", titulo: "Google e GitHub", descricao: "", urgencia: 2, moduloId: "" },
      AGORA + 2,
    );
    const [i] = sanitizarDados(d).projetos[0].ideias;
    expect(i).toMatchObject({
      titulo: "Google e GitHub",
      urgencia: 2,
      feito: true,
      concluidoEm: AGORA + 1,
      criadoEm: AGORA,
    });
    expect(i).not.toHaveProperty("moduloId");
    expect(i).not.toHaveProperty("descricao");
    expect(projeto(d).ideias).toHaveLength(1);
  });

  it("concluir e desmarcar (sem deixar concluidoEm para trás)", () => {
    let d = comProjeto([ideia({ id: "i" })]);
    d = alternarIdeia(d, "p", "i", AGORA);
    expect(projeto(d).ideias[0]).toMatchObject({ feito: true, concluidoEm: AGORA });
    d = sanitizarDados(alternarIdeia(d, "p", "i", AGORA + 1));
    expect(projeto(d).ideias[0].feito).toBe(false);
    expect(projeto(d).ideias[0]).not.toHaveProperty("concluidoEm");
  });

  it("excluir ideia e desfazer: volta no lugar, sem duplicar", () => {
    const d = comProjeto([ideia({ id: "a" }), ideia({ id: "b" }), ideia({ id: "c" })]);
    const { dados, removido } = excluirIdeia(d, "p", "b");
    expect(projeto(dados).ideias.map((i) => i.id)).toEqual(["a", "c"]);
    const volta = devolverIdeia(dados, "p", removido);
    expect(projeto(volta).ideias.map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(projeto(devolverIdeia(volta, "p", removido)).ideias).toHaveLength(3);
    expect(excluirIdeia(d, "p", "nao-existe").removido).toBeNull();
  });

  it("excluir módulo deixa as ideias sem módulo; desfazer devolve o módulo e as ideias", () => {
    const d = comProjeto([
      ideia({ id: "a", moduloId: "login" }),
      ideia({ id: "b", moduloId: "pag" }),
      ideia({ id: "c", moduloId: "login" }),
    ]);
    const { dados, removido } = excluirModulo(d, "p", "login");
    expect(projeto(dados).modulos.map((m) => m.id)).toEqual(["pag"]);
    expect(projeto(dados).ideias).toHaveLength(3);
    expect(projeto(dados).ideias.map((i) => i.moduloId)).toEqual([undefined, "pag", undefined]);
    expect(removido.ideias).toEqual(["a", "c"]);

    // Nesse meio-tempo a "c" foi para Pagamento: continua lá.
    const mexido = salvarIdeia(dados, "p", { ...projeto(dados).ideias[2], moduloId: "pag" }, AGORA);
    const volta = devolverModulo(mexido, "p", removido);
    expect(projeto(volta).modulos.map((m) => m.id)).toEqual(["login", "pag"]);
    expect(projeto(volta).ideias.map((i) => i.moduloId)).toEqual(["login", "pag", "pag"]);
  });

  it("criar e renomear módulo", () => {
    let d = salvarModulo(comProjeto(), "p", { id: "perfil", nome: " Perfil " });
    expect(projeto(d).modulos.at(-1)).toEqual({ id: "perfil", nome: "Perfil" });
    d = salvarModulo(d, "p", { id: "login", nome: "Autenticação" });
    expect(projeto(d).modulos.map((m) => m.nome)).toEqual(["Autenticação", "Pagamento", "Perfil"]);
  });

  it("projeto que sumiu (outro aparelho) não muda nada", () => {
    const d = comProjeto();
    expect(salvarIdeia(d, "outro", { id: "i", titulo: "x" }, AGORA)).toBe(d);
    expect(salvarModulo(d, "outro", { id: "m", nome: "x" })).toBe(d);
    expect(alternarIdeia(d, "outro", "i", AGORA)).toBe(d);
  });

  it("excluir projeto devolve o item e a posição (Desfazer no App)", () => {
    const d = comProjeto([ideia({ id: "i" })]);
    const { dados, removido } = excluirProjeto(d, "p");
    expect(dados.projetos).toEqual([]);
    expect(removido).toMatchObject({ indice: 0, item: { id: "p", ideias: [{ id: "i" }] } });
    expect(excluirProjeto(d, "x").removido).toBeNull();
  });
});

describe("backup", () => {
  it("backup de antes da tela Projetos mantém os projetos atuais", () => {
    const atual = comProjeto();
    expect(projetosDoBackup({ periodos: [] }, atual).projetos).toBe(atual.projetos);
    expect(projetosDoBackup({ projetos: [] }, atual).projetos).toEqual([]);
  });

  it("resumo do backup conta os projetos (só quando há)", () => {
    expect(resumoDoBackup(appData())).not.toMatch(/projeto/);
    expect(resumoDoBackup(comProjeto())).toMatch(/1 projeto/);
  });
});
