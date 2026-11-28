
"use client";

import { useState, useRef } from "react";

import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ClipboardCheck,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  Target,
  Heart,
  Cloud,
} from "lucide-react";

import {
  useSincronizacionMelilla,
  type DatosMelilla,
} from "./SincronizacionMelilla";

import {
  MotivacionObjetivo,
} from "./MotivacionLucia";

type Simulacro = {
  id: string;
  fecha: string;
  total: number;
  aciertos: number;
  fallos: number;
  blancas: number;
  nota: number;
  tiempoEmpleado: number;
  preguntas?: {
    calle: string;
    respuesta: string;
    correcta: boolean;
  }[];
};

type Objetivo = {
  id: string;
  fecha: string;
  texto: string;
  completado: boolean;
};

const azul = "#142b40";
const dorado = "#b4955d";
const verde = "#26945b";
const rojo = "#d65353";

const boton = {
  background: azul,
  color: "#ffffff",
  border: "1px solid " + dorado,
  borderRadius: 10,
  padding: "12px 16px",
  cursor: "pointer",
  fontWeight: 700,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
} as const;

const botonEliminar = {
  ...boton,
  background: "#fff1f1",
  color: rojo,
  border: "1px solid " + rojo,
  padding: "10px 15px",
} as const;

const panel = {
  border: "1px solid " + dorado,
  borderRadius: 14,
  padding: 20,
};

const campo = {
  width: "100%",
  padding: 13,
  fontSize: 16,
  borderRadius: 10,
  border: "1px solid " + dorado,
  boxSizing: "border-box",
} as const;

function fechaLocal(fecha: Date) {
  return (
    fecha.getFullYear() +
    "-" +
    String(fecha.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(fecha.getDate()).padStart(2, "0")
  );
}

function formatoTiempo(segundos: number) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor(
    (segundos % 3600) / 60
  );
  const resto = segundos % 60;

  if (horas > 0) {
    return horas + " h " + minutos + " min";
  }

  return minutos + " min " + resto + " s";
}

function capitalizar(texto: string) {
  return (
    texto.charAt(0).toUpperCase() +
    texto.slice(1)
  );
}

function punto(color: string) {
  return {
    display: "inline-block",
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: color,
  };
}

function actualizarRepasos(
  datos: DatosMelilla,
  simulacros: Simulacro[]
): DatosMelilla {
  const errores = new Map<string, string>();

  for (const simulacro of simulacros) {
    for (const pregunta of simulacro.preguntas || []) {
      if (!pregunta.correcta && pregunta.calle) {
        const anterior = errores.get(
          pregunta.calle
        );

        if (
          !anterior ||
          new Date(simulacro.fecha).getTime() >
            new Date(anterior).getTime()
        ) {
          errores.set(
            pregunta.calle,
            simulacro.fecha
          );
        }
      }
    }
  }

  const repasos = Object.fromEntries(
    Object.entries(datos.repasos).map(
      ([calle, repaso]) => [
        calle,
        { ...repaso },
      ]
    )
  );

  const excluidas = {
    ...datos.excluidas,
  };

  for (const calle of Object.keys(repasos)) {
    const ultimoError = errores.get(calle);

    if (!ultimoError) {
      delete repasos[calle];
      continue;
    }

    if (
      repasos[calle].ultimoError !== ultimoError
    ) {
      if (
        new Date(
          repasos[calle].ultimoError
        ).getTime() >
        new Date(ultimoError).getTime()
      ) {
        repasos[calle].ultimoError = ultimoError;
      } else {
        delete repasos[calle];
      }
    }
  }

  for (const calle of Object.keys(excluidas)) {
    if (!errores.has(calle)) {
      delete excluidas[calle];
    }
  }

  return {
    ...datos,
    simulacros,
    repasos,
    excluidas,
  };
}

