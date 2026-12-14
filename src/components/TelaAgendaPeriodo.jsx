// src/components/TelaAgendaPeriodo.jsx
// Agenda do período (botão ao lado do nome do período, na tela Cadeiras):
// o mesmo modelo da mini agenda da tela da cadeira, mas com TODAS as cadeiras
// do período, cada uma na sua cor, e a legenda com os nomes embaixo. Só
// aulas (sem rotinas/compromissos) e sem olhar a vigência: é a grade do
// período, não a da semana — essa é a "Agenda da semana".
import { useRef } from "react";
import { X } from "lucide-react";
import useCaixaModal from "../hooks/useCaixaModal";
import { corVisivel } from "../utils/calendario.js";
import MiniAgenda from "./ui/MiniAgenda.jsx";

// A tela não tem cor própria: usa o acento do app (#6366f1) no contorno.
const ESTILO = { "--cor": "var(--accent)", "--cor-rgb": "99, 102, 241" };

export default function TelaAgendaPeriodo({ periodo, cadeiras, onFechar }) {
  const caixaRef = useRef(null);
  // Esc fecha, Tab fica aqui dentro, foco volta ao botão ao fechar.
  const aoTeclar = useCaixaModal(caixaRef, onFechar, { focoInicial: "caixa" });

  const legenda = cadeiras.map((c) => ({ id: c.id, nome: c.nome, cor: corVisivel(c.cor) }));
  const corDe = Object.fromEntries(legenda.map((c) => [c.id, c.cor]));
  const blocos = cadeiras.flatMap((c) =>
    (c.horarios || []).map((h) => ({ ...h, chave: `${c.id}|${h.id}`, cor: corDe[c.id], nome: c.nome })),
  );

  return (
    <div className="tela-cadeira-overlay" onClick={onFechar}>
      <div
        className="tela-cadeira tela-agenda-periodo"
        ref={caixaRef}
        style={ESTILO}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tela-agenda-periodo-titulo"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={aoTeclar}
      >
        <div className="tela-cadeira-acoes">
          <button type="button" className="icon-btn-ghost" onClick={onFechar} title="Fechar">
            <X size={18} />
          </button>
        </div>

        <h2 className="tela-cadeira-titulo" id="tela-agenda-periodo-titulo">
          Agenda · {periodo?.nome}
        </h2>

        <div className="tela-cadeira-conteudo tc-geral">
          <MiniAgenda
            blocos={blocos}
            rotulo={`Aulas do período ${periodo?.nome || ""}`}
            vazio="Nenhuma cadeira deste período tem horários cadastrados."
          />
          {legenda.length > 0 && (
            <ul className="tc-legenda" aria-label="Cadeiras">
              {legenda.map((c) => (
                <li key={c.id} style={{ "--cor-item": c.cor }}>
                  <span className="tc-legenda-cor" aria-hidden="true" />
                  {c.nome}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
