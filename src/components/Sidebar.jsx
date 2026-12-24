// src/components/Sidebar.jsx
import { useState, useRef } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Contact,
  Lightbulb,
  ListChecks,
  Repeat,
  Star,
  LayoutGrid,
  Menu,
  Download,
  Upload,
  CloudDownload,
  LogIn,
  LogOut,
  Bell,
  Sun,
} from "lucide-react";

// Formata o timestamp da última sincronização real com o servidor: só hora
// se foi hoje, com data se foi antes (evita "14:32" enganoso se já faz dias).
function formatarUltimaSincronizacao(timestamp) {
  if (!timestamp) return null;
  const data = new Date(timestamp);
  const hoje = new Date();
  const mesmoDia =
    data.getDate() === hoje.getDate() &&
    data.getMonth() === hoje.getMonth() &&
    data.getFullYear() === hoje.getFullYear();
  const hora = data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (mesmoDia) return `hoje às ${hora}`;
  const dataCurta = data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return `${dataCurta} às ${hora}`;
}

// Atalhos da barra inferior do celular (o resto fica no Menu).
const ABAS_BARRA = [
  { id: "hoje", rotulo: "Hoje", Icone: Sun },
  { id: "visaogeral", rotulo: "Calendário", Icone: LayoutGrid },
  { id: "agenda", rotulo: "Agenda", Icone: Calendar },
  { id: "afazeres", rotulo: "Afazeres", Icone: ListChecks },
];

