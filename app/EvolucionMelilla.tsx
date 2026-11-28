
"use client";

import { useEffect, useState } from "react";

import {
  TrendingUp,
  Trophy,
  ClipboardCheck,
  Target,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  Heart,
  BarChart3,
  History,
  Trash2,
} from "lucide-react";

import {
  obtenerSimulacros,
  obtenerObjetivos,
  obtenerRepasos,
  obtenerCallesExcluidas,
  eliminarSimulacro,
} from "./gestionDatos";

type Pregunta = {
  calle: string;
  respuesta: string;
  correcta: boolean;
};

type Simulacro = {
  id: string;
  fecha: string;
  total: number;
  aciertos: number;
  fallos: number;
  blancas: number;
  nota: number;
  tiempoEmpleado: number;
  preguntas: Pregunta[];
};

type Objetivo = {
  id: string;
  fecha: string;
  texto: string;
  completado: boolean;
};

type Repaso = {
  aciertos: number;
  fecha: string;
  ultimoError: string;
};

type EstadisticaCalle = {
  nombre: string;
  intentos: number;
  aciertos: number;
  errores: number;
  ultimoError: string;
};

const azul = "#142b40";
const dorado = "#b4955d";
const verde = "#26945b";
const rojo = "#d65353";

const panel = {
  border: "1px solid #b4955d",
  borderRadius: 16,
  padding: 22,
  background: "#ffffff",
  color: azul,
};

const boton = {
  border: "1px solid #b4955d",
  borderRadius: 9,
  padding: "10px 15px",
  fontWeight: 700,
  cursor: "pointer",
} as const;

const cuadricula = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(140px, 1fr))",
  gap: 12,
};

const encabezado = {
  display: "flex",
  alignItems: "center",
  gap: 9,
};

function numero(valor: number) {
  return valor.toLocaleString("es-ES");
}

function nota(valor: number) {
  return valor.toLocaleString("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function porcentaje(parte: number, total: number) {
  return total > 0
    ? Math.round((parte / total) * 100)
    : 0;
}

function formatoTiempo(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const resto = total % 60;

  if (horas > 0) {
    return horas + " h " + minutos + " min";
  }

  return minutos + " min " + resto + " s";
}

function formatoFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString(
    "es-ES",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  );
}

function fechaLocal(fecha: string) {
  const dia = new Date(fecha);

  return (
    dia.getFullYear() +
    "-" +
    String(dia.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(dia.getDate()).padStart(2, "0")
  );
}

function TarjetaDato({
  titulo,
  valor,
  color = azul,
}: {
  titulo: string;
  valor: string | number;
  color?: string;
}) {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 13,
        padding: 18,
        textAlign: "center",
        background: "#f8f9fa",
      }}
    >
      <div
        style={{
          fontSize: 13,
          color: "#718096",
          marginBottom: 9,
        }}
      >
        {titulo}
      </div>

      <div
        style={{
          fontSize: 27,
          fontWeight: 800,
          color,
          overflowWrap: "anywhere",
        }}
      >
        {valor}
      </div>
    </div>
  );
}

function BarraProgreso({
  valor,
  color,
}: {
  valor: number;
  color: string;
}) {
  return (
    <div
      style={{
        height: 12,
        background: "#e5e7eb",
        borderRadius: 10,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width:
            Math.min(100, Math.max(0, valor)) +
            "%",
          height: "100%",
          background: color,
          borderRadius: 10,
          transition: "width 0.4s",
        }}
      />
    </div>
  );
}

