// src/components/VisaoProjetos.jsx
// Projetos: repositório de ideias para projetos pessoais e da faculdade.
// A tela inicial lista o NOME de cada projeto (linha na cor dele) com o
// progresso (concluídas/total de todas as ideias), lápis e lixeira; tocar na linha abre a TelaProjeto (ideias por módulo), que
// o App controla (`onAbrir`). Regras em utils/projetos.js.
import { useState } from "react";
import { ChevronRight, Edit2, Plus, Trash2 } from "lucide-react";
import { CORES } from "../constants";
import { corDoProjeto, progressoDaPasta } from "../utils/projetos.js";
import EstadoVazio from "./ui/EstadoVazio.jsx";
import FormularioProjeto from "./projetos/FormularioProjeto.jsx";
import Progresso from "./projetos/Progresso.jsx";

function LinhaProjeto({ p, onAbrir, onEditar, onExcluir }) {
  return (
    <div className="item-lista projeto" style={{ "--cor-item": corDoProjeto(p) }}>
      <div className="item-lista-texto">
        {/* O ::after do botão cobre a linha inteira; lápis e lixeira ficam por cima. */}
        <button type="button" className="item-lista-titulo projeto-abrir" onClick={() => onAbrir(p.id)}>
          {p.titulo}
        </button>
      </div>
      <Progresso progresso={progressoDaPasta(p)} rotulo={p.titulo} />
      <ChevronRight size={16} className="projeto-seta" aria-hidden="true" />
      <button
        className="icon-btn-ghost"
        onClick={() => onEditar(p.id)}
        title="Editar projeto"
        aria-label={`Editar ${p.titulo}`}
      >
        <Edit2 size={13} />
      </button>
      <button
        className="icon-btn-ghost"
        onClick={() => onExcluir(p.id)}
        title="Excluir projeto"
        aria-label={`Excluir ${p.titulo}`}
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

export default function VisaoProjetos({ projetos, onAbrir, onSalvar, onExcluir }) {
  // null = fechado; "novo" ou o id do projeto em edição.
  const [formulario, setFormulario] = useState(null);
  const emEdicao = projetos.find((p) => p.id === formulario);

  return (
    <div>
      <div className="projetos-topo">
        <h1 className="titulo-pagina">Projetos</h1>
        <button className="btn-primario" onClick={() => setFormulario("novo")}>
          <Plus size={16} /> Novo projeto
        </button>
      </div>

      {projetos.length === 0 ? (
        <EstadoVazio texto="Nenhum projeto ainda. Crie um para guardar as ideias dele." />
      ) : (
        <div className="projetos-lista">
          {projetos.map((p) => (
            <LinhaProjeto key={p.id} p={p} onAbrir={onAbrir} onEditar={setFormulario} onExcluir={onExcluir} />
          ))}
        </div>
      )}

      {(formulario === "novo" || emEdicao) && (
        <FormularioProjeto
          key={formulario}
          projeto={emEdicao}
          corInicial={CORES[projetos.length % CORES.length]}
          onSalvar={onSalvar}
          onFechar={() => setFormulario(null)}
        />
      )}
    </div>
  );
}