export default function CalendarioMelilla() {
  const {
    datos,
    guardar,
    estado: estadoNube,
    mensaje: mensajeNube,
  } = useSincronizacionMelilla();

  const simulacros =
    datos.simulacros as Simulacro[];

  const objetivos =
    datos.calendario as Objetivo[];

  const [mes, setMes] = useState(
    () =>
      new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
      )
  );

  const [seleccionado, setSeleccionado] =
    useState(() => fechaLocal(new Date()));

  const [nuevoObjetivo, setNuevoObjetivo] =
    useState("");

  const [editando, setEditando] =
    useState<string | null>(null);

  const [textoEditado, setTextoEditado] =
    useState("");

  const [mensaje, setMensaje] = useState("");
  const [exito, setExito] = useState("");

  const [ocupado, setOcupado] =
    useState(false);

  const [objetivoCelebrado, setObjetivoCelebrado] =
    useState<string | null>(null);

  const [numeroCelebracion, setNumeroCelebracion] =
    useState(0);

  const ocupadoRef = useRef(false);

  const bloqueado =
    ocupado ||
    estadoNube !== "sincronizado";

  async function guardarCambios(
    nuevosDatos: DatosMelilla,
    mensajeExito: string
  ): Promise<boolean> {
    if (
      ocupadoRef.current ||
      estadoNube !== "sincronizado"
    ) {
      return false;
    }

    ocupadoRef.current = true;

    setOcupado(true);
    setMensaje("");
    setExito("");
    setObjetivoCelebrado(null);

    try {
      const correcto = await guardar(
        nuevosDatos
      );

      if (!correcto) {
        setMensaje(
          "No se han guardado los cambios. " +
          "Comprueba el aviso de sincronización " +
          "y actualiza tu progreso antes de volver a intentarlo."
        );

        return false;
      }

      setExito(mensajeExito);

      return true;
    } catch {
      setMensaje(
        "No se han podido guardar los cambios en la nube."
      );

      return false;
    } finally {
      ocupadoRef.current = false;
      setOcupado(false);
    }
  }

  async function borrarSimulacro(id: string) {
    if (bloqueado) return;

    if (
      !simulacros.some(
        (simulacro) => simulacro.id === id
      )
    ) {
      return;
    }

    const confirmar = window.confirm(
      "¿Quieres eliminar este simulacro?\n\n" +
      "Desaparecerá del calendario, del historial " +
      "y de las estadísticas de evolución.\n\n" +
      "Esta acción no se puede deshacer."
    );

    if (!confirmar) return;

    const actualizados = simulacros.filter(
      (simulacro) => simulacro.id !== id
    );

    const nuevosDatos = actualizarRepasos(
      datos,
      actualizados
    );

    await guardarCambios(
      nuevosDatos,
      "Simulacro eliminado correctamente. " +
      "Se han actualizado tus resultados."
    );
  }

  async function guardarObjetivos(
    lista: Objetivo[],
    mensajeExito: string
  ) {
    return guardarCambios(
      {
        ...datos,
        calendario: lista,
      },
      mensajeExito
    );
  }

  async function agregarObjetivo() {
    if (bloqueado) return;

    const texto = nuevoObjetivo.trim();

    if (!texto) return;

    const objetivo: Objetivo = {
      id: crypto.randomUUID(),
      fecha: seleccionado,
      texto,
      completado: false,
    };

    const correcto = await guardarObjetivos(
      [...objetivos, objetivo],
      "Objetivo añadido correctamente."
    );

    if (correcto) {
      setNuevoObjetivo("");
    }
  }

  async function cambiarEstado(id: string) {
    if (bloqueado) return;

    const objetivo = objetivos.find(
      (item) => item.id === id
    );

    if (!objetivo) return;

    const nuevoEstado = !objetivo.completado;

    const correcto = await guardarObjetivos(
      objetivos.map((item) =>
        item.id === id
          ? {
              ...item,
              completado: nuevoEstado,
            }
          : item
      ),
      nuevoEstado
        ? "¡Objetivo completado!"
        : "Objetivo marcado como pendiente."
    );

    if (correcto && nuevoEstado) {
      setObjetivoCelebrado(id);

      setNumeroCelebracion(
        (anterior) => anterior + 1
      );
    } else {
      setObjetivoCelebrado(null);
    }
  }

  async function eliminarObjetivo(id: string) {
    if (bloqueado) return;

    if (
      !window.confirm(
        "¿Quieres eliminar este objetivo de estudio?"
      )
    ) {
      return;
    }

    const correcto = await guardarObjetivos(
      objetivos.filter(
        (objetivo) => objetivo.id !== id
      ),
      "Objetivo eliminado correctamente."
    );

    if (correcto && editando === id) {
      setEditando(null);
      setTextoEditado("");
    }
  }

  function iniciarEdicion(objetivo: Objetivo) {
    if (bloqueado) return;

    setEditando(objetivo.id);
    setTextoEditado(objetivo.texto);
  }

  async function guardarEdicion(id: string) {
    if (bloqueado) return;

    const texto = textoEditado.trim();

    if (!texto) return;

    const correcto = await guardarObjetivos(
      objetivos.map((objetivo) =>
        objetivo.id === id
          ? {
              ...objetivo,
              texto,
            }
          : objetivo
      ),
      "Objetivo actualizado correctamente."
    );

    if (correcto) {
      setEditando(null);
      setTextoEditado("");
    }
  }

  function seleccionarDia(fecha: string) {
    if (ocupado) return;

    setSeleccionado(fecha);
    setEditando(null);
    setNuevoObjetivo("");
    setMensaje("");
    setExito("");
    setObjetivoCelebrado(null);
  }

  function cambiarMes(direccion: number) {
    if (ocupado) return;

    const nuevoMes = new Date(
      mes.getFullYear(),
      mes.getMonth() + direccion,
      1
    );

    setMes(nuevoMes);

    seleccionarDia(
      fechaLocal(nuevoMes)
    );
  }

  function irHoy() {
    if (ocupado) return;

    const hoy = new Date();

    setMes(
      new Date(
        hoy.getFullYear(),
        hoy.getMonth(),
        1
      )
    );

    seleccionarDia(fechaLocal(hoy));
  }

  const anio = mes.getFullYear();
  const numeroMes = mes.getMonth();

  const primerDia = new Date(
    anio,
    numeroMes,
    1
  );

  const diasMes = new Date(
    anio,
    numeroMes + 1,
    0
  ).getDate();

  const desplazamiento =
    (primerDia.getDay() + 6) % 7;

  const celdas = Array.from(
    {
      length:
        Math.ceil(
          (desplazamiento + diasMes) / 7
        ) * 7,
    },
    (_, i) => {
      const dia = i - desplazamiento + 1;

      return dia >= 1 && dia <= diasMes
        ? dia
        : null;
    }
  );

  const nombreMes = capitalizar(
    mes.toLocaleDateString("es-ES", {
      month: "long",
      year: "numeric",
    })
  );

  const hoy = fechaLocal(new Date());

  const claveMes =
    anio +
    "-" +
    String(numeroMes + 1).padStart(2, "0");

  const simulacrosMes = simulacros.filter(
    (simulacro) =>
      fechaLocal(
        new Date(simulacro.fecha)
      ).startsWith(claveMes)
  );

  const objetivosMes = objetivos.filter(
    (objetivo) =>
      objetivo.fecha.startsWith(claveMes)
  );

  const completadosMes = objetivosMes.filter(
    (objetivo) => objetivo.completado
  ).length;

  const pendientesMes =
    objetivosMes.length - completadosMes;

  const preguntasMes = simulacrosMes.reduce(
    (total, simulacro) =>
      total + simulacro.total,
    0
  );

  const tiempoMes = simulacrosMes.reduce(
    (total, simulacro) =>
      total + simulacro.tiempoEmpleado,
    0
  );

  const mediaMes = simulacrosMes.length
    ? simulacrosMes.reduce(
        (total, simulacro) =>
          total + simulacro.nota,
        0
      ) / simulacrosMes.length
    : 0;

  const diasEstudiados = new Set(
    simulacrosMes.map(
      (simulacro) =>
        fechaLocal(new Date(simulacro.fecha))
    )
  ).size;

  const simulacrosDia = simulacros
    .filter(
      (simulacro) =>
        fechaLocal(
          new Date(simulacro.fecha)
        ) === seleccionado
    )
    .sort(
      (a, b) =>
        new Date(b.fecha).getTime() -
        new Date(a.fecha).getTime()
    );

  const objetivosDia = objetivos.filter(
    (objetivo) =>
      objetivo.fecha === seleccionado
  );

  const nombreDia = capitalizar(
    new Date(
      seleccionado + "T12:00:00"
    ).toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  );

  const porcentajeObjetivos =
    objetivosMes.length
      ? (
          completadosMes /
          objetivosMes.length
        ) * 100
      : 0;

  return (
    <div style={{ display: "grid", gap: 22 }}>

      <div>
        <h2>Mi calendario</h2>

        <p>
          Organiza tu estudio, registra tus avances
          y sigue trabajando por tu objetivo.
        </p>
      </div>

      <div
        style={{
          background: azul,
          color: "#ffffff",
          borderRadius: 16,
          padding: 25,
          textAlign: "center",
        }}
      >
        <CalendarDays
          size={36}
          color="#e5c997"
        />

        <h2 style={{ color: "#e5c997" }}>
          Cada día cuenta
        </h2>

        <p>
          La constancia de hoy será
          la recompensa de mañana.
        </p>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: 14,
          borderRadius: 12,
          background:
            estadoNube === "error"
              ? "#fff1f1"
              : "#f5eddc",
          color:
            estadoNube === "error"
              ? rojo
              : azul,
          border: "1px solid " + dorado,
          fontSize: 13,
        }}
      >
        <Cloud size={23} />

        <span>
          {estadoNube === "sincronizado"
            ? "Tu calendario está conectado a tu cuenta personal."
            : mensajeNube}
        </span>
      </div>

      {mensaje && (
        <div
          role="alert"
          style={{
            color: rojo,
            background: "#fff1f1",
            border: "1px solid #e8b5b5",
            borderRadius: 10,
            padding: 15,
            fontWeight: 700,
          }}
        >
          {mensaje}
        </div>
      )}

      {exito && (
        <div
          role="status"
          style={{
            color: verde,
            background: "#e5f5eb",
            border: "1px solid #a9d8b7",
            borderRadius: 10,
            padding: 15,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <CheckCircle2
            size={22}
            style={{ flexShrink: 0 }}
          />

          {exito}
        </div>
      )}

      {ocupado && (
        <p style={{ color: dorado }}>
          Guardando cambios en la nube...
        </p>
      )}

      <div style={panel}>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 20,
          }}
        >
          <button
            onClick={() => cambiarMes(-1)}
            disabled={ocupado}
            style={{
              ...boton,
              padding: 10,
            }}
            aria-label="Mes anterior"
          >
            <ChevronLeft size={20} />
          </button>

          <h3
            style={{
              margin: 0,
              textAlign: "center",
            }}
          >
            {nombreMes}
          </h3>

          <button
            onClick={() => cambiarMes(1)}
            disabled={ocupado}
            style={{
              ...boton,
              padding: 10,
            }}
            aria-label="Mes siguiente"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <button
          onClick={irHoy}
          disabled={ocupado}
          style={{
            ...boton,
            background: dorado,
            marginBottom: 18,
          }}
        >
          Volver a hoy
        </button>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(7, minmax(0, 1fr))",
            gap: 4,
          }}
        >
          {[
            "L", "M", "X", "J", "V", "S", "D",
          ].map((dia) => (
            <div
              key={dia}
              style={{
                textAlign: "center",
                padding: "8px 0",
                color: dorado,
                fontWeight: 700,
              }}
            >
              {dia}
            </div>
          ))}

          {celdas.map((dia, i) => {
            if (dia === null) {
              return <div key={"vacio-" + i} />;
            }

            const fecha = fechaLocal(
              new Date(anio, numeroMes, dia)
            );

            const esHoy = fecha === hoy;

            const activo =
              fecha === seleccionado;

            const examenes = simulacros.filter(
              (simulacro) =>
                fechaLocal(
                  new Date(simulacro.fecha)
                ) === fecha
            );

            const tareas = objetivos.filter(
              (objetivo) =>
                objetivo.fecha === fecha
            );

            const tienePendientes = tareas.some(
              (objetivo) =>
                !objetivo.completado
            );

            const todasCompletadas =
              tareas.length > 0 &&
              tareas.every(
                (objetivo) =>
                  objetivo.completado
              );

            return (
              <button
                key={fecha}
                disabled={ocupado}
                onClick={() =>
                  seleccionarDia(fecha)
                }
                aria-label={
                  fecha +
                  ", " +
                  examenes.length +
                  " simulacros, " +
                  tareas.length +
                  " objetivos"
                }
                aria-pressed={activo}
                style={{
                  minHeight: 65,
                  padding: "8px 2px",
                  borderRadius: 9,
                  border: esHoy
                    ? "2px solid " + dorado
                    : "1px solid #e5e7eb",
                  background: activo
                    ? azul
                    : examenes.length
                    ? "#e5f5eb"
                    : "#f8f8f8",
                  color: activo
                    ? "#ffffff"
                    : azul,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                }}
              >
                <span>{dia}</span>

                <div
                  style={{
                    display: "flex",
                    gap: 4,
                    minHeight: 8,
                  }}
                >
                  {examenes.length > 0 && (
                    <span style={punto(verde)} />
                  )}

                  {tienePendientes && (
                    <span style={punto(dorado)} />
                  )}

                  {todasCompletadas && (
                    <span style={punto("#6295cf")} />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 15,
            marginTop: 20,
            fontSize: 12,
          }}
        >
          {[
            {
              color: verde,
              texto: "Simulacro realizado",
            },
            {
              color: dorado,
              texto: "Objetivos pendientes",
            },
            {
              color: "#6295cf",
              texto: "Objetivos completados",
            },
          ].map((item) => (
            <div
              key={item.texto}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span style={punto(item.color)} />

              {item.texto}
            </div>
          ))}
        </div>
      </div>

      <div style={panel}>

        <h2>{nombreDia}</h2>

        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ClipboardCheck
            size={22}
            color={dorado}
          />

          Simulacros realizados
        </h3>

        {!simulacrosDia.length && (
          <p style={{ color: "#718096" }}>
            No hay simulacros registrados
            para este día.
          </p>
        )}

        {simulacrosDia.map((simulacro) => (
          <div
            key={simulacro.id}
            style={{
              border: "1px solid " + dorado,
              borderRadius: 12,
              padding: 16,
              marginBottom: 12,
              background: "#f8f9fa",
              color: azul,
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
                <strong>
                  Simulacro de callejero
                </strong>

                <p style={{ fontSize: 13 }}>
                  {new Date(
                    simulacro.fecha
                  ).toLocaleTimeString("es-ES", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <div
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color:
                    simulacro.nota >= 5
                      ? verde
                      : rojo,
                }}
              >
                {simulacro.nota.toLocaleString(
                  "es-ES",
                  {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }
                )}

                <small
                  style={{
                    fontSize: 13,
                    color: "#718096",
                  }}
                >
                  /10
                </small>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(85px, 1fr))",
                gap: 8,
                textAlign: "center",
              }}
            >
              {[
                {
                  texto: "Preguntas",
                  valor: simulacro.total,
                  color: azul,
                },
                {
                  texto: "Aciertos",
                  valor: simulacro.aciertos,
                  color: verde,
                },
                {
                  texto: "Errores",
                  valor: simulacro.fallos,
                  color: rojo,
                },
                {
                  texto: "En blanco",
                  valor: simulacro.blancas,
                  color: dorado,
                },
              ].map((dato) => (
                <div
                  key={dato.texto}
                  style={{
                    background: "#ffffff",
                    padding: 10,
                    borderRadius: 8,
                  }}
                >
                  <small>{dato.texto}</small>

                  <div
                    style={{
                      fontSize: 23,
                      fontWeight: 700,
                      color: dato.color,
                    }}
                  >
                    {dato.valor}
                  </div>
                </div>
              ))}
            </div>

            <p
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                fontSize: 14,
              }}
            >
              <Clock size={17} />

              Tiempo empleado:{" "}

              {formatoTiempo(
                simulacro.tiempoEmpleado
              )}
            </p>

            <div
              style={{
                borderTop: "1px solid #e5e7eb",
                paddingTop: 13,
                marginTop: 13,
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <button
                type="button"
                disabled={bloqueado}
                onClick={() =>
                  void borrarSimulacro(simulacro.id)
                }
                style={{
                  ...botonEliminar,
                  opacity: bloqueado ? 0.5 : 1,
                }}
                aria-label="Eliminar simulacro"
              >
                <Trash2 size={18} />

                Eliminar simulacro
              </button>
            </div>
          </div>
        ))}

        <hr
          style={{
            border: 0,
            borderTop: "1px solid #e5e7eb",
            margin: "25px 0",
          }}
        />

        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Target
            size={22}
            color={dorado}
          />

          Objetivos de estudio
        </h3>

        {!objetivosDia.length && (
          <p style={{ color: "#718096" }}>
            Todavía no tienes objetivos
            para este día.
          </p>
        )}

        {objetivosDia.map((objetivo) => (
          <div
            key={objetivo.id}
            style={{
              padding: 15,
              borderRadius: 12,
              border: "1px solid " + dorado,
              marginBottom: 10,
              background: objetivo.completado
                ? "#e5f5eb"
                : "#f8f9fa",
              color: azul,
            }}
          >
            {editando === objetivo.id ? (
              <div
                style={{
                  display: "grid",
                  gap: 10,
                }}
              >
                <input
                  value={textoEditado}
                  disabled={ocupado}
                  onChange={(e) =>
                    setTextoEditado(
                      e.target.value
                    )
                  }
                  style={campo}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      void guardarEdicion(
                        objetivo.id
                      );
                    }
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <button
                    disabled={
                      bloqueado ||
                      !textoEditado.trim()
                    }
                    onClick={() =>
                      void guardarEdicion(
                        objetivo.id
                      )
                    }
                    style={boton}
                  >
                    Guardar
                  </button>

                  <button
                    disabled={ocupado}
                    onClick={() =>
                      setEditando(null)
                    }
                    style={{
                      ...boton,
                      background: "#718096",
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <input
                  type="checkbox"
                  checked={objetivo.completado}
                  disabled={bloqueado}
                  onChange={() =>
                    void cambiarEstado(
                      objetivo.id
                    )
                  }
                  aria-label={
                    "Completar " +
                    objetivo.texto
                  }
                  style={{
                    width: 21,
                    height: 21,
                    accentColor: verde,
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                />

                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    overflowWrap: "anywhere",
                    textDecoration:
                      objetivo.completado
                        ? "line-through"
                        : "none",
                    color:
                      objetivo.completado
                        ? verde
                        : azul,
                  }}
                >
                  {objetivo.texto}
                </div>

                <button
                  disabled={bloqueado}
                  onClick={() =>
                    iniciarEdicion(objetivo)
                  }
                  aria-label="Editar objetivo"
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: dorado,
                    padding: 5,
                  }}
                >
                  <Pencil size={18} />
                </button>

                <button
                  disabled={bloqueado}
                  onClick={() =>
                    void eliminarObjetivo(
                      objetivo.id
                    )
                  }
                  aria-label="Eliminar objetivo"
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: rojo,
                    padding: 5,
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            )}

            {/* MENSAJE PERSONAL AL COMPLETAR OBJETIVO */}

            {objetivoCelebrado === objetivo.id &&
              objetivo.completado && (
                <MotivacionObjetivo
                  key={
                    objetivo.id +
                    "-" +
                    numeroCelebracion
                  }
                  completado={true}
                />
              )}

          </div>
        ))}

        <div
          style={{
            display: "grid",
            gap: 10,
            marginTop: 20,
          }}
        >
          <input
            type="text"
            value={nuevoObjetivo}
            disabled={ocupado}
            placeholder="Ej.: Repasar las calles del centro"
            onChange={(e) =>
              setNuevoObjetivo(
                e.target.value
              )
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                void agregarObjetivo();
              }
            }}
            style={campo}
          />

          <button
            onClick={() => void agregarObjetivo()}
            disabled={
              bloqueado ||
              !nuevoObjetivo.trim()
            }
            style={{
              ...boton,
              opacity:
                bloqueado ||
                !nuevoObjetivo.trim()
                  ? 0.5
                  : 1,
            }}
          >
            <Plus size={19} />

            Añadir objetivo de estudio
          </button>
        </div>
      </div>

      <div style={panel}>

        <h2>Resumen mensual</h2>

        <p style={{ color: dorado }}>
          {nombreMes}
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(125px, 1fr))",
            gap: 12,
          }}
        >
          {[
            {
              titulo: "Simulacros",
              valor: simulacrosMes.length,
              color: azul,
            },
            {
              titulo: "Días con simulacros",
              valor: diasEstudiados,
              color: azul,
            },
            {
              titulo: "Preguntas realizadas",
              valor: preguntasMes,
              color: azul,
            },
            {
              titulo: "Nota media",
              valor: simulacrosMes.length
                ? mediaMes.toLocaleString(
                    "es-ES",
                    {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }
                  )
                : "—",
              color: verde,
            },
            {
              titulo: "Tiempo en simulacros",
              valor: formatoTiempo(tiempoMes),
              color: azul,
            },
            {
              titulo: "Objetivos completados",
              valor: completadosMes,
              color: verde,
            },
            {
              titulo: "Objetivos pendientes",
              valor: pendientesMes,
              color: dorado,
            },
          ].map((dato) => (
            <div
              key={dato.titulo}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: 15,
                textAlign: "center",
              }}
            >
              <small>{dato.titulo}</small>

              <div
                style={{
                  color: dato.color,
                  fontSize: 24,
                  fontWeight: 800,
                  marginTop: 8,
                }}
              >
                {dato.valor}
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 25 }}>

          <h3
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <CheckCircle2
              color={verde}
              size={22}
            />

            Cumplimiento de objetivos
          </h3>

          <p>
            {completadosMes} de{" "}
            {objetivosMes.length} objetivos
            completados.
          </p>

          <div
            style={{
              background: "#e5e7eb",
              height: 14,
              borderRadius: 10,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: verde,
                height: "100%",
                width:
                  porcentajeObjetivos + "%",
                transition: "width 0.3s",
              }}
            />
          </div>

          <p
            style={{
              textAlign: "right",
              fontWeight: 700,
              color: verde,
            }}
          >
            {Math.round(porcentajeObjetivos)}%
          </p>
        </div>
      </div>

      <div
        style={{
          background: azul,
          color: "#e5c997",
          padding: 28,
          borderRadius: 16,
          textAlign: "center",
        }}
      >
        <Heart size={28} color="#e5c997" />

        <h3>
          Un día menos para conseguir tu sueño.
        </h3>

        <p>
          Cada hora de estudio, cada calle aprendida
          y cada pequeño avance te acercan
          a la plaza por la que tanto luchas.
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

      <small style={{ textAlign: "center" }}>
        Tus objetivos y simulacros se guardan
        en tu cuenta personal cuando se confirma
        la sincronización con la nube.
      </small>

    </div>
  );
}
