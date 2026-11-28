// src/components/projetos/FormularioProjeto.jsx
// Modal de criar/editar projeto: título, cor (nasce com a próxima da paleta,
// como as cadeiras) e link de referência opcional (GitHub, site…).
// Portal no <body>: aberto de dentro da TelaProjeto, o `position: fixed` do
// modal ficaria preso à caixa dela (backdrop-filter cria um novo contexto).
import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../ui/Dialogos.jsx";
import SeletorCor from "../ui/SeletorCor.jsx";
import { uid as gerarId } from "../../utils/id";
import { erroDoProjeto } from "../../utils/projetos";

export default function FormularioProjeto({ projeto, corInicial, onSalvar, onFechar }) {
  const [titulo, setTitulo] = useState(projeto?.titulo || "");
  const [cor, setCor] = useState(projeto?.cor || corInicial);
  const [link, setLink] = useState(projeto?.link || "");
  const [erro, setErro] = useState(null);

  const salvar = (e) => {
    e.preventDefault();
    const problema = erroDoProjeto({ titulo, link });
    if (problema) return setErro(problema);
    const r = onSalvar({ id: projeto?.id || gerarId(), titulo, cor, link });
    if (r.ok) onFechar();
  };

  return createPortal(
    <Modal titulo={projeto ? "Editar projeto" : "Novo projeto"} rotuloId="form-projeto" onFechar={onFechar}>
      <form className="form-projeto" onSubmit={salvar}>
        <div className="form-campo">
          <label className="form-campo-rotulo" htmlFor="projeto-titulo">
            Título
          </label>
          <input
            id="projeto-titulo"
            className="input"
            placeholder="ex: App de finanças"
            value={titulo}
            maxLength={80}
            onChange={(e) => setTitulo(e.target.value)}
            data-autofoco=""
          />
        </div>

        <div className="form-campo">
          <SeletorCor valor={cor} onChange={setCor} adiarMs={0} label="Cor" />
        </div>

        <div className="form-campo">
          <label className="form-campo-rotulo" htmlFor="projeto-link">
            Link de referência <span className="subtle">(opcional)</span>
          </label>
          <input
            id="projeto-link"
            className="input"
            inputMode="url"
            autoCapitalize="off"
            placeholder="ex: github.com/voce/projeto"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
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
