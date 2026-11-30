// src/components/projetos/FormularioModulo.jsx
// Criar/renomear módulo (pasta) de um projeto (ex.: "Login"). A TelaProjeto
// decide onde ele nasce (pasta aberta). Nome repetido entre os módulos da mesma
// pasta (`irmaos`) é recusado. Portal: ver FormularioProjeto.
import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../ui/Dialogos.jsx";
import { uid as gerarId } from "../../utils/id";
import { erroDoModulo } from "../../utils/projetos";

export default function FormularioModulo({ modulo, irmaos, onSalvar, onFechar }) {
  const [nome, setNome] = useState(modulo?.nome || "");
  const [erro, setErro] = useState(null);

  const salvar = (e) => {
    e.preventDefault();
    const problema = erroDoModulo(nome, irmaos, modulo?.id);
    if (problema) return setErro(problema);
    const r = onSalvar({ id: modulo?.id || gerarId(), nome });
    if (r.ok) onFechar();
  };

  return createPortal(
    <Modal titulo={modulo ? "Renomear módulo" : "Novo módulo"} rotuloId="form-modulo" onFechar={onFechar}>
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