export default function EvolucionMelilla() {
  const [simulacros, setSimulacros] =
    useState<Simulacro[]>([]);

  const [objetivos, setObjetivos] =
    useState<Objetivo[]>([]);

  const [repasos, setRepasos] =
    useState<Record<string, Repaso>>({});

  const [excluidas, setExcluidas] =
    useState<Record<string, string>>({});

  const [periodo, setPeriodo] =
    useState("todos");

  const [mostrarHistorial, setMostrarHistorial] =
    useState(false);

  const [mostrarCalles, setMostrarCalles] =
    useState(false);

  const [cargando, setCargando] =
    useState(true);

  const [mensaje, setMensaje] =
    useState("");

  const [exito, setExito] =
    useState("");

  function cargarDatos() {
    try {
      const historial = obtenerSimulacros();
      const calendario = obtenerObjetivos();
      const repaso = obtenerRepasos();
      const callesExcluidas =
        obtenerCallesExcluidas();

      setSimulacros(
        Array.isArray(historial)
          ? historial.filter(
              (s) =>
                s &&
                Number.isFinite(s.nota) &&
                Number.isFinite(s.total) &&
                Number.isFinite(
                  new Date(s.fecha).getTime()
                )
            )
          : []
      );

      setObjetivos(
        Array.isArray(calendario)
          ? calendario
          : []
      );

      setRepasos(
        repaso &&
          typeof repaso === "object" &&
          !Array.isArray(repaso)
          ? repaso
          : {}
      );

      setExcluidas(
        callesExcluidas &&
          typeof callesExcluidas === "object" &&
          !Array.isArray(callesExcluidas)
          ? callesExcluidas
          : {}
      );

      setMensaje("");
      return true;
    } catch {
      setMensaje(
        "No se han podido recuperar todos los datos de estudio."
      );

      return false;
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();

    window.addEventListener(
      "melilla-datos-actualizados",
      cargarDatos
    );

    window.addEventListener(
      "storage",
      cargarDatos
    );

    return () => {
      window.removeEventListener(
        "melilla-datos-actualizados",
        cargarDatos
      );

      window.removeEventListener(
        "storage",
        cargarDatos
      );
    };
  }, []);

  function borrarSimulacro(id: string) {
    setMensaje("");
    setExito("");

    try {
      if (eliminarSimulacro(id)) {
        const actualizado = cargarDatos();

        if (actualizado) {
          setExito(
            "Simulacro eliminado correctamente. Tus estadísticas, gráficas y resultados se han actualizado."
          );
        }
      }
    } catch {
      setMensaje(
        "No se ha podido completar la eliminación. Revisa los datos guardados."
      );
    }
  }

  const ordenados = [...simulacros].sort(
    (a, b) =>
      new Date(a.fecha).getTime() -
      new Date(b.fecha).getTime()
  );

  const fechaLimite = new Date();

  if (periodo !== "todos") {
    fechaLimite.setDate(
      fechaLimite.getDate() -
        (Number(periodo) - 1)
    );
  }

  fechaLimite.setHours(0, 0, 0, 0);

  const datos = ordenados.filter(
    (simulacro) =>
      periodo === "todos" ||
      new Date(simulacro.fecha).getTime() >=
        fechaLimite.getTime()
  );

  const totalExamenes = datos.length;

  const totalPreguntas = datos.reduce(
    (suma, examen) => suma + examen.total,
    0
  );

  const totalAciertos = datos.reduce(
    (suma, examen) => suma + examen.aciertos,
    0
  );

  const totalErrores = datos.reduce(
    (suma, examen) => suma + examen.fallos,
    0
  );

  const totalBlancas = datos.reduce(
    (suma, examen) => suma + examen.blancas,
    0
  );

  const tiempoTotal = datos.reduce(
    (suma, examen) =>
      suma + examen.tiempoEmpleado,
    0
  );

  const media = totalExamenes
    ? datos.reduce(
        (suma, examen) =>
          suma + examen.nota,
        0
      ) / totalExamenes
    : 0;

  const mejorNota = totalExamenes
    ? Math.max(...datos.map((e) => e.nota))
    : 0;

  const ultimaNota = totalExamenes
    ? datos[datos.length - 1].nota
    : 0;

  const aprobados = datos.filter(
    (examen) => examen.nota >= 5
  ).length;

  const perfectos = datos.filter(
    (examen) =>
      examen.total > 0 &&
      examen.aciertos === examen.total
  ).length;

  const porcentajeAciertos = porcentaje(
    totalAciertos,
    totalPreguntas
  );

  const porcentajeErrores = porcentaje(
    totalErrores,
    totalPreguntas
  );

  const porcentajeBlancas = porcentaje(
    totalBlancas,
    totalPreguntas
  );

  const diasEstudiados = new Set(
    datos.map((e) => fechaLocal(e.fecha))
  ).size;

  const objetivosCompletados = objetivos.filter(
    (objetivo) => objetivo.completado
  ).length;

  const objetivosPendientes =
    objetivos.length - objetivosCompletados;

  const cumplimiento = porcentaje(
    objetivosCompletados,
    objetivos.length
  );

  const estadisticas = new Map<
    string,
    EstadisticaCalle
  >();

  for (const examen of ordenados) {
    for (const pregunta of examen.preguntas || []) {
      if (!pregunta.calle) continue;

      const calle =
        estadisticas.get(pregunta.calle) || {
          nombre: pregunta.calle,
          intentos: 0,
          aciertos: 0,
          errores: 0,
          ultimoError: "",
        };

      calle.intentos += 1;

      if (pregunta.correcta) {
        calle.aciertos += 1;
      } else {
        calle.errores += 1;
        calle.ultimoError = examen.fecha;
      }

      estadisticas.set(
        pregunta.calle,
        calle
      );
    }
  }

  const calles = Array.from(
    estadisticas.values()
  );

  const callesAcertadas = calles.filter(
    (calle) => calle.aciertos > 0
  );

  const callesConErrores = calles.filter(
    (calle) => calle.errores > 0
  );

  function estaExcluida(
    calle: EstadisticaCalle
  ) {
    const fechaExclusion =
      excluidas[calle.nombre];

    if (!fechaExclusion) return false;

    return (
      new Date(calle.ultimoError).getTime() <=
      new Date(fechaExclusion).getTime()
    );
  }

  function estaDominada(
    calle: EstadisticaCalle
  ) {
    const repaso = repasos[calle.nombre];

    if (!repaso || estaExcluida(calle)) {
      return false;
    }

    return (
      repaso.aciertos >= 3 &&
      repaso.ultimoError === calle.ultimoError
    );
  }

  const callesExcluidas = callesConErrores.filter(
    estaExcluida
  );

  const callesActivas = callesConErrores.filter(
    (calle) => !estaExcluida(calle)
  );

  const callesDominadas = callesActivas.filter(
    estaDominada
  );

  const callesPendientes = callesActivas
    .filter((calle) => !estaDominada(calle))
    .sort(
      (a, b) =>
        b.errores - a.errores ||
        a.nombre.localeCompare(b.nombre, "es")
    );

  const porcentajeDominadas = porcentaje(
    callesDominadas.length,
    callesActivas.length
  );

  const ultimosExamenes = datos.slice(-15);

  const ancho = 760;
  const alto = 270;
  const margenIzquierdo = 45;
  const margenDerecho = 25;
  const margenSuperior = 25;
  const margenInferior = 40;

  const anchoGrafica =
    ancho - margenIzquierdo - margenDerecho;

  const altoGrafica =
    alto - margenSuperior - margenInferior;

  const puntos = ultimosExamenes.map(
    (examen, i) => {
      const x =
        ultimosExamenes.length === 1
          ? margenIzquierdo +
            anchoGrafica / 2
          : margenIzquierdo +
            (i /
              (ultimosExamenes.length - 1)) *
              anchoGrafica;

      const y =
        margenSuperior +
        altoGrafica -
        (Math.min(
          10,
          Math.max(0, examen.nota)
        ) /
          10) *
          altoGrafica;

      return { x, y, examen };
    }
  );

  const linea = puntos
    .map((punto) => punto.x + "," + punto.y)
    .join(" ");

  const area = puntos.length
    ? [
        puntos[0].x +
          "," +
          (margenSuperior + altoGrafica),
        linea,
        puntos[puntos.length - 1].x +
          "," +
          (margenSuperior + altoGrafica),
      ].join(" ")
    : "";

  const mejora =
    totalExamenes >= 2
      ? ultimaNota - datos[0].nota
      : 0;

  const historial = [...datos].reverse();

  const historialVisible = mostrarHistorial
    ? historial
    : historial.slice(0, 10);

  const callesVisibles = mostrarCalles
    ? callesPendientes
    : callesPendientes.slice(0, 10);

  const limiteAciertos = totalPreguntas
    ? (totalAciertos / totalPreguntas) * 100
    : 0;

  const limiteErrores = totalPreguntas
    ? ((totalAciertos + totalErrores) /
        totalPreguntas) *
      100
    : 0;

  if (cargando) {
    return <p>Calculando tu evolución...</p>;
  }

  return (
    <div style={{ display: "grid", gap: 22 }}>

      <div>
        <h2>Mi evolución</h2>

        <p>
          Descubre todo lo que has aprendido
          y cuánto has avanzado hacia tu plaza.
        </p>
      </div>

      <div
        style={{
          background: azul,
          color: "#ffffff",
          borderRadius: 16,
          padding: 30,
          textAlign: "center",
          border: "1px solid " + dorado,
        }}
      >
        <TrendingUp
          size={45}
          color="#e5c997"
        />

        <h2 style={{ color: "#e5c997" }}>
          Tu esfuerzo tiene recompensa
        </h2>

        <p>
          Cada calle aprendida es un paso
          más hacia tu sueño.
        </p>
      </div>

      {mensaje && (
        <div
          role="alert"
          style={{
            background: "#fff1f1",
            color: rojo,
            border: "1px solid #e8b5b5",
            borderRadius: 12,
            padding: 15,
          }}
        >
          {mensaje}
        </div>
      )}

      {exito && (
        <div
          role="status"
          style={{
            background: "#e5f5eb",
            color: verde,
            border: "1px solid #a9d8b7",
            borderRadius: 12,
            padding: 15,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <CheckCircle2
            size={24}
            style={{ flexShrink: 0 }}
          />

          {exito}
        </div>
      )}

      <div style={panel}>
        <h3>Periodo de los simulacros</h3>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          {[
            { id: "todos", texto: "Todo" },
            { id: "7", texto: "7 días" },
            { id: "30", texto: "30 días" },
            { id: "90", texto: "90 días" },
          ].map((opcion) => (
            <button
              key={opcion.id}
              onClick={() => setPeriodo(opcion.id)}
              aria-pressed={periodo === opcion.id}
              style={{
                ...boton,
                background:
                  periodo === opcion.id
                    ? azul
                    : "#ffffff",
                color:
                  periodo === opcion.id
                    ? "#ffffff"
                    : azul,
              }}
            >
              {opcion.texto}
            </button>
          ))}
        </div>

        <p
          style={{
            fontSize: 12,
            color: "#718096",
          }}
        >
          El filtro afecta a los resultados de
          los simulacros. El progreso de calles,
          objetivos y logros muestra el historial
          completo.
        </p>
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <Trophy color={dorado} />
          Mis resultados
        </h2>

        <div style={cuadricula}>
          <TarjetaDato
            titulo="Simulacros realizados"
            valor={numero(totalExamenes)}
          />

          <TarjetaDato
            titulo="Nota media"
            valor={
              totalExamenes ? nota(media) : "—"
            }
            color={verde}
          />

          <TarjetaDato
            titulo="Mejor nota"
            valor={
              totalExamenes
                ? nota(mejorNota)
                : "—"
            }
            color={dorado}
          />

          <TarjetaDato
            titulo="Última nota"
            valor={
              totalExamenes
                ? nota(ultimaNota)
                : "—"
            }
            color={
              ultimaNota >= 5 ? verde : azul
            }
          />

          <TarjetaDato
            titulo="Simulacros con 5 o más"
            valor={numero(aprobados)}
            color={verde}
          />

          <TarjetaDato
            titulo="Simulacros perfectos"
            valor={numero(perfectos)}
            color={dorado}
          />

          <TarjetaDato
            titulo="Preguntas realizadas"
            valor={numero(totalPreguntas)}
          />

          <TarjetaDato
            titulo="Días con simulacros"
            valor={numero(diasEstudiados)}
          />

          <TarjetaDato
            titulo="Tiempo en simulacros"
            valor={formatoTiempo(tiempoTotal)}
          />
        </div>

        {!totalExamenes && (
          <p
            style={{
              textAlign: "center",
              color: "#718096",
              marginTop: 22,
            }}
          >
            No tienes simulacros registrados
            en este periodo. Cuando realices
            alguno, aparecerán tus resultados.
          </p>
        )}
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <TrendingUp color={dorado} />
          Evolución de mis notas
        </h2>

        {puntos.length > 0 ? (
          <>
            <p style={{ color: "#718096" }}>
              Resultados de tus últimos{" "}
              {ultimosExamenes.length} simulacros
              del periodo seleccionado.
            </p>

            <div
              style={{
                width: "100%",
                overflowX: "auto",
              }}
            >
              <svg
                viewBox={`0 0 ${ancho} ${alto}`}
                width="100%"
                role="img"
                aria-label="Gráfica de evolución de notas"
                style={{
                  minWidth: 320,
                  display: "block",
                }}
              >
                <defs>
                  <linearGradient
                    id="rellenoNotas"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={dorado}
                      stopOpacity="0.35"
                    />

                    <stop
                      offset="100%"
                      stopColor={dorado}
                      stopOpacity="0.02"
                    />
                  </linearGradient>
                </defs>

                {[0, 2, 4, 6, 8, 10].map(
                  (valor) => {
                    const y =
                      margenSuperior +
                      altoGrafica -
                      (valor / 10) * altoGrafica;

                    return (
                      <g key={valor}>
                        <line
                          x1={margenIzquierdo}
                          y1={y}
                          x2={ancho - margenDerecho}
                          y2={y}
                          stroke="#e5e7eb"
                          strokeDasharray="4 4"
                        />

                        <text
                          x={30}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="12"
                          fill="#718096"
                        >
                          {valor}
                        </text>
                      </g>
                    );
                  }
                )}

                <line
                  x1={margenIzquierdo}
                  y1={
                    margenSuperior +
                    altoGrafica / 2
                  }
                  x2={ancho - margenDerecho}
                  y2={
                    margenSuperior +
                    altoGrafica / 2
                  }
                  stroke={verde}
                  strokeWidth="1.5"
                  strokeDasharray="6 5"
                />

                {puntos.length > 1 && (
                  <polygon
                    points={area}
                    fill="url(#rellenoNotas)"
                  />
                )}

                <polyline
                  points={linea}
                  fill="none"
                  stroke={dorado}
                  strokeWidth="4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {puntos.map((punto, i) => (
                  <g key={punto.examen.id}>
                    <circle
                      cx={punto.x}
                      cy={punto.y}
                      r="5"
                      fill={
                        punto.examen.nota >= 5
                          ? verde
                          : rojo
                      }
                      stroke="#ffffff"
                      strokeWidth="2"
                    >
                      <title>
                        {formatoFecha(
                          punto.examen.fecha
                        )}
                        {" — "}
                        {nota(punto.examen.nota)}
                      </title>
                    </circle>

                    <text
                      x={punto.x}
                      y={punto.y - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill={azul}
                    >
                      {nota(punto.examen.nota)}
                    </text>

                    <text
                      x={punto.x}
                      y={alto - 13}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#718096"
                    >
                      {datos.length -
                        ultimosExamenes.length +
                        i +
                        1}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <p
              style={{
                fontSize: 12,
                color: "#718096",
                textAlign: "center",
              }}
            >
              La línea verde discontinua
              señala la nota de referencia de 5.
            </p>

            {totalExamenes >= 2 && (
              <div
                style={{
                  background: "#f8f9fa",
                  padding: 18,
                  borderRadius: 12,
                  textAlign: "center",
                  marginTop: 12,
                }}
              >
                <small>
                  Diferencia entre tu primera
                  y última nota del periodo
                </small>

                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 800,
                    marginTop: 8,
                    color:
                      mejora >= 0 ? verde : rojo,
                  }}
                >
                  {mejora > 0 ? "+" : ""}
                  {nota(mejora)} puntos
                </div>
              </div>
            )}
          </>
        ) : (
          <p style={{ color: "#718096" }}>
            Tu gráfica aparecerá cuando
            tengas simulacros registrados.
          </p>
        )}
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <BarChart3 color={dorado} />
          Resultados acumulados
        </h2>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: 30,
          }}
        >
          <div
            style={{
              width: 180,
              height: 180,
              borderRadius: "50%",
              background: totalPreguntas
                ? `conic-gradient(
                    ${verde} 0% ${limiteAciertos}%,
                    ${rojo} ${limiteAciertos}% ${limiteErrores}%,
                    ${dorado} ${limiteErrores}% 100%
                  )`
                : "#e5e7eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: 135,
                height: 135,
                background: "#ffffff",
                borderRadius: "50%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <strong
                style={{
                  fontSize: 34,
                  color: azul,
                }}
              >
                {totalPreguntas
                  ? porcentajeAciertos + "%"
                  : "—"}
              </strong>

              <small>Aciertos</small>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              minWidth: 190,
              display: "grid",
              gap: 18,
            }}
          >
            {[
              {
                titulo: "Aciertos",
                valor: totalAciertos,
                porcentaje: porcentajeAciertos,
                color: verde,
              },
              {
                titulo: "Errores",
                valor: totalErrores,
                porcentaje: porcentajeErrores,
                color: rojo,
              },
              {
                titulo: "En blanco",
                valor: totalBlancas,
                porcentaje: porcentajeBlancas,
                color: dorado,
              },
            ].map((dato) => (
              <div key={dato.titulo}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 7,
                    gap: 8,
                  }}
                >
                  <strong>{dato.titulo}</strong>

                  <span
                    style={{
                      color: dato.color,
                      fontWeight: 700,
                    }}
                  >
                    {numero(dato.valor)}
                    {" · "}
                    {dato.porcentaje}%
                  </span>
                </div>

                <BarraProgreso
                  valor={dato.porcentaje}
                  color={dato.color}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <MapPin color={dorado} />
          Mi dominio del callejero
        </h2>

        <p style={{ color: "#718096" }}>
          Progreso acumulado de todos tus
          simulacros y repasos.
        </p>

        <div style={cuadricula}>
          <TarjetaDato
            titulo="Calles diferentes practicadas"
            valor={calles.length}
          />

          <TarjetaDato
            titulo="Calles acertadas alguna vez"
            valor={callesAcertadas.length}
            color={verde}
          />

          <TarjetaDato
            titulo="Calles dominadas en repaso"
            valor={callesDominadas.length}
            color={verde}
          />

          <TarjetaDato
            titulo="Calles pendientes de repaso"
            valor={callesPendientes.length}
            color={rojo}
          />

          <TarjetaDato
            titulo="Calles excluidas del repaso"
            valor={callesExcluidas.length}
            color={dorado}
          />
        </div>

        <div style={{ marginTop: 24 }}>
          <h3>Recuperación de errores</h3>

          <p>
            Has dominado{" "}
            <strong>
              {callesDominadas.length}
            </strong>
            {" "}de las{" "}
            <strong>
              {callesActivas.length}
            </strong>
            {" "}calles incluidas en el repaso.
          </p>

          <BarraProgreso
            valor={porcentajeDominadas}
            color={verde}
          />

          <p
            style={{
              textAlign: "right",
              color: verde,
              fontWeight: 800,
            }}
          >
            {porcentajeDominadas}%
          </p>

          <small style={{ color: "#718096" }}>
            Una calle se considera dominada
            cuando consigues tres aciertos
            consecutivos en el repaso después
            de tu último error registrado.
            Las calles excluidas no cuentan
            como dominadas ni como pendientes.
          </small>
        </div>
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <AlertCircle color={dorado} />
          Calles que debo reforzar
        </h2>

        {!callesPendientes.length ? (
          <p style={{ color: "#718096" }}>
            {callesConErrores.length
              ? "No tienes calles pendientes de repaso."
              : "Todavía no tienes errores registrados."}
          </p>
        ) : (
          <>
            <p style={{ color: "#718096" }}>
              Prioriza las calles que más
              veces has fallado.
            </p>

            <div
              style={{
                display: "grid",
                gap: 10,
              }}
            >
              {callesVisibles.map((calle, i) => (
                <div
                  key={calle.nombre}
                  style={{
                    background: "#f8f9fa",
                    border: "1px solid #e5e7eb",
                    borderRadius: 11,
                    padding: 14,
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      background: azul,
                      color: "#e5c997",
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </div>

                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      overflowWrap: "anywhere",
                    }}
                  >
                    <strong>{calle.nombre}</strong>

                    <div
                      style={{
                        fontSize: 12,
                        color: "#718096",
                        marginTop: 5,
                      }}
                    >
                      {calle.intentos} intentos
                      {" · "}
                      {calle.aciertos} aciertos
                    </div>
                  </div>

                  <div
                    style={{
                      color: rojo,
                      fontWeight: 800,
                      textAlign: "center",
                    }}
                  >
                    {calle.errores}

                    <div style={{ fontSize: 11 }}>
                      Fallos o blancos
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {callesPendientes.length > 10 && (
              <button
                onClick={() =>
                  setMostrarCalles(!mostrarCalles)
                }
                style={{
                  ...boton,
                  background: azul,
                  color: "#ffffff",
                  marginTop: 16,
                  width: "100%",
                }}
              >
                {mostrarCalles
                  ? "Mostrar menos"
                  : "Ver todas las calles pendientes"}
              </button>
            )}
          </>
        )}
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <CalendarDays color={dorado} />
          Mis objetivos de estudio
        </h2>

        <p style={{ color: "#718096" }}>
          Objetivos registrados en tu
          calendario desde el primer día.
        </p>

        <div style={cuadricula}>
          <TarjetaDato
            titulo="Objetivos creados"
            valor={objetivos.length}
          />

          <TarjetaDato
            titulo="Completados"
            valor={objetivosCompletados}
            color={verde}
          />

          <TarjetaDato
            titulo="Pendientes"
            valor={objetivosPendientes}
            color={dorado}
          />
        </div>

        <div style={{ marginTop: 22 }}>
          <h3 style={encabezado}>
            <Target color={dorado} />
            Cumplimiento de objetivos
          </h3>

          <BarraProgreso
            valor={cumplimiento}
            color={verde}
          />

          <p
            style={{
              textAlign: "right",
              color: verde,
              fontWeight: 800,
            }}
          >
            {cumplimiento}%
          </p>
        </div>
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <History color={dorado} />
          Historial de simulacros
        </h2>

        <p
          style={{
            color: "#718096",
            fontSize: 13,
            lineHeight: 1.6,
          }}
        >
          Puedes eliminar un simulacro si lo
          has realizado por error o si no quieres
          conservarlo en tus estadísticas.
          El cambio también afectará al calendario
          y al repaso de errores.
        </p>

        {!historial.length ? (
          <p style={{ color: "#718096" }}>
            No hay simulacros registrados
            en este periodo.
          </p>
        ) : (
          <>
            <div
              style={{
                display: "grid",
                gap: 12,
              }}
            >
              {historialVisible.map((examen) => (
                <div
                  key={examen.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 12,
                    padding: 16,
                    background: "#f8f9fa",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div style={encabezado}>
                        <ClipboardCheck
                          color={dorado}
                          size={21}
                        />

                        <strong>
                          Simulacro de callejero
                        </strong>
                      </div>

                      <p
                        style={{
                          fontSize: 13,
                          color: "#718096",
                          margin: "8px 0",
                        }}
                      >
                        {formatoFecha(examen.fecha)}
                        {" · "}
                        {new Date(
                          examen.fecha
                        ).toLocaleTimeString(
                          "es-ES",
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                        {" · "}
                        {examen.total} preguntas
                      </p>
                    </div>

                    <div
                      style={{
                        fontSize: 30,
                        fontWeight: 800,
                        color:
                          examen.nota >= 5
                            ? verde
                            : rojo,
                      }}
                    >
                      {nota(examen.nota)}

                      <small
                        style={{
                          fontSize: 12,
                          color: "#718096",
                        }}
                      >
                        /10
                      </small>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 12,
                      fontSize: 13,
                      marginTop: 8,
                    }}
                  >
                    <span
                      style={{
                        color: verde,
                        fontWeight: 700,
                      }}
                    >
                      {examen.aciertos} aciertos
                    </span>

                    <span
                      style={{
                        color: rojo,
                        fontWeight: 700,
                      }}
                    >
                      {examen.fallos} errores
                    </span>

                    <span
                      style={{
                        color: dorado,
                        fontWeight: 700,
                      }}
                    >
                      {examen.blancas} en blanco
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      fontSize: 13,
                      color: "#718096",
                      marginTop: 12,
                    }}
                  >
                    <Clock size={16} />

                    {formatoTiempo(
                      examen.tiempoEmpleado
                    )}
                  </div>

                  <div style={{ marginTop: 14 }}>
                    <BarraProgreso
                      valor={porcentaje(
                        examen.aciertos,
                        examen.total
                      )}
                      color={
                        examen.nota >= 5
                          ? verde
                          : rojo
                      }
                    />
                  </div>

                  <div
                    style={{
                      borderTop: "1px solid #e5e7eb",
                      marginTop: 16,
                      paddingTop: 14,
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        borrarSimulacro(examen.id)
                      }
                      aria-label="Eliminar simulacro"
                      style={{
                        ...boton,
                        background: "#fff1f1",
                        color: rojo,
                        border: "1px solid " + rojo,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                    >
                      <Trash2 size={17} />
                      Eliminar simulacro
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {historial.length > 10 && (
              <button
                onClick={() =>
                  setMostrarHistorial(
                    !mostrarHistorial
                  )
                }
                style={{
                  ...boton,
                  background: azul,
                  color: "#ffffff",
                  marginTop: 16,
                  width: "100%",
                }}
              >
                {mostrarHistorial
                  ? "Mostrar menos"
                  : "Ver historial completo"}
              </button>
            )}
          </>
        )}
      </div>

      <div style={panel}>
        <h2 style={encabezado}>
          <Trophy color={dorado} />
          Mis pequeños grandes logros
        </h2>

        <div style={cuadricula}>
          {[
            {
              titulo: "El primer paso",
              descripcion:
                "Completar tu primer simulacro",
              conseguido:
                simulacros.length >= 1,
            },
            {
              titulo: "Constancia",
              descripcion:
                "Completar 10 simulacros",
              conseguido:
                simulacros.length >= 10,
            },
            {
              titulo: "Superación",
              descripcion:
                "Conseguir una nota de 5 o más",
              conseguido:
                simulacros.some(
                  (e) => e.nota >= 5
                ),
            },
            {
              titulo: "Casi perfecto",
              descripcion:
                "Conseguir una nota de 9 o más",
              conseguido:
                simulacros.some(
                  (e) => e.nota >= 9
                ),
            },
            {
              titulo: "Impecable",
              descripcion:
                "Acertar todas las preguntas",
              conseguido:
                simulacros.some(
                  (e) =>
                    e.total > 0 &&
                    e.aciertos === e.total
                ),
            },
            {
              titulo: "Conociendo Melilla",
              descripcion:
                "Acertar 100 calles diferentes",
              conseguido:
                callesAcertadas.length >= 100,
            },
            {
              titulo: "Aprender de los errores",
              descripcion:
                "Dominar 25 calles en el repaso",
              conseguido:
                callesDominadas.length >= 25,
            },
            {
              titulo: "Disciplina",
              descripcion:
                "Completar 20 objetivos",
              conseguido:
                objetivosCompletados >= 20,
            },
          ].map((logro) => (
            <div
              key={logro.titulo}
              style={{
                textAlign: "center",
                border: logro.conseguido
                  ? "1px solid " + dorado
                  : "1px solid #e5e7eb",
                background: logro.conseguido
                  ? "#fcf7ed"
                  : "#f8f9fa",
                borderRadius: 13,
                padding: 18,
              }}
            >
              <Trophy
                size={33}
                color={
                  logro.conseguido
                    ? dorado
                    : "#b8bec5"
                }
              />

              <h4 style={{ margin: "10px 0" }}>
                {logro.titulo}
              </h4>

              <p
                style={{
                  fontSize: 12,
                  color: "#718096",
                }}
              >
                {logro.descripcion}
              </p>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 5,
                  color: logro.conseguido
                    ? verde
                    : "#718096",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {logro.conseguido && (
                  <CheckCircle2 size={15} />
                )}

                {logro.conseguido
                  ? "Conseguido"
                  : "Por conseguir"}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          background: azul,
          color: "#e5c997",
          padding: 32,
          borderRadius: 16,
          textAlign: "center",
          border: "1px solid " + dorado,
        }}
      >
        <Heart
          size={35}
          color="#e5c997"
        />

        <h2>
          Estoy orgullosa de ti
        </h2>

        <p
          style={{
            lineHeight: 1.8,
            maxWidth: 580,
            margin: "15px auto",
          }}
        >
          No olvides mirar atrás de vez
          en cuando, para recordar todo
          lo que has conseguido.
          Cada esfuerzo, cada error y cada
          pequeño avance forman parte
          del camino hacia tu sueño.
        </p>

        <p>
          Confía en ti tanto como
          yo confío en ti.
        </p>

        <h3>
          Tu sueño, tu esfuerzo, tu plaza.
        </h3>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 25,
            marginBottom: 0,
          }}
        >
          Carol Glez.
        </p>
      </div>

      <small
        style={{
          textAlign: "center",
          color: "#718096",
          lineHeight: 1.6,
        }}
      >
        Las estadísticas se calculan a partir
        de los datos guardados en este navegador.
        No representan una calificación oficial
        de la oposición.
      </small>

    </div>
  );
}
