// src/components/projetos/TelaProjeto.jsx
// Tela do projeto (tocar na linha em Projetos): mesma casca da tela da
// cadeira (caixa centralizada de altura fixa, toda na cor do projeto).
//   título · link · módulos (Todas | Login | … | + Módulo)
//   barra: módulo aberto (renomear/excluir) ··· "+ Adicionar ideia"
//   ideias pendentes (urgência ↓, cor = urgência) · "Concluídas" recolhida
// Diferente da tela da cadeira, aqui se edita tudo: as ações vêm do App
// (gravar + Desfazer) e as regras de utils/projetos.js.
import { useMemo, useRef, useState } from "react";
import { Check, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import useCaixaModal from "../../hooks/useCaixaModal";
import { URGENCIA_CORES } from "../../constants";
import { hexParaRgb } from "../../utils/calendario.js";
import { hrefSeguro } from "../../utils/links.js";
import { contarIdeias, corDoProjeto, ideiasDoFiltro, textoDoLink, textoQuantasIdeias } from "../../utils/projetos.js";
import BarraUrgencia from "../ui/BarraUrgencia.jsx";
import SecaoLista from "../ui/SecaoLista.jsx";
import FormularioProjeto from "./FormularioProjeto.jsx";
import FormularioIdeia from "./FormularioIdeia.jsx";
import FormularioModulo from "./FormularioModulo.jsx";

function LinhaIdeia({ ideia, modulo, onAlternar, onEditar, onExcluir }) {
  const cor = URGENCIA_CORES[ideia.urgencia] || URGENCIA_CORES[1];
  return (
    <div className={`item-lista ideia${ideia.feito ? " feito" : ""}`} style={{ "--cor-item": cor }}>
      <button
        className={`check-btn${ideia.feito ? " marcado" : ""}`}
        onClick={() => onAlternar(ideia.id)}
        style={{ borderColor: ideia.feito ? "transparent" : cor }}
        aria-label={ideia.feito ? `Desmarcar ${ideia.titulo}` : `Concluir ${ideia.titulo}`}
      >
        {ideia.feito && <Check size={13} />}
      </button>
      <div className="item-lista-texto">
        <div className="item-lista-titulo">{ideia.titulo}</div>
        {ideia.descricao && <p className="ideia-descricao">{ideia.descricao}</p>}
        {modulo && (
          <div className="item-lista-meta">
            <span className="chip-meta ideia-modulo">{modulo.nome}</span>
          </div>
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
  // Módulo aberto: null = todas as ideias.
  const [filtro, setFiltro] = useState(null);
  // Modais por cima da tela: { tipo: "projeto" | "ideia" | "modulo", id? }.
  const [modal, setModal] = useState(null);
  const caixaRef = useRef(null);
  // Esc fecha, Tab fica aqui dentro, foco volta à linha ao fechar.
  const aoTeclar = useCaixaModal(caixaRef, onFechar, { focoInicial: "caixa" });
  const cor = corDoProjeto(projeto);
  const estilo = useMemo(() => ({ "--cor": cor, "--cor-rgb": hexParaRgb(cor) }), [cor]);

  // Módulo excluído (aqui ou em outro aparelho) volta para "Todas" sozinho.
  const moduloAberto = projeto.modulos.find((m) => m.id === filtro) || null;
  const { pendentes, concluidas } = ideiasDoFiltro(projeto, moduloAberto?.id ?? null);
  const moduloDe = (i) => (moduloAberto ? null : projeto.modulos.find((m) => m.id === i.moduloId));
  const href = hrefSeguro(projeto.link);
  const ideiaEmEdicao = modal?.tipo === "ideia" ? projeto.ideias.find((i) => i.id === modal.id) : null;
  const fecharModal = () => setModal(null);

  const linha = (i) => (
    <LinhaIdeia
      key={i.id}
      ideia={i}
      modulo={moduloDe(i)}
      onAlternar={onAlternarIdeia}
      onEditar={(id) => setModal({ tipo: "ideia", id })}
      onExcluir={onExcluirIdeia}
    />
  );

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

        <div className="tp-modulos" role="tablist" aria-label="Módulos do projeto">
          <button
            type="button"
            role="tab"
            aria-selected={!moduloAberto}
            className={`tela-cadeira-aba${!moduloAberto ? " ativa" : ""}`}
            onClick={() => setFiltro(null)}
          >
            Todas <span className="tp-contagem">{contarIdeias(projeto)}</span>
          </button>
          {projeto.modulos.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={moduloAberto?.id === m.id}
              className={`tela-cadeira-aba${moduloAberto?.id === m.id ? " ativa" : ""}`}
              onClick={() => setFiltro(m.id)}
            >
              {m.nome} <span className="tp-contagem">{contarIdeias(projeto, m.id)}</span>
            </button>
          ))}
          <button type="button" className="tp-novo-modulo" onClick={() => setModal({ tipo: "modulo" })}>
            <Plus size={14} /> Módulo
          </button>
        </div>

        <div className="tp-barra">
          <div className="tp-barra-info">
            {moduloAberto ? (
              <>
                <span className="tp-barra-nome">{moduloAberto.nome}</span>
                <button
                  type="button"
                  className="icon-btn-ghost"
                  onClick={() => setModal({ tipo: "modulo", id: moduloAberto.id })}
                  title="Renomear módulo"
                  aria-label={`Renomear o módulo ${moduloAberto.nome}`}
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn-ghost"
                  onClick={() => onExcluirModulo(moduloAberto.id)}
                  title="Excluir módulo (as ideias ficam sem módulo)"
                  aria-label={`Excluir o módulo ${moduloAberto.nome}`}
                >
                  <Trash2 size={13} />
                </button>
              </>
            ) : (
              <span className="subtle">{textoQuantasIdeias(pendentes.length)}</span>
            )}
          </div>
          <button type="button" className="btn-primario" onClick={() => setModal({ tipo: "ideia" })}>
            <Plus size={16} /> Adicionar ideia
          </button>
        </div>

        <div className="tela-cadeira-conteudo tp-ideias">
          {pendentes.length === 0 && concluidas.length === 0 ? (
            <p className="tc-vazio">
              {moduloAberto ? "Nenhuma ideia neste módulo ainda." : "Nenhuma ideia ainda. Adicione a primeira!"}
            </p>
          ) : (
            <>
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
            modulos={projeto.modulos}
            moduloInicial={moduloAberto?.id}
            onSalvar={onSalvarIdeia}
            onFechar={fecharModal}
          />
        )}
        {modal?.tipo === "modulo" && (
          <FormularioModulo
            modulo={projeto.modulos.find((m) => m.id === modal.id)}
            modulos={projeto.modulos}
            onSalvar={onSalvarModulo}
            onFechar={(idCriado) => {
              // Módulo novo já abre (a próxima ideia nasce nele).
              if (idCriado && !modal.id) setFiltro(idCriado);
              fecharModal();
            }}
          />
        )}
      </div>
    </div>
  );
}
