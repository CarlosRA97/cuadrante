import React, { useState, useMemo } from "react";
import { 
  Calendar, ChevronLeft, ChevronRight, Download, Plane, Scale, 
  CheckCircle2, AlertTriangle, Sun, Moon, Edit3, RotateCcw, 
  UtensilsCrossed, ChefHat, Info, Printer
} from "lucide-react";

// ============================================================================
//  CONFIGURACIONES Y CONSTANTES GLOBALES (Inicializadas primero para evitar TDZ)
// ============================================================================
const AÑO = 2026;
const MESES_PLAN = [6, 7]; // julio, agosto (0-indexados)
const DIAS_CORTO = ["L", "M", "X", "J", "V", "S", "D"];
const DIAS_LARGO = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const TURNOS = {
  M: { label: "Mañana", inicio: 510, fin: 960 },      // 08:30–16:00 (7,5 h)
  T: { label: "Tarde-noche", inicio: 990, fin: 1440 },// 16:30–00:00 (7,5 h)
};
const turnoMin = (t) => TURNOS[t] ? TURNOS[t].fin - TURNOS[t].inicio : 0;

// Personal de plantilla
const PERSONAS = [
  { id: "ana", nombre: "Ana", rol: "camarero", color: "#e07a5f" },
  { id: "sol", nombre: "Sol", rol: "camarero", color: "#c9a227" },
  { id: "lucia", nombre: "Lucía", rol: "camarero", color: "#3d8361" },
  { id: "paquito", nombre: "Paquito", rol: "camarero", refuerzo: true, color: "#5b7db1" },
  { id: "francis", nombre: "Francis", rol: "cocinero", color: "#8a5a9e" },
  { id: "yau", nombre: "Yau", rol: "cocinero", color: "#4a9b8e" },
  { id: "loli", nombre: "Loli", rol: "cocinero", color: "#d4717b" },
];

const ROLES = {
  camarero: { label: "Camareros", icon: "uten", color: "#b85c3f" },
  cocinero: { label: "Cocineros", icon: "chef", color: "#6a4a8a" },
};

const VAC = {
  sol: [{ mes: 6, ini: 7, fin: 21 }],
  francis: [{ mes: 6, ini: 11, fin: 16 }],
  lucia: [{ mes: 7, ini: 1, fin: 15 }],
  loli: [{ mes: 7, ini: 3, fin: 15 }],
  yau: [{ mes: 7, ini: 16, fin: 30 }],
  ana: [{ mes: 7, ini: 16, fin: 30 }],
};

