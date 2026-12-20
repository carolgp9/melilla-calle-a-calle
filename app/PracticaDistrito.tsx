
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import L from "leaflet";

import {
  MapContainer,
  CircleMarker,
  Polyline,
  Tooltip,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import MapaBase from "./MapaBase";
import { useSincronizacionMelilla } from "./SincronizacionMelilla";

import { fueraDeExamen, cargarCallesZona, referenciasZona, puntosZona } from "./calles";

import {
  obtenerCallesDistrito,
  respuestaExacta,
} from "./callesDistritos";

import {
  MotivacionResultado,
} from "./MotivacionLucia";

import {
  GraduationCap,
  ClipboardCheck,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  XCircle,
  Clock,
  Lightbulb,
  RefreshCw,
  MapPin,
  Trophy,
  Heart,
  AlertCircle,
} from "lucide-react";

const azul = "#142b40";
const dorado = "#b4955d";
const doradoClaro = "#e5c997";
const verde = "#26834a";
const rojo = "#b83b3b";

type Coordenada = [number, number];

type Calle = {
  nombre: string;
  trazados: Coordenada[][];
  zona?: string;
  nombreMapa?: string;
};

type Props = {
  seleccionGlobal?: { zona: string; nombre: string; nombresMapa: string[] }[];
  claveLocal?: string;
  estrategia?: "cero" | "mixto" | "entrenador" | "favoritas";
  prioridad?: (nombre: string) => number;
  registrar?: (id: string, resultados: Resultado[], examen: boolean) => void;
  favoritas?: string[];
  alternar?: (nombre: string) => void;
  barrioId: string;
  nombreBarrio: string;
  modo?: "practicar" | "simulacro";
  cerrar?: () => void;
};

type Resultado = {
  calle: Calle;
  respuesta: string;
  correcta: boolean;
};

const boton = {
  background: azul,
  color: "#ffffff",
  border: "1px solid " + dorado,
  borderRadius: 10,
  padding: "12px 16px",
  fontWeight: 700,
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
} as const;

const tarjeta = {
  background: "#ffffff",
  color: azul,
  border: "1px solid #e3d8c4",
  borderRadius: 16,
  padding: 22,
  boxShadow:
    "0 5px 18px rgba(20,43,64,0.06)",
} as const;

function normalizar(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,;:]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];

  for (
    let i = copia.length - 1;
    i > 0;
    i--
  ) {
    const j = Math.floor(
      Math.random() * (i + 1)
    );

    [copia[i], copia[j]] = [
      copia[j],
      copia[i],
    ];
  }

  return copia;
}

function formatearTiempo(
  segundos: number
) {
  const minutos = Math.floor(
    segundos / 60
  );

  const resto = segundos % 60;

  return (
    String(minutos).padStart(2, "0") +
    ":" +
    String(resto).padStart(2, "0")
  );
}

function AjustarMapa({
  calle,
}: {
  calle: Calle;
}) {
  const mapa = useMap();

  useEffect(() => {
    const puntos = calle.trazados.flat();

    if (!puntos.length) return;

    const limites =
      L.latLngBounds(puntos);

    if (!limites.isValid()) return;

    const frame =
      window.requestAnimationFrame(() => {
        mapa.invalidateSize();

        mapa.fitBounds(limites, {
          padding: [65, 65],
          maxZoom: 18,
          animate: false,
        });
      });

    return () =>
      window.cancelAnimationFrame(frame);
  }, [calle, mapa]);

  return null;
}

function MapaPregunta({
  calle,
  color = dorado,
}: {
  calle: Calle;
  color?: string;
}) {
  return (
    <MapContainer
      center={[35.2905, -2.9381]}
      zoom={16}
      minZoom={12}
      maxZoom={19}
      preferCanvas={true}
      style={{
        width: "100%",
        height: 520,
        borderRadius: 13,
        background: "#eee9df",
        border: "1px solid " + dorado,
      }}
    >
      <MapaBase />

      <AjustarMapa calle={calle} />

      {puntosZona[calle.nombre] ? <CircleMarker center={puntosZona[calle.nombre]} radius={11}
        pathOptions={{color:azul,fillColor:color,fillOpacity:1,weight:3}}/> : <>
      <Polyline
        positions={calle.trazados}
        pathOptions={{
          color: azul,
          weight: 12,
          opacity: 0.9,
          interactive: false,
        }}
      />

      <Polyline
        positions={calle.trazados}
        pathOptions={{
          color,
          weight: 8,
          opacity: 1,
          interactive: false,
        }}
      />
      </>}
    </MapContainer>
  );
}

function repartir(bolsa: Calle[], cantidad: number) {
  const grupos = new Map<string, Calle[]>();
  for (const via of bolsa) {
    const distrito = via.zona?.split(".")[0] ?? "";
    if (!grupos.has(distrito)) grupos.set(distrito, []);
    grupos.get(distrito)!.push(via);
  }
  const ronda: Calle[] = [];
  while (ronda.length < Math.min(cantidad, bolsa.length)) {
    for (const grupo of mezclar([...grupos.values()])) {
      const via = grupo.pop();
      if (via) ronda.push(via);
      if (ronda.length === cantidad) break;
    }
  }
  return mezclar(ronda);
}

