// src/components/projetos/TelaProjeto.jsx
// Tela do projeto (tocar na linha em Projetos): mesma casca da tela da
// cadeira (caixa centralizada de altura fixa, toda na cor do projeto).
// Funciona como um explorador de PASTAS: o projeto é a raiz, cada módulo é
// uma pasta (que pode ter submódulos) e as ideias são os arquivos dela.
//   título · link · progresso do projeto inteiro
//   trilha (Projeto › Login › Autenticação) ··· "+ Módulo" "+ Adicionar ideia"
//   pastas da pasta aberta (concluídas/total de tudo abaixo + barrinha)
//   ideias da pasta aberta (urgência ↓, cor = urgência) · "Concluídas" recolhida
// "Módulo" e "Adicionar ideia" criam sempre DENTRO da pasta aberta.
// Diferente da tela da cadeira, aqui se edita tudo: as ações vêm do App
// (gravar + Desfazer) e as regras de utils/projetos.js.
import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  ExternalLink,
  Folder,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import useCaixaModal from "../../hooks/useCaixaModal";
import { URGENCIA_CORES } from "../../constants";
import { hexParaRgb } from "../../utils/calendario.js";
import { hrefSeguro } from "../../utils/links.js";
import {
  caminhoDaPasta,
  corDoProjeto,
  ideiasDaPasta,
  opcoesDePasta,
  progressoDaPasta,
  submodulos,
  textoDoLink,
} from "../../utils/projetos.js";
import BarraUrgencia from "../ui/BarraUrgencia.jsx";
import SecaoLista from "../ui/SecaoLista.jsx";
import FormularioProjeto from "./FormularioProjeto.jsx";
import FormularioIdeia from "./FormularioIdeia.jsx";
import FormularioModulo from "./FormularioModulo.jsx";
import Progresso from "./Progresso.jsx";

// Os detalhes ficam ocultos: o "…" depois do título avisa que existem e tocar
// na ideia mostra/esconde. Sem detalhes, o título é só texto (nada a abrir).
// Aberto/fechado é só da tela (não é dado do app, não persiste).
function LinhaIdeia({ ideia, onAlternar, onEditar, onExcluir }) {
  const [aberta, setAberta] = useState(false);
  const cor = URGENCIA_CORES[ideia.urgencia] || URGENCIA_CORES[1];
  const temDetalhe = Boolean(ideia.descricao);
  const idDetalhe = `ideia-detalhe-${ideia.id}`;
  const classes = `item-lista ideia${ideia.feito ? " feito" : ""}${temDetalhe ? " tem-detalhe" : ""}`;
  return (
    <div className={classes} style={{ "--cor-item": cor }}>
      <button
        className={`check-btn${ideia.feito ? " marcado" : ""}`}
        onClick={() => onAlternar(ideia.id)}
        style={{ borderColor: ideia.feito ? "transparent" : cor }}
        aria-label={ideia.feito ? `Desmarcar ${ideia.titulo}` : `Concluir ${ideia.titulo}`}
      >
        {ideia.feito && <Check size={13} />}
      </button>
      <div className="item-lista-texto">
        {temDetalhe ? (
          // O ::after do botão cobre a linha inteira; check, lápis e lixeira ficam por cima.
          <button
            type="button"
            className="item-lista-titulo ideia-abrir"
            onClick={() => setAberta((v) => !v)}
            aria-expanded={aberta}
            aria-controls={idDetalhe}
            title={aberta ? "Esconder detalhes" : "Ver detalhes"}
          >
            {ideia.titulo}
            {!aberta && (
              <span className="ideia-reticencias" aria-hidden="true">
                ...
              </span>
            )}
          </button>
        ) : (
          <div className="item-lista-titulo">{ideia.titulo}</div>
        )}
        {temDetalhe && aberta && (
          <p className="ideia-descricao" id={idDetalhe}>
            {ideia.descricao}
          </p>
        )}
      </div>
      <BarraUrgencia nivel={ideia.urgencia} />
      <button className="icon-btn-ghost" onClick={() => onEditar(ideia.id)} title="Editar ideia">
        <Pencil size={13} />
      </button>
      <button className="icon-btn-ghost" onClick={() => onExcluir(ideia.id)} title="Excluir ideia">
        <Trash2 size={13} />
      </button>
    </div>
  );
}

