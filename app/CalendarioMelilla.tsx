
"use client";

import { useEffect, useState } from "react";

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
} from "lucide-react";

import {
  eliminarSimulacro,
  obtenerSimulacros,
} from "./gestionDatos";

type Simulacro = {
  id: string;
  fecha: string;
  total: number;
  aciertos: number;
  fallos: number;
  blancas: number;
  nota: number;
  tiempoEmpleado: number;
};

type Objetivo = {
  id: string;
  fecha: string;
  texto: string;
  completado: boolean;
};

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
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = segundos % 60;

  if (horas > 0) {
    return horas + " h " + minutos + " min";
  }

  return minutos + " min " + resto + " s";
}

function capitalizar(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function CalendarioMelilla() {
  const [mes, setMes] = useState(
    () =>
      new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
      )
  );

  const [seleccionado, setSeleccionado] = useState(
    () => fechaLocal(new Date())
  );

  const [simulacros, setSimulacros] =
    useState<Simulacro[]>([]);

  const [objetivos, setObjetivos] =
    useState<Objetivo[]>([]);

  const [nuevoObjetivo, setNuevoObjetivo] =
    useState("");

  const [editando, setEditando] =
    useState<string | null>(null);

  const [textoEditado, setTextoEditado] =
    useState("");

  const [mensaje, setMensaje] = useState("");
  const [exito, setExito] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    function cargarDatos() {
      try {
        const historial = obtenerSimulacros();

        const objetivosGuardados = JSON.parse(
          localStorage.getItem("melilla-calendario") ||
            "[]"
        );

        setSimulacros(
          Array.isArray(historial) ? historial : []
        );

        setObjetivos(
          Array.isArray(objetivosGuardados)
            ? objetivosGuardados
            : []
        );
      } catch {
        setMensaje(
          "No se pudieron cargar los datos del calendario."
        );
      } finally {
        setCargando(false);
      }
    }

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
        setSimulacros(obtenerSimulacros());

        setExito(
          "Simulacro eliminado correctamente. Se han actualizado tus resultados."
        );
      }
    } catch {
      setMensaje(
        "No se ha podido completar la eliminación. Revisa los datos guardados."
      );
    }
  }

  function guardarObjetivos(lista: Objetivo[]) {
    try {
      localStorage.setItem(
        "melilla-calendario",
        JSON.stringify(lista)
      );

      setObjetivos(lista);
      setMensaje("");
      setExito("");

      window.dispatchEvent(
        new Event("melilla-datos-actualizados")
      );

      return true;
    } catch {
      setMensaje(
        "No se han podido guardar los cambios."
      );

      return false;
    }
  }

  function agregarObjetivo() {
    const texto = nuevoObjetivo.trim();

    if (!texto) return;

    const objetivo: Objetivo = {
      id:
        Date.now().toString() +
        "-" +
        Math.random().toString(36).slice(2),
      fecha: seleccionado,
      texto,
      completado: false,
    };

    if (
      guardarObjetivos([
        ...objetivos,
        objetivo,
      ])
    ) {
      setNuevoObjetivo("");
      setExito("Objetivo añadido correctamente.");
    }
  }

  function cambiarEstado(id: string) {
    guardarObjetivos(
      objetivos.map((objetivo) =>
        objetivo.id === id
          ? {
              ...objetivo,
              completado: !objetivo.completado,
            }
          : objetivo
      )
    );
  }

  function eliminarObjetivo(id: string) {
    if (
      !window.confirm(
        "¿Quieres eliminar este objetivo de estudio?"
      )
    ) {
      return;
    }

    if (
      guardarObjetivos(
        objetivos.filter(
          (objetivo) => objetivo.id !== id
        )
      )
    ) {
      setExito("Objetivo eliminado correctamente.");
    }
  }

  function iniciarEdicion(objetivo: Objetivo) {
    setEditando(objetivo.id);
    setTextoEditado(objetivo.texto);
  }

  function guardarEdicion(id: string) {
    const texto = textoEditado.trim();

    if (!texto) return;

    if (
      guardarObjetivos(
        objetivos.map((objetivo) =>
          objetivo.id === id
            ? {
                ...objetivo,
                texto,
              }
            : objetivo
        )
      )
    ) {
      setEditando(null);
      setTextoEditado("");
      setExito("Objetivo actualizado correctamente.");
    }
  }

  function seleccionarDia(fecha: string) {
    setSeleccionado(fecha);
    setEditando(null);
    setNuevoObjetivo("");
    setMensaje("");
    setExito("");
  }

  function cambiarMes(direccion: number) {
    const nuevoMes = new Date(
      mes.getFullYear(),
      mes.getMonth() + direccion,
      1
    );

    setMes(nuevoMes);
    seleccionarDia(fechaLocal(nuevoMes));
  }

  function irHoy() {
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

  const boton = {
    background: "#142b40",
    color: "#ffffff",
    border: "1px solid #b4955d",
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
    color: "#d65353",
    border: "1px solid #d65353",
    padding: "10px 15px",
  } as const;

  const panel = {
    border: "1px solid #b4955d",
    borderRadius: 14,
    padding: 20,
  };

  const campo = {
    width: "100%",
    padding: 13,
    fontSize: 16,
    borderRadius: 10,
    border: "1px solid #b4955d",
    boxSizing: "border-box",
  } as const;

  if (cargando) {
    return <p>Preparando tu calendario...</p>;
  }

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
          background: "#142b40",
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

      {mensaje && (
        <div
          role="alert"
          style={{
            color: "#d65353",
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
            color: "#26945b",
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
          style={{
            ...boton,
            background: "#b4955d",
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
                color: "#b4955d",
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
                    ? "2px solid #b4955d"
                    : "1px solid #e5e7eb",
                  background: activo
                    ? "#142b40"
                    : examenes.length
                    ? "#e5f5eb"
                    : "#f8f8f8",
                  color: activo
                    ? "#ffffff"
                    : "#142b40",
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
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: "#26945b",
                      }}
                    />
                  )}

                  {tienePendientes && (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: "#b4955d",
                      }}
                    />
                  )}

                  {todasCompletadas && (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: "#6295cf",
                      }}
                    />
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
              color: "#26945b",
              texto: "Simulacro realizado",
            },
            {
              color: "#b4955d",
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
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  background: item.color,
                }}
              />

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
            color="#b4955d"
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
              border: "1px solid #b4955d",
              borderRadius: 12,
              padding: 16,
              marginBottom: 12,
              background: "#f8f9fa",
              color: "#142b40",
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
                      ? "#26945b"
                      : "#d65353",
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
                  color: "#142b40",
                },
                {
                  texto: "Aciertos",
                  valor: simulacro.aciertos,
                  color: "#26945b",
                },
                {
                  texto: "Errores",
                  valor: simulacro.fallos,
                  color: "#d65353",
                },
                {
                  texto: "En blanco",
                  valor: simulacro.blancas,
                  color: "#b4955d",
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
                onClick={() =>
                  borrarSimulacro(simulacro.id)
                }
                style={botonEliminar}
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
            color="#b4955d"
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
              border: "1px solid #b4955d",
              marginBottom: 10,
              background: objetivo.completado
                ? "#e5f5eb"
                : "#f8f9fa",
              color: "#142b40",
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
                  onChange={(e) =>
                    setTextoEditado(
                      e.target.value
                    )
                  }
                  style={campo}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      guardarEdicion(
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
                    onClick={() =>
                      guardarEdicion(
                        objetivo.id
                      )
                    }
                    style={boton}
                  >
                    Guardar
                  </button>

                  <button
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
                  checked={
                    objetivo.completado
                  }
                  onChange={() =>
                    cambiarEstado(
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
                    accentColor: "#26945b",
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
                        ? "#26945b"
                        : "#142b40",
                  }}
                >
                  {objetivo.texto}
                </div>

                <button
                  onClick={() =>
                    iniciarEdicion(objetivo)
                  }
                  aria-label="Editar objetivo"
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "#b4955d",
                    padding: 5,
                  }}
                >
                  <Pencil size={18} />
                </button>

                <button
                  onClick={() =>
                    eliminarObjetivo(
                      objetivo.id
                    )
                  }
                  aria-label="Eliminar objetivo"
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "#d65353",
                    padding: 5,
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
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
            placeholder="Ej.: Repasar las calles del centro"
            onChange={(e) =>
              setNuevoObjetivo(
                e.target.value
              )
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                agregarObjetivo();
              }
            }}
            style={campo}
          />

          <button
            onClick={agregarObjetivo}
            disabled={!nuevoObjetivo.trim()}
            style={{
              ...boton,
              opacity: nuevoObjetivo.trim()
                ? 1
                : 0.5,
            }}
          >
            <Plus size={19} />

            Añadir objetivo de estudio
          </button>
        </div>

      </div>

      <div style={panel}>

        <h2>Resumen mensual</h2>

        <p style={{ color: "#b4955d" }}>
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
              color: "#142b40",
            },
            {
              titulo: "Días con simulacros",
              valor: diasEstudiados,
              color: "#142b40",
            },
            {
              titulo: "Preguntas realizadas",
              valor: preguntasMes,
              color: "#142b40",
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
              color: "#26945b",
            },
            {
              titulo: "Tiempo en simulacros",
              valor: formatoTiempo(tiempoMes),
              color: "#142b40",
            },
            {
              titulo: "Objetivos completados",
              valor: completadosMes,
              color: "#26945b",
            },
            {
              titulo: "Objetivos pendientes",
              valor: pendientesMes,
              color: "#b4955d",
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
              color="#26945b"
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
                background: "#26945b",
                height: "100%",
                width:
                  (objetivosMes.length
                    ? (
                        completadosMes /
                        objetivosMes.length
                      ) * 100
                    : 0) + "%",
                transition: "width 0.3s",
              }}
            />
          </div>

          <p
            style={{
              textAlign: "right",
              fontWeight: 700,
              color: "#26945b",
            }}
          >
            {objetivosMes.length
              ? Math.round(
                  (
                    completadosMes /
                    objetivosMes.length
                  ) * 100
                )
              : 0}
            %
          </p>

        </div>

      </div>

      <div
        style={{
          background: "#142b40",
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
        en este dispositivo.
      </small>

    </div>
  );
}
