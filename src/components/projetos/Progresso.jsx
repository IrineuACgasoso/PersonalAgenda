// src/components/projetos/Progresso.jsx
// "31/35" (concluídas/total, em inteiros) + barrinha proporcional. Usado no
// projeto (lista e tela) e em cada pasta: a conta vem de progressoDaPasta,
// que soma tudo que está abaixo da pasta.
import { porcentagem } from "../../utils/projetos.js";

export default function Progresso({ progresso, rotulo }) {
  const { concluidas, total } = progresso;
  const pct = porcentagem(progresso);
  return (
    <span
      className={`tp-progresso${total > 0 && concluidas === total ? " completo" : ""}`}
      role="img"
      aria-label={`${rotulo ? `${rotulo}: ` : ""}${concluidas} de ${total} ideias concluídas`}
      title={`${concluidas} de ${total} concluídas`}
    >
      <span className="tp-progresso-barra" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </span>
      <span className="tp-progresso-num" aria-hidden="true">
        {concluidas}/{total}
      </span>
    </span>
  );
}