function LinhaPasta({ modulo, progresso, onAbrir, onRenomear, onExcluir }) {
  return (
    <div className="item-lista tp-pasta">
      <Folder size={16} className="tp-pasta-icone" aria-hidden="true" />
      <div className="item-lista-texto">
        {/* O ::after do botão cobre a linha inteira; lápis e lixeira ficam por cima. */}
        <button type="button" className="item-lista-titulo tp-pasta-abrir" onClick={() => onAbrir(modulo.id)}>
          {modulo.nome}
        </button>
      </div>
      <Progresso progresso={progresso} rotulo={modulo.nome} />
      <ChevronRight size={16} className="tp-pasta-seta" aria-hidden="true" />
      <button
        type="button"
        className="icon-btn-ghost"
        onClick={() => onRenomear(modulo.id)}
        title="Renomear módulo"
        aria-label={`Renomear o módulo ${modulo.nome}`}
      >
        <Pencil size={13} />
      </button>
      <button
        type="button"
        className="icon-btn-ghost"
        onClick={() => onExcluir(modulo.id)}
        title="Excluir módulo (o que tem dentro sobe um nível)"
        aria-label={`Excluir o módulo ${modulo.nome}`}
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

export default function TelaProjeto({
  projeto,
  onSalvarProjeto,
  onSalvarIdeia,
  onAlternarIdeia,
  onExcluirIdeia,
  onSalvarModulo,
  onExcluirModulo,
  onFechar,
}) {
  // Pasta aberta: null = raiz do projeto; senão o id do módulo.
  const [pastaId, setPastaId] = useState(null);
  // Modais por cima da tela: { tipo: "projeto" | "ideia" | "modulo", id? }.
  const [modal, setModal] = useState(null);
  const caixaRef = useRef(null);
  // Esc fecha, Tab fica aqui dentro, foco volta à linha ao fechar.
  const aoTeclar = useCaixaModal(caixaRef, onFechar, { focoInicial: "caixa" });
  const cor = corDoProjeto(projeto);
  const estilo = useMemo(() => ({ "--cor": cor, "--cor-rgb": hexParaRgb(cor) }), [cor]);

  // Pasta excluída (aqui ou em outro aparelho) ⇒ caminho vazio ⇒ volta à raiz sozinha.
  const caminho = caminhoDaPasta(projeto, pastaId);
  const pastaAberta = caminho.at(-1) || null;
  const idAberta = pastaAberta?.id ?? null;
  const pastas = submodulos(projeto, idAberta);
  const { pendentes, concluidas } = ideiasDaPasta(projeto, idAberta);
  const href = hrefSeguro(projeto.link);
  const ideiaEmEdicao = modal?.tipo === "ideia" ? projeto.ideias.find((i) => i.id === modal.id) : null;
  const moduloEmEdicao = modal?.tipo === "modulo" ? projeto.modulos.find((m) => m.id === modal.id) : null;
  const fecharModal = () => setModal(null);

  // O botão tocado some (troca de pasta, linha excluída): o foco vai para a
  // caixa para Esc e Tab seguirem valendo.
  const focarCaixa = () => caixaRef.current?.focus();
  const abrirPasta = (id) => {
    setPastaId(id);
    focarCaixa();
  };

  const linha = (i) => (
    <LinhaIdeia
      key={i.id}
      ideia={i}
      onAlternar={onAlternarIdeia}
      onEditar={(id) => setModal({ tipo: "ideia", id })}
      onExcluir={(id) => {
        onExcluirIdeia(id);
        focarCaixa();
      }}
    />
  );

  const vazio = pastas.length === 0 && pendentes.length === 0 && concluidas.length === 0;

  return (
    <div className="tela-cadeira-overlay" onClick={onFechar}>
      <div
        className="tela-cadeira tela-projeto"
        ref={caixaRef}
        style={estilo}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tela-projeto-titulo"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={aoTeclar}
      >
        <div className="tela-cadeira-acoes">
          <button
            type="button"
            className="icon-btn-ghost"
            onClick={() => setModal({ tipo: "projeto" })}
            title="Editar projeto"
          >
            <Pencil size={15} />
          </button>
          <button type="button" className="icon-btn-ghost" onClick={onFechar} title="Fechar">
            <X size={18} />
          </button>
        </div>

        <h2 className="tela-cadeira-titulo" id="tela-projeto-titulo">
          {projeto.titulo}
        </h2>
        {projeto.link &&
          (href ? (
            <a className="tp-link" href={href} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={13} />
              <span>{textoDoLink(projeto.link)}</span>
            </a>
          ) : (
            <span className="tp-link">{projeto.link}</span>
          ))}
        <div className="tp-progresso-projeto">
          <Progresso progresso={progressoDaPasta(projeto)} rotulo={projeto.titulo} />
        </div>

        <div className="tp-barra">
          {pastaAberta && (
            <nav className="tp-trilha" aria-label="Pasta aberta">
              <button
                type="button"
                className="icon-btn-ghost"
                onClick={() => abrirPasta(pastaAberta.paiId || null)}
                title="Voltar uma pasta"
                aria-label="Voltar uma pasta"
              >
                <ArrowLeft size={15} />
              </button>
              <button type="button" className="tp-trilha-item" onClick={() => abrirPasta(null)}>
                {projeto.titulo}
              </button>
              {caminho.map((m) => (
                <span key={m.id} className="tp-trilha-passo">
                  <ChevronRight size={13} aria-hidden="true" />
                  {m.id === idAberta ? (
                    <span className="tp-trilha-item atual" aria-current="page">
                      {m.nome}
                    </span>
                  ) : (
                    <button type="button" className="tp-trilha-item" onClick={() => abrirPasta(m.id)}>
                      {m.nome}
                    </button>
                  )}
                </span>
              ))}
            </nav>
          )}
          <div className="tp-barra-botoes">
            <button
              type="button"
              className="btn-secundario tp-novo-modulo"
              onClick={() => setModal({ tipo: "modulo" })}
              title={pastaAberta ? `Novo módulo dentro de ${pastaAberta.nome}` : "Novo módulo"}
              aria-label={pastaAberta ? `Novo módulo dentro de ${pastaAberta.nome}` : "Novo módulo"}
            >
              <FolderPlus size={15} /> <span className="tp-novo-modulo-texto">Módulo</span>
            </button>
            <button type="button" className="btn-primario" onClick={() => setModal({ tipo: "ideia" })}>
              <Plus size={16} /> Adicionar ideia
            </button>
          </div>
        </div>

        <div className="tela-cadeira-conteudo tp-ideias">
          {vazio ? (
            <p className="tc-vazio">
              {pastaAberta ? "Este módulo está vazio." : "Nenhuma ideia ainda. Adicione a primeira!"}
            </p>
          ) : (
            <>
              {pastas.length > 0 && (
                <div className="lista-itens tp-pastas">
                  {pastas.map((m) => (
                    <LinhaPasta
                      key={m.id}
                      modulo={m}
                      progresso={progressoDaPasta(projeto, m.id)}
                      onAbrir={abrirPasta}
                      onRenomear={(id) => setModal({ tipo: "modulo", id })}
                      onExcluir={(id) => {
                        onExcluirModulo(id);
                        focarCaixa();
                      }}
                    />
                  ))}
                </div>
              )}
              {pendentes.length > 0 && <div className="lista-itens">{pendentes.map(linha)}</div>}
              <SecaoLista titulo="Concluídas" itens={concluidas} recolhivel>
                {concluidas.map(linha)}
              </SecaoLista>
            </>
          )}
        </div>

        {modal?.tipo === "projeto" && (
          <FormularioProjeto projeto={projeto} onSalvar={onSalvarProjeto} onFechar={fecharModal} />
        )}
        {modal?.tipo === "ideia" && (!modal.id || ideiaEmEdicao) && (
          <FormularioIdeia
            ideia={ideiaEmEdicao}
            opcoes={opcoesDePasta(projeto)}
            pastaInicial={idAberta}
            onSalvar={onSalvarIdeia}
            onFechar={fecharModal}
          />
        )}
        {modal?.tipo === "modulo" && (!modal.id || moduloEmEdicao) && (
          <FormularioModulo
            modulo={moduloEmEdicao}
            // O nome não pode repetir entre os módulos da mesma pasta.
            irmaos={submodulos(projeto, moduloEmEdicao ? moduloEmEdicao.paiId || null : idAberta)}
            onSalvar={(m) => onSalvarModulo({ ...m, paiId: idAberta || undefined })}
            onFechar={fecharModal}
          />
        )}
      </div>
    </div>
  );
}