export default function Sidebar({
  aba,
  setAba,
  status,
  online,
  ultimaSincronizacao,
  onExportarBackup,
  onImportarBackup,
  onRestaurarBackupNuvem,
  onAbrirLembretes,
  user,
  loginWithGoogle,
  logout,
}) {
  const [mobileAberta, setMobileAberta] = useState(false);
  const inputImportRef = useRef(null);

  const irPara = (novaAba) => {
    setAba(novaAba);
    setMobileAberta(false);
  };

  return (
    <>
      {/* Celular: barra de navegação embaixo, ao alcance do polegar. As 4
          telas do dia a dia ficam direto nela; o resto está no "Menu", que
          abre a sidebar deslizante (antes um botão ☰ solto no topo). */}
      <nav className="barra-inferior" aria-label="Navegação principal">
        {ABAS_BARRA.map(({ id, rotulo, Icone }) => (
          <button
            key={id}
            className={`barra-inferior-btn${aba === id ? " ativo" : ""}`}
            onClick={() => irPara(id)}
            aria-current={aba === id ? "page" : undefined}
          >
            <span className="barra-inferior-icone">
              <Icone size={20} />
            </span>
            {rotulo}
          </button>
        ))}
        <button
          className={`barra-inferior-btn${mobileAberta || !ABAS_BARRA.some((a) => a.id === aba) ? " ativo" : ""}`}
          onClick={() => setMobileAberta((v) => !v)}
          aria-label="Abrir menu"
          aria-expanded={mobileAberta}
        >
          <span className="barra-inferior-icone">
            <Menu size={20} />
          </span>
          Menu
        </button>
      </nav>

      {mobileAberta && <div className="sidebar-scrim" onClick={() => setMobileAberta(false)} />}

      <aside className={`sidebar${mobileAberta ? " mobile-aberta" : ""}`}>
        <div className="sidebar-header">
          <div className="logo-dot" />
          <span className="logo-text">Minha agenda</span>
        </div>

        <div className="sidebar-secao">
          <div className="sidebar-secao-label">
            <span>Visão</span>
          </div>
          <button className={`nav-btn${aba === "cadeiras" ? " ativo" : ""}`} onClick={() => irPara("cadeiras")}>
            <BookOpen size={17} /> Cadeiras
          </button>
          <button className={`nav-btn${aba === "rotinas" ? " ativo" : ""}`} onClick={() => irPara("rotinas")}>
            <Repeat size={17} /> Rotinas
          </button>
          <button className={`nav-btn${aba === "compromissos" ? " ativo" : ""}`} onClick={() => irPara("compromissos")}>
            <Star size={17} /> Compromissos
          </button>
          <button className={`nav-btn${aba === "afazeres" ? " ativo" : ""}`} onClick={() => irPara("afazeres")}>
            <ListChecks size={17} /> Afazeres
          </button>
          <button className={`nav-btn${aba === "certificados" ? " ativo" : ""}`} onClick={() => irPara("certificados")}>
            <Award size={17} /> Certificados
          </button>
          <button className={`nav-btn${aba === "curriculo" ? " ativo" : ""}`} onClick={() => irPara("curriculo")}>
            <Contact size={17} /> Currículo
          </button>
          <button className={`nav-btn${aba === "projetos" ? " ativo" : ""}`} onClick={() => irPara("projetos")}>
            <Lightbulb size={17} /> Projetos
          </button>
        </div>

        <div className="sidebar-secao">
          <div className="sidebar-secao-label">
            <span>Visão geral</span>
          </div>
          <button className={`nav-btn${aba === "hoje" ? " ativo" : ""}`} onClick={() => irPara("hoje")}>
            <Sun size={17} /> Hoje
          </button>
          <button className={`nav-btn${aba === "visaogeral" ? " ativo" : ""}`} onClick={() => irPara("visaogeral")}>
            <LayoutGrid size={17} /> Calendário geral
          </button>
          <button className={`nav-btn${aba === "agenda" ? " ativo" : ""}`} onClick={() => irPara("agenda")}>
            <Calendar size={17} /> Agenda da semana
          </button>
        </div>

        <div className="sidebar-secao">
          <div className="sidebar-secao-label">
            <span>Ajustes</span>
          </div>
          <button
            className="nav-btn"
            onClick={() => {
              setMobileAberta(false);
              onAbrirLembretes();
            }}
            title="Notificações de compromissos e avaliações (#23)"
          >
            <Bell size={17} /> Lembretes
          </button>
        </div>

        <div className="sidebar-secao backup-secao">
          <div className="sidebar-secao-label">
            <span>Backup</span>
          </div>
          <button className="nav-btn" onClick={onExportarBackup} title="Baixa um arquivo .json com todos os seus dados">
            <Download size={17} /> Exportar dados
          </button>
          <button
            className="nav-btn"
            onClick={() => inputImportRef.current?.click()}
            title="Restaura dados a partir de um backup .json"
          >
            <Upload size={17} /> Importar dados
          </button>
          {user && (
            <button
              className="nav-btn"
              onClick={onRestaurarBackupNuvem}
              title="Restaura a partir de um snapshot salvo automaticamente na nuvem"
            >
              <CloudDownload size={17} /> Restaurar da nuvem
            </button>
          )}
          <input
            ref={inputImportRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (arquivo) onImportarBackup(arquivo);
              e.target.value = "";
            }}
          />
        </div>

        {/* --- Conta / Nuvem & Status --- */}
        <div className="status-footer" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="Foto do usuário"
                    style={{ width: 26, height: 26, borderRadius: "50%" }}
                  />
                ) : (
                  <div className="logo-dot" />
                )}
                <span
                  className="subtle"
                  style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontSize: 12 }}
                >
                  {user.displayName || user.email}
                </span>
              </div>
              <button className="icon-btn-ghost" onClick={logout} title="Sair da conta">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button className="btn-secundario sidebar-entrar" onClick={loginWithGoogle}>
              <LogIn size={15} /> Entrar para sincronizar
            </button>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className={`status-dot ${online === false ? "offline" : status}`} />
            <span style={{ fontSize: 11.5 }}>
              {status === "desatualizado"
                ? "App desatualizado — recarregue a página"
                : online === false || status === "offline"
                  ? ultimaSincronizacao
                    ? `Offline — dados de ${formatarUltimaSincronizacao(ultimaSincronizacao)}`
                    : "Offline — sincroniza ao reconectar"
                  : status === "saved"
                    ? user
                      ? "Nuvem sincronizada"
                      : "Salvo localmente"
                    : status === "saving"
                      ? "Salvando..."
                      : status === "loading"
                        ? "Carregando..."
                        : "Erro ao salvar"}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