// ============================================================================
//  FUNCIONES AUXILIARES Y DE FORMATO
// ============================================================================
const diaSemanaLun0 = (date) => (date.getDay() + 6) % 7;
const fmtHora = (m) => { const mm = m % 1440; return `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`; };
const fmtDur = (min) => { const h = Math.floor(min / 60), m = min % 60; return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`; };
const diasDeMes = (mes) => new Date(AÑO, mes + 1, 0).getDate();
const esDomingo = (mes, d) => diaSemanaLun0(new Date(AÑO, mes, d)) === 6;
const dowDe = (mes, d) => diaSemanaLun0(new Date(AÑO, mes, d));
const K = (mes, d) => `${mes}-${d}`;
const enVac = (pid, mes, d) => (VAC[pid] || []).some((v) => v.mes === mes && d >= v.ini && d <= v.fin);

function noDisponible(pid, mes, d) {
  if (enVac(pid, mes, d)) return "V";
  
  if (mes === 6) { // Julio
    if (pid === "ana" && (d === 4 || d === 5)) return "L";
    if (pid === "sol" && (d === 25 || d === 26)) return "L";
    if (pid === "lucia" && (d === 18 || d === 19)) return "L";
    if (pid === "sol" && d === 6) return "L";
    if (pid === "paquito" && ![11, 16, 18, 19].includes(d)) return "X";
  } else { // Agosto
    if (pid === "paquito") return "X"; // Sin contrato en agosto
  }
  return null;
}

// ============================================================================
//  ESTILOS (Definidos antes de los componentes de React para evitar TDZ)
// ============================================================================
const INK = "#23201d";
const ACCENT = "#e07a5f";

const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap');
  * { box-sizing: border-box; }
  button { font-family: inherit; }
`;

const styles = {
  app: { fontFamily: "'DM Sans', sans-serif", background: "#f4efe9", color: INK, minHeight: "100vh" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 28px", borderBottom: `2px solid ${INK}`, background: "#fbf8f4", position: "sticky", top: 0, zIndex: 10, flexWrap: "wrap", gap: 12 },
  logo: { display: "flex", alignItems: "center", gap: 8, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 19, letterSpacing: "-0.02em", color: ACCENT },
  headRight: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  viewSwitch: { display: "flex", background: "#efe9e1", borderRadius: 999, padding: 3, border: "1px solid #e3dccf" },
  viewBtn: { padding: "7px 16px", border: "none", background: "transparent", borderRadius: 999, fontWeight: 600, fontSize: 13, cursor: "pointer", color: "#8a8178" },
  viewBtnActive: { background: "#fbf8f4", color: INK, boxShadow: "0 1px 3px rgba(0,0,0,0.12)" },
  iconBtn: { display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: "transparent", border: `2px solid ${INK}`, borderRadius: 999, fontWeight: 600, fontSize: 13, cursor: "pointer", color: INK },
  main: { maxWidth: 1180, margin: "0 auto", padding: "24px 20px 60px" },

  reorgAlert: { display: "flex", gap: 12, padding: "16px 20px", background: "#fffbeb", border: "2px solid #d97706", borderRadius: "16px", marginBottom: "20px", alignItems: "flex-start" },

  teamBlock: { marginBottom: 14 },
  teamRolHead: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#8a8178", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 8 },
  teamRow: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 },
  teamChip: { display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "#fbf8f4", border: "1px solid #e3dccf", borderRadius: 12 },
  dot: { width: 13, height: 13, borderRadius: "50%", flexShrink: 0 },
  teamTxt: { display: "flex", flexDirection: "column", flex: 1 },
  teamName: { fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", gap: 6 },
  refTag: { fontSize: 8, fontWeight: 800, color: "#b45309", background: "#fef3c7", border: "1px solid #fde68a", padding: "1px 5px", borderRadius: 4, textTransform: "uppercase" },
  teamHoras: { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 700, fontSize: 14, fontVariantNumeric: "tabular-nums" },

  editHint: { display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#8a8178", margin: "16px 0" },

  nav: { display: "flex", alignItems: "center", justifyContent: "center", gap: 20, marginBottom: 16 },
  navBtn: { width: 38, height: 38, borderRadius: "50%", border: `2px solid ${INK}`, background: "#fbf8f4", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: INK },
  navLabel: { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 700, fontSize: 20, minWidth: 220, textAlign: "center" },

  ganttWrap: { background: "#fbf8f4", border: `2px solid ${INK}`, borderRadius: 14, padding: 12, overflowX: "auto" },
  ganttHeadRow: { display: "grid", gridTemplateColumns: "150px repeat(7, minmax(112px, 1fr))", borderBottom: `2px solid ${INK}`, minWidth: 920 },
  ganttCorner: { fontWeight: 700, fontSize: 12, color: "#8a8178", padding: "8px 10px", display: "flex", alignItems: "center" },
  ganttDayHead: { display: "flex", flexDirection: "column", alignItems: "center", padding: "8px 4px", borderLeft: "1px solid #e3dccf", gap: 1 },
  ganttDow: { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 15 },
  ganttDate: { fontSize: 12, color: "#8a8178", fontWeight: 600 },
  ganttMes: { fontSize: 10, color: "#b3a99d" },
  ganttDomTag: { fontSize: 9, color: "#c9a227", fontWeight: 700, marginTop: 1 },
  ganttOut: { background: "#efe9e1", opacity: 0.5 },
  ganttRolSep: { gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: "#8a8178", textTransform: "uppercase", letterSpacing: "0.04em", padding: "8px 10px 4px", minWidth: 920, background: "#f4efe9" },
  ganttRow: { display: "grid", gridTemplateColumns: "150px repeat(7, minmax(112px, 1fr))", borderBottom: "1px solid #ece5da", minWidth: 920, alignItems: "stretch" },
  ganttName: { display: "flex", alignItems: "center", gap: 8, padding: "10px" },
  ganttNameTxt: { display: "flex", flexDirection: "column", lineHeight: 1.2 },
  ganttNameMain: { fontWeight: 700, fontSize: 14 },
  ganttNameSub: { fontSize: 11, color: "#8a8178", fontVariantNumeric: "tabular-nums" },
  ganttCell: { borderLeft: "1px solid #ece5da", padding: 6, display: "flex", alignItems: "center", minHeight: 46, cursor: "pointer" },
  track: { position: "relative", width: "100%", height: 28, background: "#f1ece4", borderRadius: 6 },
  bar: { position: "absolute", top: 0, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", minWidth: 4 },
  barTxt: { fontSize: 10, fontWeight: 700, color: "#fff", whiteSpace: "nowrap", padding: "0 4px", textShadow: "0 1px 1px rgba(0,0,0,0.25)" },
  cellRest: { width: "100%", textAlign: "center", fontSize: 11, color: "#b3a99d", fontStyle: "italic" },
  cellVac: { width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 4, fontSize: 11, fontWeight: 600, color: "#5b7db1", background: "#eaf0f7", borderRadius: 6, padding: "5px 0" },
  ganttRulerRow: { display: "grid", gridTemplateColumns: "150px repeat(7, minmax(112px, 1fr))", minWidth: 920, marginTop: 2 },
  ruler: { position: "relative", width: "100%", height: 14 },
  tick: { position: "absolute", transform: "translateX(-50%)", fontSize: 9, color: "#b3a99d", fontVariantNumeric: "tabular-nums" },

  monthGrid: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 },
  dowHead: { textAlign: "center", fontWeight: 700, fontSize: 12, color: "#8a8178", padding: "4px 0" },
  emptyCell: { minHeight: 120 },
  dayCell: { minHeight: 120, background: "#fbf8f4", border: "1.5px solid #e3dccf", borderRadius: 10, padding: 6, display: "flex", flexDirection: "column", gap: 4 },
  daySunday: { background: "#fdfaf0", borderColor: "#ead9a8" },
  dayTop: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  dayNum: { fontWeight: 700, fontSize: 14 },
  dayList: { display: "flex", flexDirection: "column", gap: 3 },
  dayPill: { display: "flex", alignItems: "center", gap: 3, fontSize: 10, fontWeight: 600, padding: "3px 5px", borderRadius: 5, whiteSpace: "nowrap", overflow: "hidden" },

  avisoCard: { marginTop: 24, background: "#fdf6ec", border: "2px solid #e9c89a", borderRadius: 16, padding: 20 },
  avisoHead: { display: "flex", alignItems: "center", gap: 9, marginBottom: 8 },
  avisoTitle: { fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 18, fontWeight: 700, margin: 0 },
  avisoTxt: { fontSize: 13, color: "#6a6258", lineHeight: 1.5, margin: "0 0 14px" },
  avisoMes: { fontSize: 12, fontWeight: 700, color: "#b87333", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 },
  avisoList: { display: "flex", flexDirection: "column", gap: 7 },
  avisoItem: { display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "#fff", borderRadius: 9, border: "1px solid #ead9a8" },
  avisoDia: { fontWeight: 700, fontSize: 13, minWidth: 58, fontVariantNumeric: "tabular-nums" },
  avisoTurno: { fontSize: 13, color: "#6a6258", flex: 1 },
  avisoRol: { fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 999 },

  legalCard: { marginTop: 24, background: "#fbf8f4", border: `2px solid ${INK}`, borderRadius: 16, padding: 22, boxShadow: "4px 4px 0 rgba(35,32,29,0.12)" },
  legalHead: { display: "flex", alignItems: "center", gap: 10, marginBottom: 16 },
  legalTitle: { fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 18, fontWeight: 700, margin: 0 },
  legalGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 },
  legalItem: { display: "flex", gap: 8, padding: 12, background: "#f4efe9", borderRadius: 10, border: "1px solid #e3dccf" },
  legalItemTitle: { fontWeight: 700, fontSize: 13 },
  legalItemDet: { fontSize: 12, color: "#6a6258", marginTop: 2, lineHeight: 1.4 },

  /* ESTILOS DE COMPILACIÓN DE PDF (RENDERIZADO SEGURO ABAJO EN EL DOM) */
  pdfHiddenContainer: {
    position: "absolute",
    top: "300vh", // Colocado al final del canvas para un renderizado seguro
    left: 0,
    width: "277mm", // Ajustado exactamente para el área imprimible de A4 apaisado con márgenes
    fontFamily: "'DM Sans', sans-serif",
    color: "#000",
    backgroundColor: "#fff",
    padding: "0",
    boxSizing: "border-box"
  },
  pdfHeaderBlock: {
    borderBottom: "3px solid #23201d",
    paddingBottom: "12px",
    marginBottom: "18px"
  },
  pdfDocTitle: {
    fontSize: "24px",
    fontWeight: "bold",
    margin: "0 0 4px 0",
    color: "#23201d",
    fontFamily: "Arial, sans-serif"
  },
  pdfDocSub: {
    fontSize: "13px",
    margin: "0 0 4px 0",
    color: "#555"
  },
  pdfDocMeta: {
    fontSize: "11px",
    color: "#777",
    margin: 0
  },
  pdfPageBreak: {
    marginBottom: "0px",
    padding: "10px 0",
    backgroundColor: "#fff"
  },
  pdfWeekHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1.5px solid #23201d",
    paddingBottom: "6px",
    marginBottom: "12px"
  },
  pdfWeekTitle: {
    fontSize: "16px",
    fontWeight: "bold",
    margin: 0,
    color: "#e07a5f"
  },
  pdfWeekBadge: {
    fontSize: "11px",
    fontWeight: "bold",
    color: "#fff",
    backgroundColor: "#23201d",
    padding: "3px 8px",
    borderRadius: "4px"
  },
  pdfTable: {
    width: "100%",
    borderCollapse: "collapse",
    marginBottom: "15px",
    tableLayout: "fixed" // Respeta los anchos declarados en <colgroup>
  },
  pdfTh: {
    backgroundColor: "#f5f5f5",
    color: "#222",
    fontSize: "11px",
    fontWeight: "bold",
    textAlign: "center",
    padding: "8px 4px",
    border: "1px solid #ddd"
  },
  pdfOutTh: {
    backgroundColor: "#eaeaea",
    color: "#888"
  },
  pdfTdName: {
    padding: "8px 6px",
    border: "1px solid #ddd",
    fontSize: "11px",
    textAlign: "left",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis"
  },
  pdfColorIndicator: {
    display: "inline-block",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    flexShrink: 0
  },
  pdfTdVal: {
    padding: "6px 4px",
    border: "1px solid #ddd",
    fontSize: "11px",
    textAlign: "center"
  },
  pdfOutTd: {
    backgroundColor: "#fafafa",
    color: "#bbb"
  },
  pdfTdVac: {
    backgroundColor: "#eaf0f7",
    color: "#5b7db1"
  },
  pdfTdDesc: {
    backgroundColor: "#fafafa",
    fontStyle: "italic"
  },
  pdfTdTotal: {
    fontSize: "11px",
    fontWeight: "bold",
    textAlign: "center",
    padding: "6px",
    border: "1px solid #ddd"
  },
  pdfFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: "9px",
    color: "#777",
    marginTop: "10px",
    borderTop: "1px solid #eee",
    paddingTop: "6px"
  }
};

