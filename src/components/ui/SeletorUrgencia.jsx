// src/components/ui/SeletorUrgencia.jsx
//
// Urgência como controle segmentado (Baixa · Média · Alta), cada opção com
// a bateria e o nome. Usado no formulário do afazer e no da ideia.
import { URGENCIA_CORES, URGENCIA_LABELS } from "../../constants.js";
import BarraUrgencia from "./BarraUrgencia.jsx";

export default function SeletorUrgencia({ valor, onChange }) {
  return (
    <div className="urgencia-picker" role="radiogroup" aria-label="Urgência">
      {[1, 2, 3].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={valor === n}
          className={`urgencia-opcao${valor === n ? " ativa" : ""}`}
          onClick={() => onChange(n)}
          style={{ "--cor-urgencia": URGENCIA_CORES[n] }}
        >
          <BarraUrgencia nivel={n} />
          {URGENCIA_LABELS[n]}
        </button>
      ))}
    </div>
  );
}
