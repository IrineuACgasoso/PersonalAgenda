// src/components/ui/CarregandoPainel.jsx

// Silhueta externa: usada no brilho, no contorno e no traço de luz que a percorre.
const CASCO = "M120 34C164 34 188 66 188 108L182 150L154 190L120 206L86 190L58 150L52 108C52 66 76 34 120 34Z";
const VISOR = "M68 102L120 116L172 102L166 142L134 166H106L74 142Z";

/**
 * Tela de "boot" exibida enquanto os dados do app ainda não carregaram
 * (ver App.jsx, enquanto `data` é null). Só SVG + CSS, sem imagem: o contorno
 * neon de um capacete futurista (desenho próprio) se traça sozinho, com a
 * barra de carregamento dentro do visor e anéis, ondas e faíscas ao redor.
 *
 * A barra é indeterminada: não há porcentagem real da carga, então ela
 * desacelera perto do fim (nunca completa) e o reflexo segue passando.
 */
export default function CarregandoPainel({ texto = "Carregando seu painel..." }) {
  return (
    <div className="loading-wrap">
      <div className="painel-carregando" role="status">
        <svg className="boot" viewBox="0 0 240 240" aria-hidden="true">
          <defs>
            <linearGradient id="boot-barra">
              <stop offset="0" stopColor="#22d3ee" />
              <stop offset="1" stopColor="#39ff88" />
            </linearGradient>
            <clipPath id="boot-visor">
              <path d={VISOR} />
            </clipPath>
            <clipPath id="boot-trilho">
              <rect x="86" y="129" width="68" height="10" rx="5" />
            </clipPath>
          </defs>

          <circle className="boot-onda" cx="120" cy="120" r="84" />
          <circle className="boot-onda boot-onda-2" cx="120" cy="120" r="84" />
          <circle className="boot-anel" cx="120" cy="120" r="114" />
          <circle className="boot-anel boot-anel-2" cx="120" cy="120" r="105" />

          <g className="boot-faiscas">
            <circle cx="34" cy="176" r="1.8" />
            <circle cx="58" cy="206" r="1.4" />
            <circle cx="92" cy="222" r="1.8" />
            <circle cx="150" cy="222" r="1.4" />
            <circle cx="184" cy="204" r="1.8" />
            <circle cx="208" cy="174" r="1.4" />
          </g>

          <g className="boot-capacete">
            <path className="boot-halo" d={CASCO} />
            <path className="boot-linha" pathLength="1" d={CASCO} />
            <path className="boot-linha" pathLength="1" d="M187 94L208 56L205 130L184 142" />
            <path className="boot-linha" pathLength="1" d="M53 94L32 56L35 130L56 142" />
            <path className="boot-linha" pathLength="1" d={VISOR} />
            <path className="boot-linha boot-fina" pathLength="1" d="M72 86C84 62 100 52 120 52S156 62 168 86" />
            <path className="boot-linha boot-fina" pathLength="1" d="M120 72L128 82L120 92L112 82Z" />
            <path className="boot-linha boot-fina" pathLength="1" d="M102 180L120 189L138 180" />
            <path className="boot-corrente" pathLength="1" d={CASCO} />

            <g clipPath="url(#boot-visor)">
              <rect className="boot-varredura" x="66" y="100" width="108" height="3" />
            </g>
            <rect className="boot-trilho" x="84" y="127" width="72" height="14" rx="7" />
            <g clipPath="url(#boot-trilho)">
              <rect className="boot-barra" x="86" y="129" width="68" height="10" />
              <rect className="boot-reflexo" x="66" y="129" width="16" height="10" />
            </g>
          </g>
        </svg>
        <span className="painel-carregando-texto">{texto}</span>
      </div>
    </div>
  );
}
