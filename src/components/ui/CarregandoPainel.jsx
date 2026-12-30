// src/components/ui/CarregandoPainel.jsx

/**
 * Tela de "boot" exibida enquanto os dados do app ainda não carregaram
 * (ver App.jsx, enquanto `data` é null). A arte é a imagem do usuário
 * (public/abertura.webp, reduzida de assets/abertura-original.png); por cima
 * vêm, em SVG + CSS, a barra de carregamento dentro do visor e anéis, ondas e
 * faíscas ao redor.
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
            <clipPath id="boot-trilho">
              <rect x="104" y="120" width="32" height="5" rx="2.5" />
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
            <image className="boot-arte" href="/abertura.webp" x="-12" y="-12" width="264" height="264" />
            <rect className="boot-trilho" x="103" y="119" width="34" height="7" rx="3.5" />
            <g clipPath="url(#boot-trilho)">
              <rect className="boot-barra" x="104" y="120" width="32" height="5" />
              <rect className="boot-reflexo" x="94" y="120" width="8" height="5" />
            </g>
          </g>
        </svg>
        <span className="painel-carregando-texto">{texto}</span>
      </div>
    </div>
  );
}