export default function PracticaDistrito({
  barrioId,
  nombreBarrio,
  claveLocal, seleccionGlobal, estrategia, prioridad, registrar, favoritas, alternar,
  modo = "practicar",
  cerrar,
}: Props) {
  const esSimulacro =
    modo === "simulacro";

  const { datos, estado, guardar } = useSincronizacionMelilla();
  const [guardado, setGuardado] = useState<"pendiente" | "guardando" | "guardado" | "error">("pendiente");
  const bloqueo = useRef(false);
  const registro = useRef<any>(null);

  const [calles, setCalles] =
    useState<Calle[]>([]);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  const [intento, setIntento] =
    useState(0);

  const [fase, setFase] = useState<
    "configuracion" |
    "jugando" |
    "resultado"
  >("configuracion");

  const [cantidad, setCantidad] =
    useState(10);

  const [minutos, setMinutos] =
    useState(15);

  const [preguntas, setPreguntas] =
    useState<Calle[]>([]);

  const [indice, setIndice] =
    useState(0);

  const [respuestas, setRespuestas] =
    useState<Record<number, string>>({});

  const [corregidas, setCorregidas] =
    useState<Record<number, boolean>>({});

  const [mostrarPista, setMostrarPista] =
    useState(false);

  const [inicio, setInicio] =
    useState(0);

  const [limite, setLimite] =
    useState(0);

  const [segundos, setSegundos] =
    useState(0);

  const [duracion, setDuracion] =
    useState(0);

  const [revisionMapa, setRevisionMapa] =
    useState<number | null>(null);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      setCargando(true);
      setError("");

      try {
        const catalogo =
          seleccionGlobal ?? obtenerCallesDistrito(barrioId).map(c => ({...c, zona: barrioId}));

        const callejero =
          await cargarCallesZona();

        const indiceMapa = new Map<string, typeof callejero>();
        for (const via of callejero) {
          const clave = normalizar(via.nombre);
          indiceMapa.set(clave, [...(indiceMapa.get(clave) ?? []), via]);
        }
        const localizadas: Calle[] =
          catalogo
            .map((calle) => {
              const nombres = new Set(
                [
                  calle.nombre,
                  ...calle.nombresMapa,
                ].map(normalizar)
              );

              const compatibles = Array.from(nombres).flatMap(n => indiceMapa.get(n) ?? []);
              const trazados = compatibles
                  .flatMap(
                    (item) => item.trazados
                  )
                  .filter(
                    (trazado) =>
                      (trazado.length >= 2 || (trazado.length === 1 && !!puntosZona[calle.nombre])) &&
                      trazado.every(
                        (punto) =>
                          Number.isFinite(
                            punto[0]
                          ) &&
                          Number.isFinite(
                            punto[1]
                          )
                      )
                  );

              return {
                nombre: calle.nombre,
                zona: calle.zona,
                nombreMapa: compatibles.find(item => item.trazados.some(t => t.length >= 2))?.nombre,
                trazados,
              };
            })
            .filter(
              (calle) =>
                calle.trazados.length > 0 &&
                !(esSimulacro && fueraDeExamen.has(calle.nombre))
            );

        if (!activo) return;

        setCalles(localizadas);

        setCantidad(
          Math.min(
            10,
            localizadas.length
          )
        );
      } catch {
        if (activo) {
          setError(
            "No se ha podido cargar el callejero del barrio."
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void cargar();

    return () => {
      activo = false;
    };
  }, [barrioId, intento, seleccionGlobal, esSimulacro]);

  useEffect(() => {
    if (fase !== "jugando") return;

    function actualizarTiempo() {
      const ahora = Date.now();

      if (limite > 0) {
        const restante = Math.max(
          0,
          Math.ceil(
            (limite - ahora) / 1000
          )
        );

        setSegundos(restante);

        if (restante === 0) {
          setDuracion(
            Math.max(
              0,
              Math.round(
                (limite - inicio) / 1000
              )
            )
          );

          setFase("resultado");
        }
      } else {
        setSegundos(
          Math.max(
            0,
            Math.floor(
              (ahora - inicio) / 1000
            )
          )
        );
      }
    }

    actualizarTiempo();

    const intervalo =
      window.setInterval(
        actualizarTiempo,
        1000
      );

    return () =>
      window.clearInterval(intervalo);
  }, [fase, inicio, limite]);

  useEffect(() => {
    if (fase !== "jugando") return;

    function advertir(
      e: BeforeUnloadEvent
    ) {
      e.preventDefault();
      e.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      advertir
    );

    return () =>
      window.removeEventListener(
        "beforeunload",
        advertir
      );
  }, [fase]);

  const actual = preguntas[indice];

  const respuesta =
    respuestas[indice] || "";

  const corregida =
    corregidas[indice] === true;

  const correcta = actual
    ? respuestaExacta(
        respuesta,
        actual.nombre
      )
    : false;

  const resultados =
    useMemo<Resultado[]>(() => {
      return preguntas.map(
        (calle, posicion) => {
          const texto =
            respuestas[posicion] || "";

          return {
            calle,
            respuesta: texto,
            correcta: respuestaExacta(
              texto,
              calle.nombre
            ),
          };
        }
      );
    }, [preguntas, respuestas]);

  const registrado = useRef("");
  useEffect(() => {
    if (fase !== "resultado" || !registrar || !resultados.length || registrado.current === String(inicio)) return;
    registrado.current = String(inicio);
    registrar(String(inicio), resultados, esSimulacro);
  }, [fase, registrar, inicio, resultados, esSimulacro]);

  const aciertos =
    resultados.filter(
      (item) => item.correcta
    ).length;

  const blancas =
    resultados.filter(
      (item) =>
        !item.respuesta.trim()
    ).length;

  const fallos =
    preguntas.length -
    aciertos -
    blancas;

  const nota = preguntas.length
    ? (aciertos / preguntas.length) * 10
    : 0;

  const contestadas =
    preguntas.filter(
      (_, posicion) =>
        !!respuestas[posicion]?.trim()
    ).length;

  async function guardarResultado() {
    if (!esSimulacro || fase !== "resultado" || bloqueo.current || !preguntas.length) return;
    if (!registro.current) {
      registro.current = {
        id: String(inicio), fecha: new Date().toISOString(),
        total: preguntas.length, aciertos, fallos, blancas, nota,
        tiempoEmpleado: duracion, barrioId, nombreBarrio,
        preguntas: resultados.map(item => ({
          calle: item.calle.nombreMapa || item.calle.nombre,
          nombreAcademia: item.calle.nombre, barrioId: item.calle.zona,
          respuesta: item.respuesta, correcta: item.correcta,
        })),
      };
    }
    if (datos.simulacros.some(item => item.id === registro.current.id)) {
      setGuardado("guardado"); return;
    }
    if (estado !== "sincronizado") { setGuardado("error"); return; }
    bloqueo.current = true;
    setGuardado("guardando");
    try {
      const ok = await guardar({ ...datos, simulacros: [...datos.simulacros, registro.current] });
      setGuardado(ok ? "guardado" : "error");
    } catch { setGuardado("error"); }
    finally { bloqueo.current = false; }
  }

  useEffect(() => {
    if (esSimulacro && fase === "resultado" && guardado === "pendiente") void guardarResultado();
  }, [fase, esSimulacro, guardado]);

  const pendienteGuardar = esSimulacro && fase === "resultado" && guardado !== "guardado";
  useEffect(() => {
    if (!pendienteGuardar) return;
    const aviso = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [pendienteGuardar]);

  function comenzar(
    seleccion?: Calle[]
  ) {
    const bolsa = mezclar(calles);
    if (estrategia === "entrenador" && prioridad) {
      bolsa.sort((a,b) => prioridad(b.nombre) - prioridad(a.nombre));
    }
    const lista = seleccion ?? (estrategia === "mixto"
      ? repartir(bolsa, cantidad)
      : bolsa.slice(0, cantidad));

    if (!lista.length) return;

    const ahora = Date.now();
    registro.current = null;
    setGuardado("pendiente");

    setPreguntas(lista);
    setIndice(0);
    setRespuestas({});
    setCorregidas({});
    setMostrarPista(false);
    setRevisionMapa(null);
    setInicio(ahora);
    setDuracion(0);

    const tiempo =
      esSimulacro && minutos > 0
        ? minutos * 60
        : 0;

    setLimite(
      tiempo
        ? ahora + tiempo * 1000
        : 0
    );

    setSegundos(tiempo);
    setFase("jugando");
  }

  function cambiarRespuesta(
    texto: string
  ) {
    if (!esSimulacro && corregida) {
      return;
    }

    setRespuestas((anteriores) => ({
      ...anteriores,
      [indice]: texto,
    }));
  }

  function comprobar() {
    if (
      esSimulacro ||
      corregida ||
      !respuesta.trim()
    ) {
      return;
    }

    setCorregidas((anteriores) => ({
      ...anteriores,
      [indice]: true,
    }));

    setMostrarPista(false);
  }

  function cambiarPregunta(
    posicion: number
  ) {
    if (
      posicion < 0 ||
      posicion >= preguntas.length
    ) {
      return;
    }

    setIndice(posicion);
    setMostrarPista(false);
  }

  function finalizar(
    confirmar = true
  ) {
    if (
      confirmar &&
      esSimulacro &&
      !window.confirm(
        "¿Quieres finalizar el simulacro y ver tu nota?"
      )
    ) {
      return;
    }

    setDuracion(
      Math.max(
        0,
        Math.floor(
          (Date.now() - inicio) / 1000
        )
      )
    );

    setFase("resultado");
    setRevisionMapa(null);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function siguiente() {
    if (
      !esSimulacro &&
      !corregida
    ) {
      return;
    }

    if (
      indice === preguntas.length - 1
    ) {
      finalizar(esSimulacro);
    } else {
      cambiarPregunta(indice + 1);
    }
  }

  function saltar() {
    if (
      esSimulacro ||
      corregida
    ) {
      return;
    }

    setRespuestas((anteriores) => ({
      ...anteriores,
      [indice]: "",
    }));

    setCorregidas((anteriores) => ({
      ...anteriores,
      [indice]: true,
    }));

    setMostrarPista(false);
  }

  function repetirFalladas() {
    const pendientes =
      resultados
        .filter(
          (item) => !item.correcta
        )
        .map(
          (item) => item.calle
        );

    comenzar(mezclar(pendientes));
  }

  function volver() {
    if (pendienteGuardar && !window.confirm("El resultado aún no está guardado. ¿Salir igualmente?")) return;
    if (
      fase === "jugando" &&
      !window.confirm(
        "Si sales ahora, perderás esta sesión. ¿Quieres continuar?"
      )
    ) {
      return;
    }

    if (cerrar) {
      cerrar();
    } else {
      setFase("configuracion");
    }
  }

  if (estrategia==="cero" && !cargando && !error && calles.length)
    return <DesdeCero key={claveLocal} calles={calles} opciones={{barrioId,nombreBarrio,claveLocal,cerrar,registrar,favoritas,alternar}}/>;

  return (
    <div
      style={{
        display: "grid",
        gap: 18,
      }}
    >
      <div
        style={{
          background:
            "linear-gradient(135deg,#142b40,#244b68)",
          color: "#ffffff",
          borderRadius: 18,
          border: "1px solid " + dorado,
          padding: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 15,
          }}
        >
          {esSimulacro ? (
            <ClipboardCheck
              size={38}
              color={doradoClaro}
            />
          ) : (
            <GraduationCap
              size={38}
              color={doradoClaro}
            />
          )}

          <div
            style={{
              flex: 1,
              minWidth: 180,
            }}
          >
            <small
              style={{
                color: doradoClaro,
                fontWeight: 800,
                letterSpacing: 2,
              }}
            >
              {esSimulacro
                ? (estrategia === "mixto" ? "SIMULACRO MIXTO" : "SIMULACRO DEL BARRIO")
                : "PRACTICAR CALLES"}
            </small>

            <h2
              style={{
                color: "#ffffff",
                margin: "8px 0",
              }}
            >
              {nombreBarrio}
            </h2>

            <p
              style={{
                color: "#dce5ed",
                margin: 0,
              }}
            >
              Cada calle aprendida
              es un paso hacia tu plaza.
            </p>
          </div>

          <button
            onClick={volver}
            style={boton}
          >
            <ArrowLeft size={18} />
            Volver
          </button>
        </div>
      </div>

      {cargando ? (
        <div
          style={{
            ...tarjeta,
            textAlign: "center",
            padding: 40,
          }}
        >
          <RefreshCw
            size={32}
            color={dorado}
          />

          <h3>Preparando tus calles...</h3>
        </div>
      ) : error ? (
        <div
          style={{
            ...tarjeta,
            textAlign: "center",
            color: rojo,
          }}
        >
          <AlertCircle size={30} />

          <p>{error}</p>

          <button
            onClick={() =>
              setIntento((n) => n + 1)
            }
            style={boton}
          >
            Volver a intentar
          </button>
        </div>
      ) : !calles.length ? (
        <div
          style={{
            ...tarjeta,
            textAlign: "center",
          }}
        >
          <MapPin
            size={35}
            color={dorado}
          />

          <h3>
            Este barrio está en preparación
          </h3>

          <p>
            Todavía no dispone de calles
            localizadas para practicar.
          </p>
        </div>
      ) : fase === "configuracion" ? (
        <>
          <div style={tarjeta}>
            <h2 style={{ color: azul }}>
              {esSimulacro
                ? "Configura tu simulacro"
                : "Prepara tu sesión"}
            </h2>

            <p>
              Dispones de{" "}
              <strong>{calles.length}</strong>{" "}
              calles localizadas en esta zona.
            </p>

            <div
              style={{
                background: "#fffaf0",
                borderRadius: 10,
                padding: 14,
                marginBottom: 20,
                fontSize: 13,
                lineHeight: 1.7,
              }}
            >
              {esSimulacro ? "Se excluyen los puntos de referencia y los tramos marcados como provisionales." : "Los círculos son referencias puntuales. Las notas del barrio explican qué está pendiente de verificar."}{" "}
              Comprueba las denominaciones
              con el plano de la academia.
            </div>

            {estrategia === "mixto" && <p>Las preguntas se reparten por distritos. Con 8 o más, practicarás los ocho.</p>}
            {estrategia === "entrenador" && <p>Primero repasarás los fallos recientes y repetidos. Después aparecerán calles nuevas.</p>}
            <h3>Número de preguntas</h3>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              {Array.from(
                new Set([
                  ...[5, 10, 15, 20, 30, 50]
                    .filter(
                      (n) => n < calles.length
                    ),
                  calles.length,
                ])
              ).map((numero) => (
                <button
                  key={numero}
                  onClick={() =>
                    setCantidad(numero)
                  }
                  style={{
                    ...boton,
                    background:
                      cantidad === numero
                        ? azul
                        : "#f4efe5",
                    color:
                      cantidad === numero
                        ? "#ffffff"
                        : azul,
                  }}
                >
                  {numero === calles.length
                    ? "Todas (" + numero + ")"
                    : numero}
                </button>
              ))}
            </div>

            {esSimulacro && (
              <>
                <h3>Tiempo disponible</h3>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  {[0, 5, 10, 15, 20, 30]
                    .map((tiempo) => (
                      <button
                        key={tiempo}
                        onClick={() =>
                          setMinutos(tiempo)
                        }
                        style={{
                          ...boton,
                          background:
                            minutos === tiempo
                              ? azul
                              : "#f4efe5",
                          color:
                            minutos === tiempo
                              ? "#ffffff"
                              : azul,
                        }}
                      >
                        {tiempo
                          ? tiempo + " min"
                          : "Sin límite"}
                      </button>
                    ))}
                </div>
              </>
            )}

            <div
              style={{
                marginTop: 25,
                background: "#f4efe5",
                borderRadius: 12,
                padding: 18,
                lineHeight: 1.8,
              }}
            >
              <strong>
                Instrucciones
              </strong>

              <ul>
                <li>
                  Identifica la calle
                  señalada en dorado.
                </li>

                <li>
                  Escribe su nombre
                  completo.
                </li>

                <li>
                  Respeta las tildes,
                  mayúsculas y artículos.
                </li>

                <li>
                  {esSimulacro
                    ? "No tendrás pistas durante el examen."
                    : "Puedes utilizar una pista si la necesitas."}
                </li>

                <li>
                  {esSimulacro
                    ? "Recibirás la corrección al finalizar."
                    : "Recibirás la corrección de cada respuesta."}
                </li>
              </ul>
            </div>

            <button
              onClick={() => comenzar()}
              style={{
                ...boton,
                width: "100%",
                marginTop: 20,
                padding: 16,
                fontSize: 16,
              }}
            >
              {esSimulacro
                ? "Comenzar simulacro"
                : "Comenzar práctica"}

              <ArrowRight size={20} />
            </button>
          </div>
        </>
      ) : fase === "jugando" && actual ? (
        <>
          <div
            style={{
              ...tarjeta,
              display: "flex",
              justifyContent:
                "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 15,
            }}
          >
            <div>
              <small>Pregunta</small>

              <h2
                style={{
                  margin: "5px 0",
                  color: azul,
                }}
              >
                {indice + 1} de{" "}
                {preguntas.length}
              </h2>
            </div>

            <div>
              <small>Contestadas</small>

              <h2
                style={{
                  margin: "5px 0",
                  color: dorado,
                }}
              >
                {contestadas}
              </h2>
            </div>

            <div
              style={{
                color:
                  limite > 0 &&
                  segundos <= 60
                    ? rojo
                    : azul,
              }}
            >
              <Clock size={22} />

              <h2
                style={{
                  margin: "5px 0",
                }}
              >
                {formatearTiempo(
                  segundos
                )}
              </h2>
            </div>
          </div>

          <div
            style={{
              height: 9,
              background: "#e5e7eb",
              borderRadius: 20,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width:
                  ((indice + 1) /
                    preguntas.length) *
                    100 +
                  "%",
                height: "100%",
                background: dorado,
                transition: "width 0.2s",
              }}
            />
          </div>

          {esSimulacro && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 7,
              }}
            >
              {preguntas.map(
                (_, posicion) => (
                  <button
                    key={posicion}
                    onClick={() =>
                      cambiarPregunta(
                        posicion
                      )
                    }
                    style={{
                      ...boton,
                      minWidth: 42,
                      padding: 10,
                      background:
                        posicion === indice
                          ? azul
                          : respuestas[
                              posicion
                            ]?.trim()
                          ? "#e5d6b7"
                          : "#f1f3f5",
                      color:
                        posicion === indice
                          ? "#ffffff"
                          : azul,
                    }}
                  >
                    {posicion + 1}
                  </button>
                )
              )}
            </div>
          )}

          <div style={tarjeta}>
            <h2
              style={{
                color: azul,
                textAlign: "center",
              }}
            >
              ¿Qué calle está señalada?
            </h2>

            <MapaPregunta
              key={indice}
              calle={actual}
              color={
                !esSimulacro && corregida
                  ? correcta
                    ? verde
                    : rojo
                  : dorado
              }
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();

                if (esSimulacro) {
                  siguiente();
                } else if (corregida) {
                  siguiente();
                } else {
                  comprobar();
                }
              }}
              style={{
                display: "grid",
                gap: 14,
                marginTop: 20,
              }}
            >
              <label
                htmlFor="respuesta-distrito"
                style={{
                  fontWeight: 800,
                }}
              >
                Escribe el nombre completo
              </label>

              <input
                id="respuesta-distrito"
                value={respuesta}
                onChange={(e) =>
                  cambiarRespuesta(
                    e.target.value
                  )
                }
                disabled={
                  !esSimulacro &&
                  corregida
                }
                placeholder="Nombre de la calle..."
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 16,
                  border:
                    "2px solid " + dorado,
                  borderRadius: 10,
                  fontSize: 17,
                  color: azul,
                  background: "#ffffff",
                }}
              />

              {!esSimulacro &&
                !corregida && (
                  <>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 10,
                      }}
                    >
                      <button
                        type="submit"
                        disabled={
                          !respuesta.trim()
                        }
                        style={{
                          ...boton,
                          opacity:
                            respuesta.trim()
                              ? 1
                              : 0.5,
                        }}
                      >
                        <CheckCircle
                          size={18}
                        />

                        Comprobar
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setMostrarPista(
                            !mostrarPista
                          )
                        }
                        style={{
                          ...boton,
                          background:
                            "#f4efe5",
                          color: azul,
                        }}
                      >
                        <Lightbulb
                          size={18}
                        />

                        {mostrarPista
                          ? "Ocultar pista"
                          : "Ver pista"}
                      </button>

                      <button
                        type="button"
                        onClick={saltar}
                        style={{
                          ...boton,
                          background:
                            "#f4efe5",
                          color: azul,
                        }}
                      >
                        Saltar
                      </button>
                    </div>

                    {mostrarPista && (
                      <div
                        style={{
                          background:
                            "#fff4d8",
                          borderRadius: 10,
                          padding: 16,
                          color: azul,
                        }}
                      >
                        <strong>Pista: </strong>

                        {actual.nombre
                          .split(" ")
                          .map((palabra) =>
                            palabra.length <= 2
                              ? palabra
                              : palabra[0] +
                                "·".repeat(
                                  palabra.length - 1
                                )
                          )
                          .join(" ")}
                      </div>
                    )}
                  </>
                )}

              {!esSimulacro &&
                corregida && (
                  <>
                    <div
                      style={{
                        background: correcta
                          ? "#e8f4eb"
                          : "#fff0f0",
                        color: correcta
                          ? verde
                          : rojo,
                        borderRadius: 12,
                        padding: 20,
                      }}
                    >
                      {correcta ? (
                        <CheckCircle
                          size={28}
                        />
                      ) : (
                        <XCircle
                          size={28}
                        />
                      )}

                      <h3>
                        {correcta
                          ? "¡Respuesta correcta!"
                          : "Vamos a aprenderla"}
                      </h3>

                      <p>
                        Nombre correcto:
                      </p>

                      <strong
                        style={{
                          fontSize: 19,
                        }}
                      >
                        {actual.nombre}
                      </strong>
                    </div>

                    <button
                      type="submit"
                      style={boton}
                    >
                      {indice ===
                      preguntas.length - 1
                        ? "Ver resultados"
                        : "Siguiente calle"}

                      <ArrowRight
                        size={18}
                      />
                    </button>
                  </>
                )}

              {esSimulacro && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent:
                      "space-between",
                    gap: 10,
                  }}
                >
                  <button
                    type="button"
                    disabled={indice === 0}
                    onClick={() =>
                      cambiarPregunta(
                        indice - 1
                      )
                    }
                    style={{
                      ...boton,
                      opacity:
                        indice === 0
                          ? 0.5
                          : 1,
                    }}
                  >
                    <ArrowLeft size={18} />
                    Anterior
                  </button>

                  <button
                    type="submit"
                    style={boton}
                  >
                    {indice ===
                    preguntas.length - 1
                      ? "Finalizar"
                      : "Siguiente"}

                    <ArrowRight size={18} />
                  </button>
                </div>
              )}
            </form>
          </div>

          {esSimulacro && (
            <button
              onClick={() =>
                finalizar(true)
              }
              style={{
                ...boton,
                background: "#f4efe5",
                color: azul,
              }}
            >
              <ClipboardCheck size={18} />
              Entregar simulacro
            </button>
          )}
        </>
      ) : fase === "resultado" ? (
        <>
          <div
            style={{
              background: azul,
              color: "#ffffff",
              borderRadius: 18,
              border:
                "1px solid " + dorado,
              padding: 30,
              textAlign: "center",
            }}
          >
            <Trophy
              size={45}
              color={doradoClaro}
            />

            <h2
              style={{
                color: "#ffffff",
              }}
            >
              {esSimulacro
                ? "Simulacro finalizado"
                : "Práctica completada"}
            </h2>

            <p>{nombreBarrio}</p>

            <div
              style={{
                fontSize: 65,
                fontWeight: 800,
                color: doradoClaro,
              }}
            >
              {nota.toFixed(2)}
            </div>

            <p>Nota sobre 10</p>

            <p>
              Tiempo empleado:{" "}
              {formatearTiempo(duracion)}
            </p>
          </div>

          <MotivacionResultado
            key={inicio}
            nota={nota}
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit,minmax(110px,1fr))",
              gap: 12,
            }}
          >
            {[
              {
                nombre: "Preguntas",
                valor: preguntas.length,
                color: azul,
              },
              {
                nombre: "Aciertos",
                valor: aciertos,
                color: verde,
              },
              {
                nombre: "Fallos",
                valor: fallos,
                color: rojo,
              },
              {
                nombre: "En blanco",
                valor: blancas,
                color: dorado,
              },
            ].map((item) => (
              <div
                key={item.nombre}
                style={{
                  ...tarjeta,
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 800,
                    color: item.color,
                  }}
                >
                  {item.valor}
                </div>

                <small>
                  {item.nombre}
                </small>
              </div>
            ))}
          </div>

          <div style={tarjeta}>
            <h2>
              Revisión de respuestas
            </h2>

            <div
              style={{
                display: "grid",
                gap: 12,
              }}
            >
              {resultados.map(
                (item, posicion) => (
                  <div
                    key={
                      item.calle.nombre +
                      posicion
                    }
                    style={{
                      background:
                        item.correcta
                          ? "#eef8f0"
                          : "#fff3f3",
                      border:
                        "1px solid " +
                        (item.correcta
                          ? "#b8ddc1"
                          : "#eacaca"),
                      borderRadius: 12,
                      padding: 16,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        color:
                          item.correcta
                            ? verde
                            : rojo,
                      }}
                    >
                      {item.correcta ? (
                        <CheckCircle
                          size={23}
                        />
                      ) : (
                        <XCircle
                          size={23}
                        />
                      )}

                      <strong>
                        {posicion + 1}.{" "}
                        {item.calle.nombre}
                        {referenciasZona[item.calle.nombre] && <small style={{display:"block",fontWeight:400}}>{referenciasZona[item.calle.nombre]}</small>}
                      </strong>
                    </div>

                    <p
                      style={{
                        fontSize: 14,
                      }}
                    >
                      Tu respuesta:{" "}
                      {item.respuesta ||
                        "Sin responder"}
                    </p>

                    <button
                      onClick={() =>
                        setRevisionMapa(
                          revisionMapa ===
                          posicion
                            ? null
                            : posicion
                        )
                      }
                      style={{
                        ...boton,
                        fontSize: 12,
                      }}
                    >
                      <MapPin size={16} />

                      {revisionMapa ===
                      posicion
                        ? "Ocultar mapa"
                        : "Ver en el mapa"}
                    </button>

                    {alternar && <button type="button" style={{...boton,margin:4,fontSize:12}}
                      aria-pressed={favoritas?.includes(item.calle.nombre)}
                      onClick={() => alternar(item.calle.nombre)}>
                      {favoritas?.includes(item.calle.nombre) ? "★ Quitar de favoritas" : "☆ Guardar favorita"}
                    </button>}
                    {revisionMapa ===
                      posicion && (
                      <div
                        style={{
                          marginTop: 15,
                        }}
                      >
                        <MapaPregunta
                          calle={item.calle}
                          color={
                            item.correcta
                              ? verde
                              : rojo
                          }
                        />
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          </div>

          <div
            style={{
              ...tarjeta,
              background: "#fffaf0",
              fontSize: 13,
              lineHeight: 1.7,
            }}
          >
            <strong>
              {esSimulacro ? "Guardado del simulacro" : "Resultado de entrenamiento"}
            </strong>

            <p>
              {esSimulacro ? (guardado === "guardado" ? "Resultado guardado en la nube." : guardado === "guardando" ? "Guardando resultado..." : "Resultado pendiente de guardar. Si hay un error, pulsa Actualizar progreso arriba y vuelve a intentar.") : "La práctica no se incorpora al historial general."} La nota se calcula sin penalización por errores.
            </p>
          </div>

          {pendienteGuardar && <button style={boton} disabled={estado !== "sincronizado" || guardado === "guardando"} onClick={() => void guardarResultado()}>Volver a guardar</button>}
          <div
            style={{ display: "flex", flexWrap: "wrap", gap: 12 }}
          >
            {fallos + blancas > 0 && (
              <button
                disabled={pendienteGuardar}
                onClick={repetirFalladas}
                style={boton}
              >
                <RefreshCw size={18} />
                Repetir calles falladas
              </button>
            )}

            <button
              disabled={pendienteGuardar}
              onClick={() =>
                setFase("configuracion")
              }
              style={boton}
            >
              <GraduationCap size={18} />

              {esSimulacro
                ? "Nuevo simulacro"
                : "Nueva práctica"}
            </button>

            <button
              onClick={volver}
              style={{
                ...boton,
                background: "#f4efe5",
                color: azul,
              }}
            >
              <ArrowLeft size={18} />
              Volver a distritos
            </button>
          </div>
        </>
      ) : null}

      <div
        style={{
          background: azul,
          color: "#ffffff",
          borderRadius: 16,
          border: "1px solid " + dorado,
          padding: 24,
          textAlign: "center",
        }}
      >
        <Heart
          size={27}
          color={doradoClaro}
        />

        <h3
          style={{
            color: doradoClaro,
          }}
        >
          Confía en ti.
        </h3>

        <p
          style={{
            lineHeight: 1.8,
          }}
        >
          Algún día recorrerás estas calles
          con el uniforme por el que tanto
          estás luchando. Todo tu esfuerzo
          habrá merecido la pena.
        </p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 23,
            color: doradoClaro,
          }}
        >
          Con todo mi amor,
          Carol Glez. ♡
        </p>
      </div>
    </div>
  );
}
type PasoInicial = {
  grupo:number; fase:number; cola:number[]; errores:string[]; orden:number[];
};
function prepararGrupos(vias:Calle[]) {
  const puntos=vias.map(v=>{
    const ps=v.trazados.flat();
    return {v,x:ps.reduce((s,p)=>s+p[0],0)/ps.length,y:ps.reduce((s,p)=>s+p[1],0)/ps.length};
  });
  const distancia=(a:typeof puntos[number],b:typeof puntos[number])=>
    (a.x-b.x)**2+0.67*(a.y-b.y)**2;
  let centro=puntos.find(p=>p.v.nombre==="Plaza de España")??puntos[0];
  const grupos:Calle[][]=[];
  while(puntos.length){
    puntos.sort((a,b)=>distancia(a,centro)-distancia(b,centro));
    centro=puntos[0];
    puntos.sort((a,b)=>distancia(a,centro)-distancia(b,centro));
    const grupo=puntos.splice(0,puntos.length===4?2:3);
    grupos.push(grupo.map(p=>p.v));
  }
  return grupos;
}

