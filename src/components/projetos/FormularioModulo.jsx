// src/components/projetos/FormularioModulo.jsx
// Criar/renomear módulo de um projeto (ex.: "Login"). Nome repetido no mesmo
// projeto é recusado. Portal: ver FormularioProjeto.
import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../ui/Dialogos.jsx";
import { uid as gerarId } from "../../utils/id";
import { erroDoModulo } from "../../utils/projetos";

export default function FormularioModulo({ modulo, modulos, onSalvar, onFechar }) {
  const [nome, setNome] = useState(modulo?.nome || "");
  const [erro, setErro] = useState(null);

  const salvar = (e) => {
    e.preventDefault();
    const problema = erroDoModulo(nome, modulos, modulo?.id);
    if (problema) return setErro(problema);
    const id = modulo?.id || gerarId();
    const r = onSalvar({ id, nome });
    if (r.ok) onFechar(id);
  };

  return createPortal(
    <Modal titulo={modulo ? "Renomear módulo" : "Novo módulo"} rotuloId="form-modulo" onFechar={() => onFechar()}>
      <form className="form-projeto" onSubmit={salvar}>
        <input
          className="input"
          aria-label="Nome do módulo"
          placeholder="ex: Login"
          value={nome}
          maxLength={40}
          onChange={(e) => setNome(e.target.value)}
          data-autofoco=""
        />
        {erro && (
          <span className="form-erro" role="alert">
            {erro}
          </span>
        )}
        <div className="modal-acoes">
          <button type="button" className="btn-secundario" onClick={() => onFechar()}>
            Cancelar
          </button>
          <button className="btn-primario">Salvar</button>
        </div>
      </form>
    </Modal>,
    document.body,
  );
}
