// src/components/projetos/FormularioIdeia.jsx
// Modal de criar/editar ideia, no formato do afazer: o que fazer, detalhes
// opcionais, urgência (dá a cor da ideia) e módulo (pasta). Ideia nova nasce
// na pasta aberta na TelaProjeto; trocar o módulo aqui move a ideia. Portal: ver FormularioProjeto.
import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../ui/Dialogos.jsx";
import BarraUrgencia from "../ui/BarraUrgencia.jsx";
import { URGENCIA_CORES, URGENCIA_LABELS } from "../../constants";
import { uid as gerarId } from "../../utils/id";
import { erroDaIdeia } from "../../utils/projetos";

export default function FormularioIdeia({ ideia, opcoes, pastaInicial, onSalvar, onFechar }) {
  const [titulo, setTitulo] = useState(ideia?.titulo || "");
  const [descricao, setDescricao] = useState(ideia?.descricao || "");
  const [urgencia, setUrgencia] = useState(ideia?.urgencia || 1);
  const [moduloId, setModuloId] = useState(ideia ? ideia.moduloId || "" : pastaInicial || "");
  const [erro, setErro] = useState(null);

  const salvar = (e) => {
    e.preventDefault();
    const problema = erroDaIdeia({ titulo });
    if (problema) return setErro(problema);
    const r = onSalvar({ id: ideia?.id || gerarId(), titulo, descricao, urgencia, moduloId: moduloId || undefined });
    if (r.ok) onFechar();
  };

  return createPortal(
    <Modal titulo={ideia ? "Editar ideia" : "Nova ideia"} rotuloId="form-ideia" onFechar={onFechar}>
      <form className="form-projeto" onSubmit={salvar}>
        <div className="form-campo">
          <label className="form-campo-rotulo" htmlFor="ideia-titulo">
            Ideia
          </label>
          <input
            id="ideia-titulo"
            className="input"
            placeholder="ex: Entrar com o Google"
            value={titulo}
            maxLength={140}
            onChange={(e) => setTitulo(e.target.value)}
            data-autofoco=""
          />
        </div>

        <div className="form-campo">
          <label className="form-campo-rotulo" htmlFor="ideia-descricao">
            Detalhes <span className="subtle">(opcional)</span>
          </label>
          <textarea
            id="ideia-descricao"
            className="input"
            rows={3}
            placeholder="Como implementar, referências, observações…"
            value={descricao}
            maxLength={2000}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </div>

        <div className="form-campo">
          <span className="form-campo-rotulo">Urgência</span>
          <div className="urgencia-picker" role="radiogroup" aria-label="Urgência">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={urgencia === n}
                aria-label={URGENCIA_LABELS[n]}
                className={`urgencia-opcao${urgencia === n ? " ativa" : ""}`}
                onClick={() => setUrgencia(n)}
                style={{ borderColor: URGENCIA_CORES[n] }}
              >
                <BarraUrgencia nivel={n} />
              </button>
            ))}
            <span className="subtle">{URGENCIA_LABELS[urgencia]}</span>
          </div>
        </div>

        <div className="form-campo">
          <label className="form-campo-rotulo" htmlFor="ideia-modulo">
            Módulo
          </label>
          <select id="ideia-modulo" className="input" value={moduloId} onChange={(e) => setModuloId(e.target.value)}>
            <option value="">Direto no projeto</option>
            {opcoes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.rotulo}
              </option>
            ))}
          </select>
        </div>

        {erro && (
          <span className="form-erro" role="alert">
            {erro}
          </span>
        )}

        <div className="modal-acoes">
          <button type="button" className="btn-secundario" onClick={onFechar}>
            Cancelar
          </button>
          <button className="btn-primario">Salvar</button>
        </div>
      </form>
    </Modal>,
    document.body,
  );
}
