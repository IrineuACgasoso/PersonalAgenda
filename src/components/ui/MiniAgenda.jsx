// src/components/ui/MiniAgenda.jsx
// Mini agenda da semana (pequena e centralizada): a da tela da cadeira (só as
// aulas dela) e a do período (todas as cadeiras, cada uma na sua cor, com a
// legenda fora daqui). Cada bloco leva a própria cor (`--cor-rgb`); a caixa
// usa a cor herdada da tela. Horários que se cruzam ficam lado a lado (#32).
import { DIAS, DIAS_FULL } from "../../constants.js";
import { faixaDeHoras, percentualNaGrade } from "../../utils/agendaSemanal.js";
import { hexParaRgb } from "../../utils/calendario.js";
import { distribuirEmColunas } from "../../utils/conflitos.js";

// Sábado/domingo só aparecem se tiverem horário (a grade fica mais larga por dia).
function diasVisiveis(blocos) {
  const usados = new Set(blocos.map((b) => b.dia));
  return DIAS.map((_, i) => i).filter((i) => i < 5 || usados.has(i));
}

/**
 * `blocos`: [{ chave, dia, inicio, fim, local?, cor, nome? }]. Blocos sem
 * dia/início/fim válidos são ignorados.
 */
export default function MiniAgenda({ blocos, rotulo = "Aulas na semana", vazio = "Sem horários cadastrados." }) {
  const validos = blocos.filter((b) => b && Number.isInteger(b.dia) && b.inicio && b.fim);
  if (validos.length === 0) {
    return <p className="tc-vazio">{vazio}</p>;
  }
  const faixa = faixaDeHoras(validos);
  const horas = faixa.fim - faixa.inicio;
  const dias = diasVisiveis(validos);
  return (
    <div className="tc-mini-agenda" style={{ "--dias": dias.length, "--horas": horas }} aria-label={rotulo}>
      <div className="tc-mini-cabecalho">
        <span />
        {dias.map((d) => (
          <span key={d}>{DIAS[d]}</span>
        ))}
      </div>
      <div className="tc-mini-corpo">
        <div className="tc-mini-horas">
          {Array.from({ length: horas }, (_, i) => (
            <span key={i}>{faixa.inicio + i}h</span>
          ))}
        </div>
        {dias.map((d) => {
          const doDia = validos.filter((b) => b.dia === d);
          const posicoes = distribuirEmColunas(doDia);
          return (
            <div key={d} className="tc-mini-coluna">
              {doDia.map((b) => {
                const topo = percentualNaGrade(b.inicio, faixa.inicio, faixa.fim);
                const base = percentualNaGrade(b.fim, faixa.inicio, faixa.fim);
                const { coluna, colunas } = posicoes.get(b);
                return (
                  <div
                    key={b.chave}
                    className="tc-mini-bloco"
                    style={{
                      top: `${topo}%`,
                      height: `${Math.max(base - topo, 5)}%`,
                      "--col": coluna,
                      "--cols": colunas,
                      "--cor-rgb": hexParaRgb(b.cor),
                      borderColor: b.cor,
                    }}
                    title={`${b.nome ? `${b.nome} · ` : ""}${DIAS_FULL[d]} · ${b.inicio}–${b.fim}${b.local ? ` · ${b.local}` : ""}`}
                  >
                    <span>{b.inicio}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