// ============================================================================
//  LÓGICA DEL PLANIFICADOR AUTOMÁTICO
// ============================================================================
function generar() {
  const plan = {};
  const minSemana = {}, diasSemana = {};
  const horasGlobales = {}; // Carga acumulada para balancear equitativamente
  
  PERSONAS.forEach((p) => { 
    minSemana[p.id] = {}; 
    diasSemana[p.id] = {}; 
    horasGlobales[p.id] = 0; 
  });
  
  const semKey = (mes, d) => { 
    const f = new Date(AÑO, mes, d); 
    const l = new Date(f); 
    l.setDate(f.getDate() - diaSemanaLun0(f)); 
    return l.getTime(); 
  };

  const dias = [];
  for (const mes of MESES_PLAN) {
    const nd = diasDeMes(mes);
    for (let d = 1; d <= nd; d++) {
      const k = K(mes, d); plan[k] = {};
      PERSONAS.forEach((p) => { plan[k][p.id] = noDisponible(p.id, mes, d) === "V" ? "V" : null; });
      dias.push({ mes, d, wd: diaSemanaLun0(new Date(AÑO, mes, d)), sk: semKey(mes, d) });
    }
  }

  const prev = (m, d) => (d > 1 ? [m, d - 1] : (m > MESES_PLAN[0] ? [m - 1, diasDeMes(m - 1)] : null));
  const next = (m, d) => (d < diasDeMes(m) ? [m, d + 1] : (m < MESES_PLAN[MESES_PLAN.length - 1] ? [m + 1, 1] : null));
  const turnoDe = (pid, m, d) => { const v = plan[K(m, d)]?.[pid]; return v === "T" ? "T" : v === "M" ? "M" : null; };

  const puede = (p, tt, mes, d, sk) => {
    const k = K(mes, d);
    if (plan[k][p.id] !== null) return false;
    if (noDisponible(p.id, mes, d)) return false;
    
    // Regla de un único descanso semanal (máximo 6 días laborales)
    if ((diasSemana[p.id][sk] || 0) >= 6) return false;
    // Límite ampliado de 45 horas semanales en semanas críticas
    if ((minSemana[p.id][sk] || 0) + turnoMin(tt) > 45 * 60) return false;
    
    // Descanso entre jornadas de 12h (Noche -> Mañana bloqueado)
    if (tt === "M") { const pr = prev(mes, d); if (pr && turnoDe(p.id, pr[0], pr[1]) === "T") return false; }
    if (tt === "T") { const nx = next(mes, d); if (nx && turnoDe(p.id, nx[0], nx[1]) === "M") return false; }
    return true;
  };

  const asignar = (p, tt, mes, d, sk) => {
    plan[K(mes, d)][p.id] = tt;
    minSemana[p.id][sk] = (minSemana[p.id][sk] || 0) + turnoMin(tt);
    diasSemana[p.id][sk] = (diasSemana[p.id][sk] || 0) + 1;
    horasGlobales[p.id] += turnoMin(tt);
  };

  const cubrirMinimo = ({ mes, d, sk }) => {
    ["M", "T"].forEach((tt) => {
      // Domingos tarde cerrado por descanso general
      const esDom = esDomingo(mes, d);
      if (esDom && tt === "T") return;

      ["camarero", "cocinero"].forEach((rolPuesto) => {
        // 1ª prioridad: Especialistas con menor balance de horas globales acumuladas
        let cands = PERSONAS.filter((p) => p.rol === rolPuesto && puede(p, tt, mes, d, sk))
          .sort((a, b) => (horasGlobales[a.id] || 0) - (horasGlobales[b.id] || 0));
        if (cands[0]) { asignar(cands[0], tt, mes, d, sk); return; }
        
        // 2ª prioridad: Apoyo de rol polivalente con menor balance de horas
        const rolOtro = rolPuesto === "camarero" ? "cocinero" : "camarero";
        cands = PERSONAS.filter((p) => p.rol === rolOtro && puede(p, tt, mes, d, sk))
          .sort((a, b) => (horasGlobales[a.id] || 0) - (horasGlobales[b.id] || 0));
        if (cands[0]) { asignar(cands[0], tt, mes, d, sk); return; }
      });
    });
  };

  const reforzarNoche = ({ mes, d, sk }) => {
    if (esDomingo(mes, d)) return;

    const wd = diaSemanaLun0(new Date(AÑO, mes, d));
    // Refuerzo de cenas fines de semana (Viernes o Sábado)
    if (wd === 4 || wd === 5) { 
      for (const rolPref of ["camarero", "cocinero"]) {
        const extra = PERSONAS.filter((p) => p.rol === rolPref && puede(p, "T", mes, d, sk))
          .sort((a, b) => (horasGlobales[a.id] || 0) - (horasGlobales[b.id] || 0));
        if (extra[0]) { asignar(extra[0], "T", mes, d, sk); break; }
      }
    }
  };

  const findes = dias.filter((x) => x.wd >= 4); // Viernes, Sábado y Domingo
  const diario = dias.filter((x) => x.wd < 4);
  
  findes.forEach(cubrirMinimo);
  diario.forEach(cubrirMinimo);
  findes.concat(diario).forEach(reforzarNoche);

  return plan;
}

