
"use client";
import {Desk,studyDue,gradeDue} from "./StudyDesk";
import {callesDistritos} from "./callesDistritos";
import {Camino,useDoubts} from "./Camino";
import {obtenerSupabase} from "./AccesoPrivado";

import { useEffect, useState, useRef } from "react";
import {
  MapContainer,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { cargarCalles, type Calle } from "./calles";
import MapaBase from "./MapaBase";
import {
  useSincronizacionMelilla,
} from "./SincronizacionMelilla";

import {
  MotivacionResultado,
} from "./MotivacionLucia";

type Fase = "configuracion" | "examen" | "resultado";

type EstadoGuardado =
  | "pendiente"
  | "guardando"
  | "guardado"
  | "error";

type Resultado = {
  id: string;
  fecha: string;
  total: number;
  aciertos: number;
  fallos: number;
  blancas: number;
  nota: number;
  tiempoEmpleado: number;
  preguntas: {
    calle: string;
    respuesta: string;
    correcta: boolean;
  }[];
};

const azul = "#142b40";
const dorado = "#b4955d";
const verde = "#26945b";
const rojo = "#d65353";

const boton = {
  padding: "12px 18px",
  borderRadius: 10,
  border: "1px solid " + dorado,
  background: dorado,
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
} as const;

const panel = {
  padding: 22,
  borderRadius: 14,
  border: "1px solid " + dorado,
} as const;

function AjustarMapa({ calle }: { calle: Calle }) {
  const mapa = useMap();

  useEffect(() => {
    mapa.invalidateSize();

    mapa.fitBounds(
      L.latLngBounds(calle.trazados.flat()),
      {
        padding: [85, 85],
        maxZoom: 17,
      }
    );
  }, [calle, mapa]);

  return null;
}

function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

function esCorrecta(respuesta: string, nombre: string) {
  return (
    respuesta.trim().normalize("NFC") ===
    nombre.trim().normalize("NFC")
  );
}

function formatoTiempo(segundos: number) {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;

  return (
    String(minutos).padStart(2, "0") +
    ":" +
    String(resto).padStart(2, "0")
  );
}

function MapaPregunta({
  calle,
  correccion = false,
}: {
  calle: Calle;
  correccion?: boolean;
}) {
  return (
    <MapContainer
      center={[35.2923, -2.9381]}
      zoom={15}
      maxZoom={21}
      preferCanvas={true}
      style={{
        height: correccion ? 400 : 550,
        width: "100%",
        borderRadius: 14,
        background: "#eee9df",
        border: "2px solid " + dorado,
        boxSizing: "border-box",
        zIndex: 1,
      }}
    >
      <MapaBase />

      <AjustarMapa calle={calle} />

      <Polyline
        positions={calle.trazados}
        pathOptions={{
          color: azul,
          weight: 12,
          opacity: 1,
          interactive: false,
        }}
      />

      <Polyline
        positions={calle.trazados}
        pathOptions={{
          color: correccion ? verde : dorado,
          weight: correccion ? 8 : 7,
          opacity: 1,
          interactive: false,
        }}
      />
    </MapContainer>
  );
}

export default function SimulacroMelilla({planMinutes=0}:{planMinutes?:number}) {
  const {
    datos,
    guardar,
    estado: estadoNube,
    mensaje: mensajeNube,
  } = useSincronizacionMelilla();

  const [studyId,setStudyId]=useState("");
 useEffect(()=>{let active=true;obtenerSupabase().auth.getUser().then(({data})=>{if(active)setStudyId(data.user?.id||"")}).catch(()=>{});return ()=>{active=false}},[]);
 const doubts=useDoubts<string>(studyId,n=>n);
 const [calles, setCalles] = useState<Calle[]>([]);

  const [fase, setFase] =
    useState<Fase>("configuracion");

  const [cantidad, setCantidad] = useState(planMinutes>0?Math.round(planMinutes*2/3):20);
  const autoStart=useRef(planMinutes>0);
  const [duracion, setDuracion] = useState(planMinutes?0:30);

  const [preguntas, setPreguntas] =
    useState<Calle[]>([]);

  const [respuestas, setRespuestas] =
    useState<Record<number, string>>({});

  const [indice, setIndice] = useState(0);
  const [tiempo, setTiempo] = useState(0);
  const [inicio, setInicio] = useState(0);
  const [limite, setLimite] = useState(0);

  const [tiempoEmpleado, setTiempoEmpleado] =
    useState(0);

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  const [revision, setRevision] =
    useState<number | null>(null);

  const [estadoGuardado, setEstadoGuardado] =
    useState<EstadoGuardado>("pendiente");

  const resultadoRef = useRef<Resultado | null>(null);
  const guardandoRef = useRef(false);
  const intentoAutomaticoRef = useRef(false);

  useEffect(() => {
    let activo = true;

    cargarCalles()
      .then((datos) => {
        if (!activo) return;

        const nombres = new Set<string>();

        const validas = datos.filter((calle) => {
          if (
            !calle.nombre.trim() ||
            nombres.has(calle.nombre) ||
            !calle.trazados.some((t) => t.length >= 2)
          ) {
            return false;
          }

          nombres.add(calle.nombre);

          return true;
        });

        setCalles(validas);
        setCargando(false);
      })
      .catch(() => {
        if (!activo) return;

        setError("No se pudo cargar el callejero.");
        setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (fase !== "examen") return;

    function actualizarTiempo() {
      const ahora = Date.now();

      if (duracion === 0) {
        setTiempo(
          Math.floor((ahora - inicio) / 1000)
        );

        return;
      }

      const restante = Math.max(
        0,
        Math.ceil((limite - ahora) / 1000)
      );

      setTiempo(restante);

      if (restante === 0) {
        setTiempoEmpleado(duracion * 60);
        setFase("resultado");
      }
    }

    actualizarTiempo();

    const intervalo = window.setInterval(
      actualizarTiempo,
      1000
    );

    return () => window.clearInterval(intervalo);
  }, [fase, duracion, inicio, limite]);

  const aciertos = preguntas.filter(
    (calle, i) =>
      esCorrecta(respuestas[i] || "", calle.nombre)
  ).length;

  const blancas = preguntas.filter(
    (_, i) => !(respuestas[i] || "").trim()
  ).length;

  const fallos =
    preguntas.length - aciertos - blancas;

  const contestadas =
    preguntas.length - blancas;

  const nota = preguntas.length
    ? (aciertos / preguntas.length) * 10
    : 0;

  async function guardarResultado() {
    if (
      guardandoRef.current ||
      !preguntas.length ||
      fase !== "resultado"
    ) {
      return;
    }

    if (!resultadoRef.current) {
      gradeDue<string>(studyId,preguntas.map(c=>c.nombre),n=>n,(n,i)=>esCorrecta(respuestas[i]||"",n));
      resultadoRef.current = {
        id: String(inicio),
        fecha: new Date().toISOString(),
        total: preguntas.length,
        aciertos,
        fallos,
        blancas,
        nota,
        tiempoEmpleado,
        preguntas: preguntas.map((calle, i) => ({
          calle: calle.nombre,
          respuesta: respuestas[i] || "",
          correcta: esCorrecta(
            respuestas[i] || "",
            calle.nombre
          ),
        })),
      };
    }

    const resultado = resultadoRef.current;

    if (
      datos.simulacros.some(
        (item: { id: string }) =>
          item.id === resultado.id
      )
    ) {
      setEstadoGuardado("guardado");
      return;
    }

    guardandoRef.current = true;

    setEstadoGuardado("guardando");

    try {
      const correcto = await guardar({
        ...datos,
        simulacros: [
          ...datos.simulacros,
          resultado,
        ],
      });

      setEstadoGuardado(
        correcto ? "guardado" : "error"
      );
    } catch {
      setEstadoGuardado("error");
    } finally {
      guardandoRef.current = false;
    }
  }

  useEffect(() => {
    if (
      fase !== "resultado" ||
      !preguntas.length ||
      intentoAutomaticoRef.current
    ) {
      return;
    }

    if (estadoNube === "guardando") return;

    intentoAutomaticoRef.current = true;

    void guardarResultado();
  }, [fase, preguntas.length, estadoNube]);

  useEffect(() => {
    function advertirSalida(e: BeforeUnloadEvent) {
      if (
        fase === "examen" ||
        (
          fase === "resultado" &&
          estadoGuardado !== "guardado"
        )
      ) {
        e.preventDefault();
        e.returnValue = "";
      }
    }

    window.addEventListener(
      "beforeunload",
      advertirSalida
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        advertirSalida
      );
    };
  }, [fase, estadoGuardado]);

  useEffect(()=>{
    if(!autoStart.current||cargando||estadoNube!=="sincronizado"||!calles.length)return;
    autoStart.current=false;
    const scores=new Map<string,number>();
    const recent=[...datos.simulacros].sort((a,b)=>Date.parse(b.fecha)-Date.parse(a.fecha)).slice(0,12);
    for(const result of recent.reverse()){
      for(const q of result.preguntas||[]){
        const previous=scores.get(q.calle)||0;
        scores.set(q.calle,q.correcta?Math.max(0,previous-1):previous+2);
      }
    }
    const available=mezclar(calles.filter(c=>!Object.prototype.hasOwnProperty.call(datos.excluidas||{},c.nombre)));
    const n=Math.min(available.length,planMinutes>0?Math.round(planMinutes*2/3):20);
    if(!n){setError("No hay calles disponibles para la sesión.");return}
    const weak=available.filter(c=>scores.get(c.nombre)).sort((a,b)=>(scores.get(b.nombre)||0)-(scores.get(a.nombre)||0));
    const variety=available.filter(c=>!scores.get(c.nombre));
    const slots=Math.ceil(n/2);
    const list=mezclar([...weak.slice(0,slots),...variety,...weak.slice(slots)].slice(0,n));
    setCantidad(n);
    setPreguntas(list);
    setInicio(Date.now());
    setDuracion(0);
    setTiempo(0);
    setFase("examen");
  },[cargando,estadoNube,calles,datos.simulacros,datos.excluidas,planMinutes]);

  function comenzar(elegidas?:Calle[],minutes=duracion) {
    autoStart.current=false;
    if (!elegidas && calles.length < cantidad) {
      setError(
        "No hay suficientes calles disponibles."
      );

      return;
    }

    if (estadoNube !== "sincronizado") {
      setError(
        "Comprueba la conexión con tu cuenta antes de comenzar."
      );

      return;
    }

    const ahora = Date.now();

    resultadoRef.current = null;
    intentoAutomaticoRef.current = false;
    guardandoRef.current = false;

    setPreguntas(
      elegidas||mezclar(calles).slice(0, cantidad)
    );

    setRespuestas({});
    setIndice(0);
    setRevision(null);
    setInicio(ahora);
    setDuracion(minutes);setLimite(ahora + minutes * 60000);
    setTiempo(minutes * 60);
    setTiempoEmpleado(0);
    setError("");
    setEstadoGuardado("pendiente");
    setFase("examen");
  }

  function finalizar() {
    const confirmar = window.confirm(
      "¿Quieres finalizar el examen? " +
      "Tienes " +
      blancas +
      " preguntas sin contestar."
    );

    if (!confirmar) return;

    const segundos = Math.floor(
      (Date.now() - inicio) / 1000
    );

    setTiempoEmpleado(
      duracion > 0
        ? Math.min(segundos, duracion * 60)
        : segundos
    );

    setFase("resultado");
  }

  function abandonar() {
    if (
      window.confirm(
        "¿Seguro que quieres abandonar el examen? " +
        "No se guardarán los resultados."
      )
    ) {
      setFase("configuracion");
    }
  }

  if (cargando) {
    return (
      <p>Preparando el callejero de Melilla...</p>
    );
  }

  if (fase === "configuracion") {
    const stats=new Map<string,{miss:number,run:number}>();
    const rows:{topic:string,date:string,total:number,correct:number,passed?:boolean}[]=[];
    for(const r of [...datos.simulacros].sort((a,b)=>Date.parse(a.fecha)-Date.parse(b.fecha))){
     for(const [i,q] of (r.preguntas||[]).entries()){
      const x=stats.get(q.calle)||{miss:0,run:0};
      x.run=q.correcta?x.run+1:0;if(!q.correcta)x.miss++;stats.set(q.calle,x);
      rows.push({topic:q.calle,date:r.fecha,total:1,correct:Number(q.correcta),passed:i===0?r.aciertos*2>=r.total:undefined});
     }
    }
    const available=calles.filter(c=>!Object.prototype.hasOwnProperty.call(datos.excluidas||{},c.nombre));
    const selected=available.filter(c=>doubts.list.includes(c.nombre));
    const hard=available.filter(c=>{const x=stats.get(c.nombre);return x&&x.miss&&x.run<2}).sort((a,b)=>stats.get(b.nombre)!.miss-stats.get(a.nombre)!.miss);
    const dueNames=new Set(studyDue<string>(studyId)),due=available.filter(c=>dueNames.has(c.nombre));
 const lookup=new Map(available.map(c=>[c.nombre,c] as const));
 const zones=Object.entries(callesDistritos).map(([name,list])=>{
 const names=list.map(x=>[x.nombre,...x.nombresMapa].find(n=>lookup.has(n))).filter((n):n is string=>!!n);
 const group=Array.from(new Set(names)).map(n=>lookup.get(n)!);
 const mastered=group.filter(c=>(stats.get(c.nombre)?.run||0)>=2).length;
 return {name,group,mastered,total:list.length}
 }).sort((a,b)=>a.name.localeCompare(b.name,"es",{numeric:true}));
 const paths=available.flatMap(c=>c.trazados);
    const lat=paths.flat().map(p=>p[0]),lng=paths.flat().map(p=>p[1]);
    const left=Math.min(...lng),top=Math.max(...lat);
    const scale=Math.min(300/Math.max(.001,Math.max(...lng)-left),220/Math.max(.001,top-Math.min(...lat)));
    
    return (
      <div className="streetSetup"><style>{`.streetSetup{max-width:850px;margin:auto;display:grid;gap:8px;font-size:14px}.streetSetup h2{font-size:19px;margin:0 0 7px}.streetSetup p{margin:5px 0}.streetSetup details{padding:8px 11px!important;border-radius:10px!important;margin:5px 0!important}.streetSetup summary{cursor:pointer;font-size:14px;font-weight:650}.streetSetup button{padding:8px 12px!important;font-size:13px!important;min-height:38px;border-radius:9px!important}.streetSetup .pair{display:grid;grid-template-columns:1fr 1fr;gap:9px}.streetSetup .pair>div{padding:11px!important;border-radius:11px!important;min-width:0}.streetSetup h3{margin:0 0 6px;font-size:14px}.streetSetup .pair>div>div{gap:5px!important}.streetSetup .pair button{flex:1 1 60px;padding:7px 5px!important;width:auto!important}.streetSetup .pair button[aria-pressed=true]{outline:2px solid #166863;outline-offset:1px}@media(max-width:720px){.streetSetup .pair{grid-template-columns:1fr}}@media(pointer:coarse){.streetSetup button{min-height:44px}}`}</style>
        <div>
          <h2>Simulacros de examen</h2>
 <button className="btn" disabled={available.length<30||estadoNube!=="sincronizado"} onClick={()=>comenzar(mezclar(available).slice(0,30),30)}>Practicar 30 calles · 30 min</button>
 <p>Objetivo de la prueba de Policía Local · 25 aciertos de 30. Aquí se muestran los viales uno a uno.</p>
 {!!due.length&&<button className="btn" onClick={()=>comenzar(due,0)}>Repaso programado · {due.length}</button>}
 <details style={{padding:12,borderRadius:12,background:"#eff5fa"}}><summary>Dominio por barrio · {zones.length} zonas</summary>
 <p>Dos aciertos consecutivos para dominar una calle. El porcentaje usa los viales disponibles en el mapa. Pulsa una zona para practicar los que faltan.</p>
 {zones.map(z=>{const left=z.group.filter(c=>(stats.get(c.nombre)?.run||0)<2);return <div key={z.name} style={{display:"flex",alignItems:"center",gap:9,flexWrap:"wrap",padding:6}}>
 <b>Barrio {z.name}</b><progress value={z.mastered} max={z.group.length||1}/><span>{z.group.length?Math.round(100*z.mastered/z.group.length)+"%":"—"} · {z.mastered}/{z.group.length} dominadas · {z.total} en lista</span>
 <button disabled={!left.length||estadoNube!=="sincronizado"} onClick={()=>comenzar(mezclar(left).slice(0,30),0)}>Reforzar</button></div>})}</details>
          <Camino rows={rows} count={selected.length} streets={[...stats.values()].filter(x=>x.run>=2).length} review={()=>comenzar(selected)} disabled={estadoNube!=="sincronizado"}/>
          <details style={{background:"#f2f7fc",color:"#19394c",padding:15,borderRadius:14}}>
          <summary>🗺️ Mapa de calor · {hard.length} calles difíciles</summary>
          {available.length?<><p>Gris sin practicar · verde dominada · ámbar un fallo · rojo dos o más fallos pendientes.</p><svg viewBox="0 0 320 240" width="100%" aria-label="Calles con errores en rojo" style={{background:"white",marginTop:12}}>
          {[available,hard].map((group,i)=><g key={i} stroke={i?"#b23127":"#c6d6db"} strokeWidth={i?3:1} fill="none">
          {group.map(c=><g key={c.nombre} stroke={i?((stats.get(c.nombre)?.miss||0)>1?"#b23127":"#d78712"):(stats.get(c.nombre)?.run||0)>=2?"#078660":stats.has(c.nombre)?"#669ec5":"#c6d6db"}><title>{c.nombre}</title>{c.trazados.map((t,j)=><polyline key={j} points={t.map(p=>[10+(p[1]-left)*scale,10+(top-p[0])*scale].join(",")).join(" ")}/>)}</g>)}</g>)}</svg>
          <button type="button" onClick={()=>comenzar(hard)} disabled={!hard.length||estadoNube!=="sincronizado"} style={{background:"#166863",color:"white",padding:12,borderRadius:10}}>Practicar todos los fallos</button>
          {hard.map(c=><div key={c.nombre}>{c.nombre} · {stats.get(c.nombre)?.miss} fallos</div>)}</>:" Aquí aparecerán las calles falladas hasta que las aciertes dos veces seguidas."}
          </details>

          </div><div
          style={{
            background: "#f5eddc",
            color: azul,
            borderRadius: 12,
            padding: 15,
            fontSize: 13,
          }}
        >
          <strong>{datos.simulacros.length?"✓ Simulacros realizados · "+datos.simulacros.length:"Sin simulacros realizados"}</strong>
 {!!datos.simulacros.length&&<details><summary style={{cursor:"pointer"}}>Mis intentos</summary>{[...datos.simulacros].reverse().map(r=><p key={r.id}>{new Date(r.fecha).toLocaleString("es-ES")} · {r.aciertos}/{r.total} <button type="button" disabled={estadoNube!=="sincronizado"||!r.id} onClick={async()=>{
 if(!confirm("¿Borrar este intento de tu cuenta? Se conservarán tus demás simulacros y repasos."))return;
 try{if(!await guardar({...datos,simulacros:datos.simulacros.filter(x=>x.id!==r.id)}))throw Error()}catch{alert("No se pudo confirmar el borrado. Vuelve a sincronizar.")}
 }}>Borrar intento</button></p>)}</details>}
        </div>

        <div className="pair"><div style={panel}>
          <h3>Número de preguntas</h3>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {[10, 20, 30, 50].map((n) => (
              <button
                key={n}
                aria-pressed={cantidad===n} onClick={() => setCantidad(n)}
                style={{
                  ...boton,
                  background:
                    cantidad === n ? azul : dorado,
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div style={panel}>
          <h3>Tiempo del examen</h3>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {[0, 15, 30, 45, 60].map((n) => (
              <button
                key={n}
                aria-pressed={duracion===n} onClick={() => setDuracion(n)}
                style={{
                  ...boton,
                  background:
                    duracion === n ? azul : dorado,
                }}
              >
                {n === 0
                  ? "Sin límite"
                  : n + " min"}
              </button>
            ))}
          </div>
        </div>

        </div><details style={{background:"#f5eddc",color:"#684e26"}}><summary>Normas del examen · tildes y nombre exacto</summary>

          <ul style={{ lineHeight: 1.9 }}>
            <li>Mapa real de Melilla sin nombres.</li>
            <li>Calles seleccionadas aleatoriamente.</li>
            <li>Escribe el nombre completo y exacto.</li>
            <li>Las tildes son obligatorias.</li>
            <li>Respeta las mayúsculas y minúsculas.</li>
            <li>No se admiten errores ortográficos.</li>
            <li>No hay pistas ni ayudas.</li>
            <li>Corrección al finalizar el examen.</li>
            <li>Los errores no restan puntos.</li>
          </ul>
        </details>

        {error && (
          <p style={{ color: rojo }}>{error}</p>
        )}

        {estadoNube !== "sincronizado" && (
          <p style={{ color: rojo }}>
            {mensajeNube}
          </p>
        )}

        <button
          style={{
            ...boton,
            background: azul,
            padding: 18,
            fontSize: 17,
            opacity:
              !calles.length ||
              estadoNube !== "sincronizado"
                ? 0.5
                : 1,
          }}
          disabled={
            !calles.length ||
            estadoNube !== "sincronizado"
          }
          onClick={()=>comenzar()}
        >
          Comenzar simulacro
        </button>

        <small style={{ textAlign: "center" }}>
          Cada esfuerzo cuenta. Confía en ti.
        </small>
      </div>
    );
  }

  if (fase === "examen") {
    const actual = preguntas[indice];

    return (<div style={{ display: "grid", gap: 18 }}><Desk id={studyId} active={true} show={false} rows={[]}/>
        <h2>Simulacro de examen</h2>{doubts.mark(actual.nombre)}

        <div
          style={{
            ...panel,
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 15,
          }}
        >
          <strong>
            Pregunta {indice + 1} de {preguntas.length}
          </strong>

          <strong>
            Contestadas: {contestadas}/{preguntas.length}
          </strong>

          <strong
            style={{
              color:
                duracion > 0 && tiempo <= 60
                  ? rojo
                  : dorado,
              fontSize: 20,
            }}
          >
            {duracion === 0
              ? "Tiempo: "
              : "Restante: "}

            {formatoTiempo(tiempo)}
          </strong>
        </div>

        <div
          style={{
            background: "#e5e7eb",
            height: 8,
            borderRadius: 10,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: dorado,
              height: "100%",
              width:
                (contestadas / preguntas.length) *
                100 +
                "%",
              transition: "width 0.3s",
            }}
          />
        </div>

        <div
          style={{
            background: azul,
            color: "#ffffff",
            padding: 22,
            borderRadius: 14,
            textAlign: "center",
          }}
        >
          <h2 style={{ color: "#ffffff" }}>
            ¿Cómo se llama la calle señalada?
          </h2>

          <p style={{ color: "#e5c997" }}>
            Escribe su nombre exacto.
          </p>
        </div>

        <MapaPregunta calle={actual} />

        <small>
          Datos cartográficos ©{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            OpenStreetMap contributors
          </a>
          {" "}· Geofabrik · ODbL
        </small>

        <div style={panel}>
          <label
            htmlFor="respuesta-examen"
            style={{
              display: "block",
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            Tu respuesta
          </label>

          <input
            id="respuesta-examen"
            type="text"
            value={respuestas[indice] || ""}
            placeholder="Escribe el nombre de la calle..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => {
              const valor = e.target.value;

              setRespuestas((anteriores) => ({
                ...anteriores,
                [indice]: valor,
              }));
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                indice < preguntas.length - 1
              ) {
                setIndice((n) => n + 1);
              }
            }}
            style={{
              width: "100%",
              padding: 15,
              fontSize: 18,
              border: "2px solid " + dorado,
              borderRadius: 10,
              boxSizing: "border-box",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <button
            disabled={indice === 0}
            onClick={() => setIndice((n) => n - 1)}
            style={{
              ...boton,
              opacity: indice === 0 ? 0.4 : 1,
            }}
          >
            ← Anterior
          </button>

          {indice < preguntas.length - 1 ? (
            <button
              onClick={() => setIndice((n) => n + 1)}
              style={{
                ...boton,
                background: azul,
              }}
            >
              Siguiente →
            </button>
          ) : (
            <button
              onClick={finalizar}
              style={{
                ...boton,
                background: verde,
              }}
            >
              Finalizar examen
            </button>
          )}
        </div>

        <div style={panel}>
          <h3>Preguntas del examen</h3>

          <p style={{ color: "#718096" }}>
            Puedes volver a cualquier pregunta
            antes de finalizar.
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            {preguntas.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndice(i)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 8,
                  border:
                    i === indice
                      ? "3px solid " + dorado
                      : "1px solid #cccccc",
                  background:
                    i === indice
                      ? azul
                      : (respuestas[i] || "").trim()
                      ? dorado
                      : "#ffffff",
                  color:
                    i === indice ||
                    (respuestas[i] || "").trim()
                      ? "#ffffff"
                      : azul,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>

          <p style={{ fontSize: 13 }}>
            Dorado: contestada · Blanco: pendiente
            · Azul: pregunta actual
          </p>
        </div>

        <button
          onClick={finalizar}
          style={{
            ...boton,
            background: verde,
          }}
        >
          Entregar examen
        </button>

        <button
          onClick={abandonar}
          style={{
            ...boton,
            background: "#ffffff",
            color: rojo,
            border: "1px solid " + rojo,
          }}
        >
          Abandonar examen
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <h2>Resultado del simulacro</h2>

      <div
        style={{
          padding: 18,
          borderRadius: 12,
          border:
            "1px solid " +
            (
              estadoGuardado === "error"
                ? rojo
                : estadoGuardado === "guardado"
                ? verde
                : dorado
            ),
          background:
            estadoGuardado === "error"
              ? "#fceaea"
              : estadoGuardado === "guardado"
              ? "#e5f5eb"
              : "#f5eddc",
          color:
            estadoGuardado === "error"
              ? rojo
              : estadoGuardado === "guardado"
              ? "#166534"
              : azul,
        }}
      >
        {estadoGuardado === "guardado" ? (
          <>
            <strong>
              ☁️ Resultado guardado en la nube
            </strong>

            <p>
              Tu simulacro está asociado a tu
              cuenta personal.
            </p>
          </>
        ) : estadoGuardado === "error" ? (
          <>
            <strong>
              ⚠️ No se ha podido guardar el resultado
            </strong>

            <p>{mensajeNube}</p>

            <p>
              No cierres esta página. Tu resultado
              sigue disponible para reintentar
              el guardado.
            </p>

            <button
              onClick={() => void guardarResultado()}
              disabled={estadoNube === "guardando"}
              style={{
                ...boton,
                background: azul,
              }}
            >
              Reintentar guardado
            </button>
          </>
        ) : (
          <strong>
            ⏳ Guardando tu resultado en la nube...
          </strong>
        )}
      </div>

      <div
        style={{
          background: azul,
          color: "#ffffff",
          borderRadius: 18,
          padding: 30,
          textAlign: "center",
        }}
      >
        <p style={{ color: "#e5c997" }}>
          TU NOTA FINAL
        </p>

        <div
          style={{
            fontSize: 65,
            fontWeight: 800,
            color: "#e5c997",
          }}
        >
          {nota.toFixed(2)}
        </div>

        <p>Sobre 10 puntos</p>{preguntas.length===30&&<strong>{aciertos>=25?"Objetivo alcanzado":"Objetivo pendiente"} · {aciertos}/30</strong>}

        <h3 style={{ color: "#ffffff" }}>
          {nota >= 9
            ? "¡Excelente trabajo!"
            : nota >= 7
            ? "¡Vas por muy buen camino!"
            : nota >= 5
            ? "¡Sigue trabajando así!"
            : "Cada error es una oportunidad para aprender."}
        </h3>
      </div>

      {/* MENSAJE PERSONAL PARA LUCIA */}

      <MotivacionResultado
        key={inicio}
        nota={nota}
      />

      {/* ESTADISTICAS DEL SIMULACRO */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(110px, 1fr))",
          gap: 12,
          textAlign: "center",
        }}
      >
        {[
          {
            titulo: "Preguntas",
            valor: preguntas.length,
            color: azul,
          },
          {
            titulo: "Aciertos",
            valor: aciertos,
            color: verde,
          },
          {
            titulo: "Errores",
            valor: fallos,
            color: rojo,
          },
          {
            titulo: "En blanco",
            valor: blancas,
            color: dorado,
          },
          {
            titulo: "Tiempo",
            valor: formatoTiempo(tiempoEmpleado),
            color: azul,
          },
        ].map((dato) => (
          <div key={dato.titulo} style={panel}>
            <small>{dato.titulo}</small>

            <h2 style={{ color: dato.color }}>
              {dato.valor}
            </h2>
          </div>
        ))}
      </div>

      <h3>Corrección del examen</h3>

      <p>
        Pulsa sobre Ver en el mapa para repasar
        la ubicación de cada calle.
      </p>

      {preguntas.map((calle, i) => {
        const respuesta = respuestas[i] || "";

        const correcta = esCorrecta(
          respuesta,
          calle.nombre
        );

        const vacia = !respuesta.trim();

        return (
          <div
            key={i}
            style={{
              padding: 18,
              borderRadius: 12,
              border:
                "1px solid " +
                (
                  correcta
                    ? verde
                    : vacia
                    ? dorado
                    : rojo
                ),
              background:
                correcta
                  ? "#e5f5eb"
                  : vacia
                  ? "#f5eddc"
                  : "#fceaea",
            }}
          >
            <strong
              style={{
                color:
                  correcta
                    ? verde
                    : vacia
                    ? "#806433"
                    : rojo,
              }}
            >
              Pregunta {i + 1} —{" "}

              {correcta
                ? "Correcta"
                : vacia
                ? "Sin contestar"
                : "Incorrecta"}
            </strong>

            <p>
              Tu respuesta:{" "}
              <strong>
                {respuesta || "Sin respuesta"}
              </strong>
            </p>

            <p>
              Nombre correcto:{" "}
              <strong style={{ color: verde }}>
                {calle.nombre}
              </strong>
            </p>

            <button
              style={{
                ...boton,
                background: azul,
              }}
              onClick={() =>
                setRevision(
                  revision === i ? null : i
                )
              }
            >
              {revision === i
                ? "Ocultar mapa"
                : "Ver en el mapa"}
            </button>

            {revision === i && (
              <div style={{ marginTop: 15 }}>
                <MapaPregunta
                  key={"revision-" + i}
                  calle={calle}
                  correccion={true}
                />
              </div>
            )}
          </div>
        );
      })}

      <small>
        Datos cartográficos ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          OpenStreetMap contributors
        </a>
        {" "}· Geofabrik · ODbL
      </small>

      <div
        style={{
          background: azul,
          color: "#e5c997",
          padding: 25,
          borderRadius: 14,
          textAlign: "center",
        }}
      >
        <h3>Un sueño, una meta, una plaza.</h3>

        <p>
          Nunca olvides por qué empezaste.
          Cada pequeño esfuerzo te acerca a tu sueño.
        </p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 22,
          }}
        >
          Carol Glez.
        </p>
      </div>

      <button
        style={{
          ...boton,
          background: azul,
          padding: 16,
          opacity:
            estadoGuardado === "guardado"
              ? 1
              : 0.5,
        }}
        disabled={estadoGuardado !== "guardado"}
        onClick={() => {
          setRevision(null);
          setFase("configuracion");
        }}
      >
        Realizar otro simulacro
      </button>

      <small style={{ textAlign: "center" }}>
        {estadoGuardado === "guardado"
          ? "Resultado guardado en tu cuenta personal."
          : "Resultado pendiente de guardar."}
      </small>
    </div>
  );
}