function DesdeCero({calles,opciones}: {calles:Calle[];opciones:Props}) {
  // Mantener intactas las lecciones anteriores y sus puntos de reanudación.
  const grupos=useMemo(()=>[
    ...prepararGrupos(calles.filter(c=>!referenciasZona[c.nombre])),
    ...prepararGrupos(calles.filter(c=>!!referenciasZona[c.nombre]))
  ],[calles]);
  const clave=opciones.claveLocal ? opciones.claveLocal+":inicio2" : "";
  function nuevo(grupo:number):PasoInicial{
    const orden=grupos[grupo].map((_,i)=>i);
    return {grupo,fase:0,cola:[],errores:[],orden};
  }
  const [paso,setPaso]=useState<PasoInicial>(()=>{
    try{
      const valor=clave&&localStorage.getItem(clave);
      if(valor){
        const p=JSON.parse(valor);
        const g=grupos[p.grupo];
        if(g && p.firma===g.map(c=>c.nombre).join("|") && [0,1,2,3].includes(p.fase) &&
          Array.isArray(p.errores)&&Array.isArray(p.orden)&&p.orden.length===g.length&&
          Array.isArray(p.cola)&&p.cola.every((i:number)=>g[i])&&
          (p.fase===0||p.fase===3||p.cola.length))return p;
      }
    }catch{}
    return nuevo(0);
  });
  const [texto,setTexto]=useState("");
  const [veredicto,setVeredicto]=useState<boolean|null>(null);
  const [aviso,setAviso]=useState("");
  const [foco,setFoco]=useState<number|null>(null);
  const grupo=grupos[paso.grupo];
  const vista=useMemo(()=>({nombre:"Zona",trazados:grupo.flatMap(v=>v.trazados)}),[grupo]);
  const indice=paso.cola[0]??0;
  const actual=grupo[indice];
  const estudiar=paso.fase===0;
  const fin=paso.fase===3;
  const colores=["#006861","#a63c17","#5943ae"];
  function avanzar(p:PasoInicial){
    setPaso(p);setTexto("");setVeredicto(null);setFoco(null);
    if(clave)try{
      localStorage.setItem(clave,JSON.stringify({...p,firma:grupos[p.grupo].map(c=>c.nombre).join("|")}));
    }catch{setAviso("No se pudo guardar el punto de la lección.")}
  }
  function iniciar(fase:number){
    avanzar({...paso,fase,cola:mezclar(grupo.map((_,i)=>i)),orden:mezclar(grupo.map((_,i)=>i))});
  }
  function evaluar(valor:string){
    if(veredicto!==null)return;
    const limpiar=(s:string)=>normalizar(s).replace(/^(calle|avenida|plaza|paseo|callejón|callejon) /,"");
    setVeredicto(paso.fase===1 ? valor===actual.nombre :
      (actual.nombre==="Calle Alférez Roldán González" && limpiar(valor)==="alferez roldan perez") ||
      normalizar(valor)===normalizar(actual.nombre) || limpiar(actual.nombre)===normalizar(valor));
  }
  function siguientePaso(){
    const cola=paso.cola.slice(1);
    const errores=veredicto?paso.errores:[...new Set([...paso.errores,actual.nombre])];
    if(!veredicto)cola.push(indice);
    if(cola.length) avanzar({...paso,cola,errores});
    else if(paso.fase===1) iniciar(2);
    else {
      opciones.registrar?.(String(Date.now()),grupo.map(calle=>({calle,correcta:!errores.includes(calle.nombre),respuesta:""})),false);
      avanzar({...paso,cola:[],errores,fase:3});
    }
  }
  return <section style={{...tarjeta,padding:14,display:"grid",gap:12}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
      <strong>Desde cero · Lección {paso.grupo+1} de {grupos.length}</strong>
      <button style={{...boton,padding:8}} onClick={opciones.cerrar}>Salir</button>
    </div>
    <div style={{display:"flex",gap:6}}>{["Explora","Reconoce","Recuerda"].map((t,i)=>
      <span key={t} style={{flex:1,borderRadius:8,textAlign:"center",padding:"7px 0",fontSize:13,
        background:i<=paso.fase?"#136859":"#eef2f5",color:i<=paso.fase?"white":azul}}>{t}</span>)}</div>
    {estudiar?<div>El norte está arriba. Toca cada nombre y fíjate en la forma de la vía y en sus cruces. Puedes alejar el mapa para situarte.</div>:
      fin?<strong>¡Lección superada! Has recordado las {grupo.length} vías. {paso.errores.length?"Las que te costaron tendrán prioridad en el entrenador.":"¡Todas a la primera!"}</strong>:
      <strong>{paso.fase===1?"¿Qué vía está marcada?":"Escribe el nombre de la vía marcada."} · Quedan {paso.cola.length}</strong>}
    <MapContainer center={[35.29,-2.94]} zoom={15} minZoom={12} maxZoom={19} preferCanvas
      style={{width:"100%",height:"clamp(240px,38vh,420px)",background:"#ebe9e0",borderRadius:12}}>
      <MapaBase/><AjustarMapa calle={foco!==null ? grupo[foco] : (!estudiar && !fin && referenciasZona[actual.nombre] ? actual : vista)}/>
      {grupo.map((c,i)=>{
        const visible=estudiar||fin;
        if(!visible&&indice!==i)return null;
        if(puntosZona[c.nombre])return <CircleMarker key={String(visible)+c.nombre}
          center={puntosZona[c.nombre]} radius={foco===i?13:10}
          pathOptions={{color:"white",weight:2,fillColor:visible?colores[i]:"#005caa",fillOpacity:foco===null||foco===i?1:0.2}}
          eventHandlers={{click:()=>{if(visible)setFoco(i)}}}>
          {visible&&<Tooltip permanent direction="top">{i+1} · {c.nombre}</Tooltip>}
        </CircleMarker>;
        return <Polyline key={String(visible)+c.nombre} positions={c.trazados}
          pathOptions={{color:visible?colores[i]:"#005caa",weight:foco===i?12:8,opacity:foco===null||foco===i?1:0.18}}
          eventHandlers={{click:()=>{if(visible)setFoco(i)}}}>
          {visible&&<Tooltip permanent direction="center" offset={[0,(i-1)*21]}>{i+1} · {c.nombre}</Tooltip>}
        </Polyline>
      })}
    </MapContainer>
    {(estudiar||fin)?<>
      {grupo.filter(c=>referenciasZona[c.nombre]).map(c=><small key={"nota"+c.nombre}><b>{c.nombre}</b> · {referenciasZona[c.nombre]} {fueraDeExamen.has(c.nombre) && "Solo para orientación."}</small>)}
      {grupo.map((c,i)=><div key={c.nombre} style={{display:"flex",gap:6}}>
        <button style={{...boton,flex:1,background:colores[i],border:0,padding:9}} onClick={()=>setFoco(foco===i?null:i)}>{i+1} · {c.nombre}</button>
        <button style={{...boton,background:"#fff6dd",color:"#774600"}} aria-label={"Favorita: "+c.nombre} aria-pressed={opciones.favoritas?.includes(c.nombre)}
          onClick={()=>opciones.alternar?.(c.nombre)}>{opciones.favoritas?.includes(c.nombre)?"★":"☆"}</button>
      </div>)}
      {estudiar?<button style={boton} onClick={()=>iniciar(1)}>Ya las he visto · Practicar</button>:<>
        {paso.grupo+1<grupos.length?<button style={boton} onClick={()=>avanzar(nuevo(paso.grupo+1))}>Siguiente zona</button>:<strong>Has completado el recorrido. Prueba un simulacro mixto.</strong>}
        <button style={boton} onClick={()=>avanzar(nuevo(paso.grupo))}>Repetir lección</button>
      </>}
      <label>Ir a otra zona{" "}<select style={{maxWidth:"100%",padding:7}} value={paso.grupo} onChange={e=>avanzar(nuevo(Number(e.target.value)))}>
        {grupos.map((g,i)=><option key={i} value={i}>{i+1} · {g[0].nombre}</option>)}
      </select></label>
    </>:veredicto!==null?<div aria-live="polite">
      <p style={{color:veredicto?verde:rojo}}>{veredicto?"¡Bien!":"Volverás a practicarla."} <strong>{actual.nombre}</strong></p>
      <button style={boton} onClick={siguientePaso}>Continuar</button>
    </div>:<>
      {paso.fase===1?paso.orden.map(i=><button style={boton} key={i} onClick={()=>evaluar(grupo[i].nombre)}>{grupo[i].nombre}</button>):
        <form onSubmit={e=>{e.preventDefault();if(texto.trim())evaluar(texto)}} style={{display:"grid",gap:8}}>
          <input aria-label="Nombre de la vía" placeholder="Puedes omitir las tildes" autoComplete="off" value={texto} onChange={e=>setTexto(e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:12,fontSize:16}}/>
          <button style={boton} disabled={!texto.trim()}>Comprobar</button>
        </form>}
      <button style={{...boton,color:azul,background:"#f2f5fa"}} onClick={()=>evaluar("")}>No me acuerdo · Ver respuesta</button>
    </>}
    <small>{aviso||(clave?"Tu paso se guarda en este dispositivo al avanzar. Sin cronómetro.":"Sin guardado local. Sin cronómetro.")}</small>
  </section>;
}