function calcularCobertura(plan) {
  const avisos = [];
  
  for (const mes of MESES_PLAN) {
    const nd = diasDeMes(mes);
    for (let d = 1; d <= nd; d++) {
      const k = K(mes, d);
      const diaPlan = plan[k] || {};
      
      const cobertura = {
        M: { camarero: 0, cocinero: 0 },
        T: { camarero: 0, cocinero: 0 }
      };

      PERSONAS.forEach(p => {
        const turno = diaPlan[p.id];
        if (turno === "M" || turno === "T") {
          cobertura[turno][p.rol]++;
        }
      });

      // Lógica de compensaciones por polivalencia
      if (cobertura.M.camarero === 0 && cobertura.M.cocinero > 1) { cobertura.M.camarero++; cobertura.M.cocinero--; }
      if (cobertura.M.cocinero === 0 && cobertura.M.camarero > 1) { cobertura.M.cocinero++; cobertura.M.camarero--; }
      if (cobertura.M.camarero < 1) avisos.push({ mes, d, turno: "Mañana", rol: "camarero" });
      if (cobertura.M.cocinero < 1) avisos.push({ mes, d, turno: "Mañana", rol: "cocinero" });

      const esDom = esDomingo(mes, d);
      if (!esDom) {
        if (cobertura.T.camarero === 0 && cobertura.T.cocinero > 1) { cobertura.T.camarero++; cobertura.T.cocinero--; }
        if (cobertura.T.cocinero === 0 && cobertura.T.camarero > 1) { cobertura.T.cocinero++; cobertura.T.camarero--; }

        const wd = diaSemanaLun0(new Date(AÑO, mes, d));
        const esPico = (wd === 4 || wd === 5);
        const minCamarerosTarde = esPico ? 2 : 1;

        if (cobertura.T.camarero < minCamarerosTarde) avisos.push({ mes, d, turno: "Tarde-noche", rol: "camarero" });
        if (cobertura.T.cocinero < 1) avisos.push({ mes, d, turno: "Tarde-noche", rol: "cocinero" });
      }
    }
  }
  return avisos;
}

function horasPeriodo(plan, mes = null) {
  const t = {}; PERSONAS.forEach((p) => (t[p.id] = 0));
  const meses = mes === null ? MESES_PLAN : [mes];
  meses.forEach((m) => {
    const nd = diasDeMes(m);
    for (let d = 1; d <= nd; d++) {
      const k = K(m, d);
      PERSONAS.forEach((p) => { 
        const v = plan[k]?.[p.id]; 
        if (v && v !== "V") t[p.id] += turnoMin(v); 
      });
    }
  });
  return t;
}

// ============================================================================
//  COMPONENTE PRINCIPAL (REACT APP)
// ============================================================================
export default function App() {
  const [plan, setPlan] = useState(() => generar());
  const [vista, setVista] = useState("semana");
  const [pdfLoading, setPdfLoading] = useState(false);

  const avisos = useMemo(() => calcularCobertura(plan), [plan]);
  const totales = useMemo(() => horasPeriodo(plan), [plan]);

  const ciclar = (mes, d, pid) => {
    const k = K(mes, d);
    setPlan((prev) => {
      const nuevo = { ...prev, [k]: { ...prev[k] } };
      const actual = nuevo[k][pid];
      if (actual === "V") return prev; // Vacaciones inalterables
      
      let sig;
      if (actual === null) sig = "M";
      else if (actual === "M") sig = "T";
      else sig = null;
      
      nuevo[k][pid] = sig;
      return nuevo;
    });
  };

  const reset = () => setPlan(generar());

  const exportar = () => {
    let txt = `CUADRANTE DE TURNOS — JULIO + AGOSTO ${AÑO}\nConvenio Hostelería de Málaga (1 Descanso)\n=============================\n\n`;
    MESES_PLAN.forEach((mes) => {
      txt += `\n### ${MESES[mes].toUpperCase()} ###\n\n`;
      const nd = diasDeMes(mes);
      for (let d = 1; d <= nd; d++) {
        txt += `${String(d).padStart(2, "0")} ${DIAS_LARGO[dowDe(mes, d)]}\n`;
        ["camarero", "cocinero"].forEach((rol) => {
          PERSONAS.filter((p) => p.rol === rol).forEach((p) => {
            const v = plan[K(mes, d)]?.[p.id];
            if (v === "V") txt += `    · ${p.nombre} (${rol}): VACACIONES\n`;
            else if (v) txt += `    · ${p.nombre} (${rol}): ${fmtHora(TURNOS[v].inicio)}–${fmtHora(TURNOS[v].fin)}\n`;
          });
        });
        txt += "\n";
      }
    });
    txt += "RESUMEN DE HORAS (julio + agosto)\n";
    PERSONAS.forEach((p) => { txt += `  ${p.nombre} (${p.rol}): ${fmtDur(totales[p.id])}\n`; });
    const blob = new Blob([txt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "cuadrante-1descanso.txt"; a.click();
  };

  const exportarPDF = () => {
    setPdfLoading(true);
    const element = document.getElementById("pdf-compile-target");
    
    const opt = {
      margin:       10,
      filename:     `cuadrante-semanal-verano-${AÑO}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, logging: false },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' },
      pagebreak:    { mode: ['css', 'legacy'] }
    };

    const run = () => {
      window.html2pdf().set(opt).from(element).save().then(() => {
        setPdfLoading(false);
      }).catch(err => {
        console.error(err);
        setPdfLoading(false);
      });
    };

    if (!window.html2pdf) {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.onload = run;
      document.head.appendChild(script);
    } else {
      run();
    }
  };

  return (
    <div style={styles.app}>
      <style>{globalCSS}</style>
      <header style={styles.header}>
        <div style={styles.logo}>
          <Calendar size={22} strokeWidth={2.5} />
          <span>CUADRANTE · 1 DESCANSO SEMANAL</span>
        </div>
        <div style={styles.headRight}>
          <div style={styles.viewSwitch}>
            <button onClick={() => setVista("semana")} style={{ ...styles.viewBtn, ...(vista === "semana" ? styles.viewBtnActive : {}) }}>Semana</button>
            <button onClick={() => setVista("mes")} style={{ ...styles.viewBtn, ...(vista === "mes" ? styles.viewBtnActive : {}) }}>Mes</button>
          </div>
          <button style={styles.iconBtn} onClick={reset} title="Re-generar cuadrante óptimo"><RotateCcw size={15} /> Auto-Distribución</button>
          <button style={styles.iconBtn} onClick={exportarPDF} disabled={pdfLoading}>
            <Printer size={15} /> {pdfLoading ? "Preparando PDF..." : "Exportar PDF Semanal"}
          </button>
          <button style={styles.iconBtn} onClick={exportar}><Download size={15} /> Exportar TXT</button>
        </div>
      </header>

      <main style={styles.main}>
        {/* Alerta de Configuración */}
        <div style={styles.reorgAlert}>
          <Info size={18} className="text-amber-700" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong className="block text-amber-900 font-bold mb-0.5">Planificación de Cobertura Estricta (1 Descanso Semanal):</strong>
            <span className="text-xs text-amber-800">
              La planificación está configurada con la regla de <strong>1 único descanso semanal</strong> (máximo 6 días de trabajo consecutivos / 45h semanales críticas). El algoritmo reparte y equilibra las horas de forma equitativa a lo largo de todo el verano. No obstante, por limitaciones estructurales de plantilla frente al calendario de vacaciones de agosto, se presentarán algunos turnos descubiertos entre semana, detallados en la sección inferior.
            </span>
          </div>
        </div>

        {/* Carga laboral de la plantilla */}
        {["camarero", "cocinero"].map((rol) => (
          <div key={rol} style={styles.teamBlock}>
            <div style={styles.teamRolHead}>
              {ROLES[rol].icon === "uten" ? <UtensilsCrossed size={15} /> : <ChefHat size={15} />}
              <span>{ROLES[rol].label} (Carga Total Acumulada)</span>
            </div>
            <div style={styles.teamRow}>
              {PERSONAS.filter((p) => p.rol === rol).map((p) => (
                <div key={p.id} style={styles.teamChip}>
                  <div style={{ ...styles.dot, background: p.color }} />
                  <div style={styles.teamTxt}>
                    <span style={styles.teamName}>
                      {p.nombre}
                      {p.refuerzo && <span style={styles.refTag}>Refuerzo Jul</span>}
                    </span>
                  </div>
                  <span style={styles.teamHoras}>{fmtDur(totales[p.id])}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        <p style={styles.editHint}><Edit3 size={13} /> Pulsa sobre cualquier celda del cuadrante para rotar turnos manualmente si lo requieres (Mañana → Tarde → Descanso).</p>

        {vista === "semana" ? <VistaSemana plan={plan} ciclar={ciclar} personas={PERSONAS} /> : <VistaMes plan={plan} ciclar={ciclar} personas={PERSONAS} />}

        <CoberturaPanel avisos={avisos} />

        {/* Notas Legales */}
        <section style={styles.legalCard}>
          <div style={styles.legalHead}><Scale size={18} /><h2 style={styles.legalTitle}>Notas legales — Convenio Hostelería de Málaga (Optimizado)</h2></div>
          <div style={styles.legalGrid}>
            {[
              ["Descanso Semanal Único", "Se aplica la regla de 1 descanso semanal ininterrumpido. El personal puede trabajar un máximo de 6 días seguidos."],
              ["Horario del Local", "Abierto de 08:30 a 00:00. Turno de Mañana (08:30–16:00) y Tarde-Noche (16:30–00:00). Ambos de 7.5 horas efectivas."],
              ["Jornada en Temporada Alta", "Permite que los empleados activos aumenten su jornada a un máximo de 45 horas semanales durante semanas críticas de verano."],
              ["Descanso entre Jornadas", "Mínimo obligatorio de 12 horas. El generador bloquea la rotación Noche el día anterior -> Mañana al día siguiente."],
              ["Polivalencia de la Plantilla", "Todo el equipo tiene capacidad de actuar como comodín (los cocineros apoyan en barra y los camareros en cocina) para mitigar vacíos."],
              ["Paquito (Art. 15 ET)", "Refuerzo por temporada activo exclusivamente en julio (días 11, 16, 18, 19). No disponible para la crítica campaña de agosto."],
            ].map(([t, dsc], i) => (
              <div key={i} style={styles.legalItem}><CheckCircle2 size={15} style={{ color: "#2f7a52", flexShrink: 0, marginTop: 2 }} /><div><div style={styles.legalItemTitle}>{t}</div><div style={styles.legalItemDet}>{dsc}</div></div></div>
            ))}
          </div>
        </section>
      </main>

      {/* Contenedor de renderizado para exportación de PDF */}
      <PdfCompileContainer plan={plan} personas={PERSONAS} />
    </div>
  );
}

// ============================================================================
//  COMPONENTE VISTA SEMANA
// ============================================================================
function VistaSemana({ plan, ciclar, personas }) {
  const semanas = useMemo(() => {
    const set = new Set();
    MESES_PLAN.forEach((mes) => {
      const nd = diasDeMes(mes);
      for (let d = 1; d <= nd; d++) { 
        const f = new Date(AÑO, mes, d); 
        const l = new Date(f); 
        l.setDate(f.getDate() - diaSemanaLun0(f)); 
        set.add(l.getTime()); 
      }
    });
    return [...set].sort((a, b) => a - b).map((t) => new Date(t));
  }, []);

  const [semIdx, setSemIdx] = useState(0);
  const lunes = semanas[semIdx];
  const dias = Array.from({ length: 7 }, (_, i) => { const x = new Date(lunes); x.setDate(lunes.getDate() + i); return x; });

  const minH = 8 * 60, maxH = 24 * 60, span = maxH - minH;
  const pct = (m) => `${((m - minH) / span) * 100}%`;
  const wPct = (a, b) => `${((b - a) / span) * 100}%`;
  const ticks = [8, 11, 14, 17, 20, 23].map((h) => h * 60);
  const enPlan = (f) => MESES_PLAN.includes(f.getMonth()) && f.getFullYear() === AÑO;

  const totalSemana = (pid) => dias.reduce((acc, f) => { 
    if (!enPlan(f)) return acc; 
    const v = plan[K(f.getMonth(), f.getDate())]?.[pid]; 
    return acc + (v && v !== "V" ? turnoMin(v) : 0); 
  }, 0);

  const fin = dias[6];
  const etiqueta = lunes ? `${lunes.getDate()} ${MESES[lunes.getMonth()].slice(0, 3)} – ${fin.getDate()} ${MESES[fin.getMonth()].slice(0, 3)}` : "";

  return (
    <div>
      <div style={styles.nav}>
        <button style={styles.navBtn} disabled={semIdx === 0} onClick={() => setSemIdx((s) => Math.max(0, s - 1))}><ChevronLeft size={18} /></button>
        <span style={styles.navLabel}>{etiqueta}</span>
        <button style={styles.navBtn} disabled={semIdx >= semanas.length - 1} onClick={() => setSemIdx((s) => Math.min(semanas.length - 1, s + 1))}><ChevronRight size={18} /></button>
      </div>

      <div style={styles.ganttWrap}>
        <div style={styles.ganttHeadRow}>
          <div style={styles.ganttCorner}>Trabajador</div>
          {dias.map((f, i) => (
            <div key={i} style={{ ...styles.ganttDayHead, ...(enPlan(f) ? {} : styles.ganttOut) }}>
              <span style={styles.ganttDow}>{DIAS_CORTO[i]}</span>
              <span style={styles.ganttDate}>{f.getDate()}<span style={styles.ganttMes}> {MESES[f.getMonth()].slice(0, 3)}</span></span>
              {enPlan(f) && f.getDay() === 0 && <span style={styles.ganttDomTag}>domingo</span>}
            </div>
          ))}
        </div>

        {["camarero", "cocinero"].map((rol) => (
          <React.Fragment key={rol}>
            <div style={styles.ganttRolSep}>{ROLES[rol].icon === "uten" ? <UtensilsCrossed size={12} /> : <ChefHat size={12} />} {ROLES[rol].label}</div>
            {personas.filter((p) => p.rol === rol).map((p) => (
              <div key={p.id} style={styles.ganttRow}>
                <div style={styles.ganttName}>
                  <div style={{ ...styles.dot, background: p.color }} />
                  <div style={styles.ganttNameTxt}>
                    <span style={styles.ganttNameMain}>{p.nombre}</span>
                    <span style={styles.ganttNameSub}>{fmtDur(totalSemana(p.id))} · sem.</span>
                  </div>
                </div>
                {dias.map((f, i) => {
                  if (!enPlan(f)) return <div key={i} style={{ ...styles.ganttCell, ...styles.ganttOut }} />;
                  const v = plan[K(f.getMonth(), f.getDate())]?.[p.id];
                  let cont;
                  if (v === "V") cont = <div style={styles.cellVac}><Plane size={11} /> Vacac.</div>;
                  else if (!v) cont = <div style={styles.cellRest}>Descanso</div>;
                  else { 
                    const tr = TURNOS[v]; 
                    cont = (
                      <div style={styles.track}>
                        <div style={{ ...styles.bar, left: pct(tr.inicio), width: wPct(tr.inicio, tr.fin), background: p.color }}>
                          <span style={styles.barTxt}>{fmtHora(tr.inicio)}–{fmtHora(tr.fin)}</span>
                        </div>
                      </div>
                    ); 
                  }
                  return <div key={i} style={styles.ganttCell} onClick={() => ciclar(f.getMonth(), f.getDate(), p.id)} role="button">{cont}</div>;
                })}
              </div>
            ))}
          </React.Fragment>
        ))}

        <div style={styles.ganttRulerRow}>
          <div style={styles.ganttName} />
          {dias.map((f, i) => (
            <div key={i} style={styles.ganttCell}>{enPlan(f) && <div style={styles.ruler}>{ticks.map((tk) => <span key={tk} style={{ ...styles.tick, left: pct(tk) }}>{fmtHora(tk).slice(0, 2)}</span>)}</div>}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
//  COMPONENTE VISTA MES
// ============================================================================
function VistaMes({ plan, ciclar, personas }) {
  const [mesIdx, setMesIdx] = useState(0);
  const mes = MESES_PLAN[mesIdx];
  const offset = diaSemanaLun0(new Date(AÑO, mes, 1));
  const nd = diasDeMes(mes);
  const celdas = [];
  for (let i = 0; i < offset; i++) celdas.push(null);
  for (let d = 1; d <= nd; d++) celdas.push(d);

  return (
    <div>
      <div style={styles.nav}>
        <button style={styles.navBtn} disabled={mesIdx === 0} onClick={() => setMesIdx((m) => Math.max(0, m - 1))}><ChevronLeft size={18} /></button>
        <span style={styles.navLabel}>{MESES[mes].charAt(0).toUpperCase() + MESES[mes].slice(1)} {AÑO}</span>
        <button style={styles.navBtn} disabled={mesIdx >= MESES_PLAN.length - 1} onClick={() => setMesIdx((m) => Math.min(MESES_PLAN.length - 1, m + 1))}><ChevronRight size={18} /></button>
      </div>
      <div style={styles.monthGrid}>
        {DIAS_CORTO.map((d, i) => <div key={i} style={styles.dowHead}>{d}</div>)}
        {celdas.map((d, i) => {
          if (!d) return <div key={i} style={styles.emptyCell} />;
          const dom = esDomingo(mes, d);
          const dato = plan[K(mes, d)] || {};
          return (
            <div key={i} style={{ ...styles.dayCell, ...(dom ? styles.daySunday : {}) }}>
              <div style={styles.dayTop}><span style={styles.dayNum}>{d}</span>{dom && <Sun size={11} style={{ color: "#c9a227" }} />}</div>
              <div style={styles.dayList}>
                {personas.map((p) => {
                  const v = dato[p.id];
                  if (!v) return null;
                  if (v === "V") return <div key={p.id} style={{ ...styles.dayPill, background: "#eaf0f7", color: "#5b7db1" }}><Plane size={9} /> {p.nombre}</div>;
                  const tr = TURNOS[v];
                  return (
                    <div key={p.id} onClick={() => ciclar(mes, d, p.id)} style={{ ...styles.dayPill, background: p.color + "22", color: p.color, cursor: "pointer", borderLeft: `3px solid ${p.color}` }} title={`${p.nombre} (${p.rol}): ${fmtHora(tr.inicio)}–${fmtHora(tr.fin)}`}>
                      {v === "T" ? <Moon size={9} /> : <Sun size={9} />} {p.nombre.slice(0, 4)} {fmtHora(tr.inicio).slice(0, 5)}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
//  COMPONENTE PANEL DE COBERTURA
// ============================================================================
function CoberturaPanel({ avisos }) {
  if (avisos.length === 0) {
    return (
      <section style={{ ...styles.avisoCard, borderColor: "#bfe0cc", background: "#eef7f1" }}>
        <div style={styles.avisoHead}><CheckCircle2 size={18} style={{ color: "#2f7a52" }} /><h2 style={styles.avisoTitle}>100% de Cobertura Alcanzado</h2></div>
        <p style={styles.avisoTxt}>¡Excelente! Con la distribución actual del personal todo el verano está perfectamente cubierto.</p>
      </section>
    );
  }

  const jul = avisos.filter((a) => a.mes === 6);
  const ago = avisos.filter((a) => a.mes === 7);

  return (
    <section style={styles.avisoCard}>
      <div style={styles.avisoHead}><AlertTriangle size={18} style={{ color: "#c0392b" }} /><h2 style={styles.avisoTitle}>Turnos sin cobertura ({avisos.length})</h2></div>
      <p style={styles.avisoTxt}>
        Los fines de semana se priorizan en el algoritmo y están cubiertos. Sin embargo, al prescindir de personal de refuerzo adicional en agosto, las coincidencias de periodos de vacaciones programados (como las ausencias simultáneas de Lucía/Loli y Ana/Yau) provocan inevitables vacíos en días laborables de diario. Utiliza el cuadrante para reorganizar o asignar turnos manualmente.
      </p>
      {[{ t: "Julio", l: jul }, { t: "Agosto", l: ago }].map((g) => g.l.length > 0 && (
        <div key={g.t} style={{ marginBottom: 12 }}>
          <div style={styles.avisoMes}>{g.t} ({g.l.length})</div>
          <div style={styles.avisoList}>
            {g.l.map((a, i) => (
              <div key={i} style={styles.avisoItem}>
                <span style={styles.avisoDia}>{a.d} {MESES[a.mes].slice(0, 3)}</span>
                <span style={styles.avisoTurno}>{a.turno}</span>
                <span style={{ ...styles.avisoRol, background: ROLES[a.rol].color + "22", color: ROLES[a.rol].color }}>sin {a.rol === "camarero" ? "camarero" : "cocinera"}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

// ============================================================================
//  COMPONENTE CONTENEDOR SEGURO DE PDF
// ============================================================================
function PdfCompileContainer({ plan, personas }) {
  const semanasPDF = useMemo(() => {
    const set = new Set();
    MESES_PLAN.forEach((mes) => {
      const nd = diasDeMes(mes);
      for (let d = 1; d <= nd; d++) { 
        const f = new Date(AÑO, mes, d); 
        const l = new Date(f); 
        l.setDate(f.getDate() - diaSemanaLun0(f)); 
        set.add(l.getTime()); 
      }
    });
    return [...set].sort((a, b) => a - b).map((t) => new Date(t));
  }, []);

  const enPlan = (f) => MESES_PLAN.includes(f.getMonth()) && f.getFullYear() === AÑO;

  return (
    <div id="pdf-compile-target" style={styles.pdfHiddenContainer}>
      <div style={styles.pdfHeaderBlock}>
        <h1 style={styles.pdfDocTitle}>PLANIFICACIÓN DE TURNOS — HOSTELERÍA</h1>
        <p style={styles.pdfDocSub}>Planificación Semanal Completa Verano {AÑO} (Julio + Agosto) · Convenio Hostelería de Málaga</p>
        <p style={styles.pdfDocMeta}>Filtros aplicados: Régimen de 1 Descanso Semanal Único (Máximo 45 horas semanales)</p>
      </div>

      {semanasPDF.map((lunes, idx) => {
        const dias = Array.from({ length: 7 }, (_, i) => { 
          const x = new Date(lunes); 
          x.setDate(lunes.getDate() + i); 
          return x; 
        });

        const fin = dias[6];
        const etiquetaSemana = `${lunes.getDate()} de ${MESES[lunes.getMonth()]} – ${fin.getDate()} de ${MESES[fin.getMonth()]} ${AÑO}`;

        return (
          <div 
            key={idx} 
            style={{
              ...styles.pdfPageBreak, 
              pageBreakAfter: idx === semanasPDF.length - 1 ? "avoid" : "always"
            }}
          >
            <div style={styles.pdfWeekHeader}>
              <h2 style={styles.pdfWeekTitle}>Semana {idx + 1}: {etiquetaSemana}</h2>
              <span style={styles.pdfWeekBadge}>Verano {AÑO}</span>
            </div>

            <table style={styles.pdfTable}>
              <colgroup>
                <col style={{ width: "16%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "7%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th style={styles.pdfTh}>Trabajador (Rol)</th>
                  {dias.map((f, i) => (
                    <th key={i} style={{ ...styles.pdfTh, ...(enPlan(f) ? {} : styles.pdfOutTh) }}>
                      {DIAS_LARGO[i]} <br />
                      <span style={{ fontSize: "10px", fontWeight: "normal" }}>
                        {f.getDate()} {MESES[f.getMonth()].slice(0, 3)}
                      </span>
                    </th>
                  ))}
                  <th style={styles.pdfTh}>Horas Sem.</th>
                </tr>
              </thead>
              <tbody>
                {personas.map((p) => {
                  const totalSem = dias.reduce((acc, f) => {
                    if (!enPlan(f)) return acc;
                    const v = plan[K(f.getMonth(), f.getDate())]?.[p.id];
                    return acc + (v && v !== "V" ? turnoMin(v) : 0);
                  }, 0);

                  return (
                    <tr key={p.id}>
                      <td style={styles.pdfTdName}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ ...styles.pdfColorIndicator, backgroundColor: p.color }}></span>
                          <strong>{p.nombre}</strong> <span style={{ fontSize: "10px", color: "#666" }}>({p.rol.slice(0, 3)}.)</span>
                        </div>
                      </td>
                      {dias.map((f, i) => {
                        if (!enPlan(f)) {
                          return <td key={i} style={{ ...styles.pdfTdVal, ...styles.pdfOutTd }}>—</td>;
                        }

                        const v = plan[K(f.getMonth(), f.getDate())]?.[p.id];
                        if (v === "V") {
                          return (
                            <td key={i} style={{ ...styles.pdfTdVal, ...styles.pdfTdVac }}>
                              <span style={{ fontSize: "9px", fontWeight: "bold" }}>VACACIONES</span>
                            </td>
                          );
                        } else if (!v) {
                          return (
                            <td key={i} style={{ ...styles.pdfTdVal, ...styles.pdfTdDesc }}>
                              <span style={{ color: "#777", fontSize: "10px" }}>Descanso</span>
                            </td>
                          );
                        } else {
                          const tr = TURNOS[v];
                          return (
                            <td key={i} style={{ ...styles.pdfTdVal, borderLeft: `3px solid ${p.color}` }}>
                              <div style={{ fontWeight: "bold", color: "#222", fontSize: "10px" }}>{tr.label}</div>
                              <div style={{ fontSize: "9px", color: "#555" }}>{fmtHora(tr.inicio)} - {fmtHora(tr.fin)}</div>
                            </td>
                          );
                        }
                      })}
                      <td style={styles.pdfTdTotal}>{fmtDur(totalSem)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div style={styles.pdfFooter}>
              <div>Leyenda de Turnos: Mañana (08:30 a 16:00, 7.5h) · Tarde-Noche (16:30 a 00:00, 7.5h)</div>
              <div>Página {idx + 1} de {semanasPDF.length}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}