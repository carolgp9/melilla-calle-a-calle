
"use client";

import { useEffect, useState } from "react";

import {
  MapContainer,
  Polyline,
  useMap,
} from "react-leaflet";

import {
  Trash2,
  RotateCcw,
  CheckCircle2,
  MapPin,
  Heart,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { cargarCalles, type Calle } from "./calles";
import MapaBase from "./MapaBase";

import {
  obtenerSimulacros,
  obtenerRepasos,
  obtenerCallesExcluidas,
  eliminarCalleRepaso,
  reiniciarCalle,
} from "./gestionDatos";

type ErrorCalle = {
  nombre: string;
  fallos: number;
  ultimaRespuesta: string;
  ultimoError: string;
};

type Progreso = Record<
  string,
  {
    aciertos: number;
    fecha: string;
    ultimoError: string;
  }
>;

type Filtro =
  | "pendientes"
  | "dominadas"
  | "excluidas"
  | "todas";

const azul = "#142b40";
const dorado = "#b4955d";
const verde = "#26945b";
const rojo = "#d65353";

const boton = {
  padding: "12px 18px",
  borderRadius: 10,
  border: "1px solid #b4955d",
  background: azul,
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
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
} as const;

const botonReiniciar = {
  ...boton,
  background: "#fcf7ed",
  color: azul,
  border: "1px solid " + dorado,
} as const;

const panel = {
  padding: 20,
  borderRadius: 14,
  border: "1px solid " + dorado,
};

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

function esCorrecta(
  respuesta: string,
  nombre: string
) {
  return (
    respuesta.trim().normalize("NFC") ===
    nombre.trim().normalize("NFC")
  );
}

export default function RepasarErrores() {
  const [calles, setCalles] =
    useState<Calle[]>([]);

  const [errores, setErrores] =
    useState<ErrorCalle[]>([]);

  const [progreso, setProgreso] =
    useState<Progreso>({});

  const [excluidas, setExcluidas] =
    useState<Record<string, string>>({});

  const [actual, setActual] =
    useState<ErrorCalle | null>(null);

  const [respuesta, setRespuesta] =
    useState("");

  const [estado, setEstado] = useState<
    "pendiente" | "correcta" | "incorrecta"
  >("pendiente");

  const [vista, setVista] = useState<
    "inicio" | "practica"
  >("inicio");

  const [filtro, setFiltro] =
    useState<Filtro>("pendientes");

  const [cargando, setCargando] =
    useState(true);

  const [mensaje, setMensaje] =
    useState("");

  const [exito, setExito] =
    useState("");

  function cargarDatos(datos: Calle[]) {
    try {
      const historial = obtenerSimulacros();
      const progresoGuardado = obtenerRepasos();
      const callesExcluidas =
        obtenerCallesExcluidas();

      const acumulados =
        new Map<string, ErrorCalle>();

      historial.forEach((resultado) => {
        (resultado.preguntas || []).forEach(
          (pregunta) => {
            if (
              pregunta.correcta ||
              !pregunta.calle
            ) {
              return;
            }

            const nombre = pregunta.calle;

            const registro =
              acumulados.get(nombre) || {
                nombre,
                fallos: 0,
                ultimaRespuesta: "",
                ultimoError: "",
              };

            registro.fallos += 1;

            if (
              !registro.ultimoError ||
              new Date(resultado.fecha).getTime() >=
                new Date(
                  registro.ultimoError
                ).getTime()
            ) {
              registro.ultimaRespuesta =
                pregunta.respuesta || "";

              registro.ultimoError =
                resultado.fecha;
            }

            acumulados.set(nombre, registro);
          }
        );
      });

      const nombresDisponibles = new Set(
        datos.map((calle) => calle.nombre)
      );

      const lista = Array.from(
        acumulados.values()
      )
        .filter((error) =>
          nombresDisponibles.has(error.nombre)
        )
        .sort(
          (a, b) =>
            b.fallos - a.fallos ||
            a.nombre.localeCompare(
              b.nombre,
              "es"
            )
        );

      setErrores(lista);
      setProgreso(progresoGuardado);
      setExcluidas(callesExcluidas);
      setMensaje("");

      return true;
    } catch {
      setMensaje(
        "No se pudieron cargar los datos de repaso."
      );

      return false;
    }
  }

  useEffect(() => {
    let activo = true;
    let datosCargados: Calle[] = [];

    function actualizar() {
      if (
        activo &&
        datosCargados.length > 0
      ) {
        cargarDatos(datosCargados);
      }
    }

    async function preparar() {
      try {
        const datos = await cargarCalles();

        if (!activo) return;

        datosCargados = datos;

        setCalles(datos);
        cargarDatos(datos);
      } catch {
        if (activo) {
          setMensaje(
            "No se pudieron cargar las calles de Melilla."
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    preparar();

    window.addEventListener(
      "melilla-datos-actualizados",
      actualizar
    );

    window.addEventListener(
      "storage",
      actualizar
    );

    return () => {
      activo = false;

      window.removeEventListener(
        "melilla-datos-actualizados",
        actualizar
      );

      window.removeEventListener(
        "storage",
        actualizar
      );
    };
  }, []);

  function estaExcluida(error: ErrorCalle) {
    const fechaExclusion =
      excluidas[error.nombre];

    if (!fechaExclusion) return false;

    return (
      new Date(error.ultimoError).getTime() <=
      new Date(fechaExclusion).getTime()
    );
  }

  function estaDominada(error: ErrorCalle) {
    if (estaExcluida(error)) return false;

    const registro = progreso[error.nombre];

    return (
      !!registro &&
      registro.aciertos >= 3 &&
      registro.ultimoError === error.ultimoError
    );
  }

  function aciertosConsecutivos(
    error: ErrorCalle
  ) {
    if (estaExcluida(error)) return 0;

    const registro = progreso[error.nombre];

    if (
      !registro ||
      registro.ultimoError !== error.ultimoError
    ) {
      return 0;
    }

    return registro.aciertos;
  }

  const callesActivas = errores.filter(
    (error) => !estaExcluida(error)
  );

  const pendientes = callesActivas.filter(
    (error) => !estaDominada(error)
  );

  const dominadas = callesActivas.filter(
    (error) => estaDominada(error)
  );

  const callesEliminadas = errores.filter(
    (error) => estaExcluida(error)
  );

  const totalFallos = errores.reduce(
    (total, error) =>
      total + error.fallos,
    0
  );

  const listaVisible =
    filtro === "pendientes"
      ? pendientes
      : filtro === "dominadas"
      ? dominadas
      : filtro === "excluidas"
      ? callesEliminadas
      : errores;

  const porcentaje = callesActivas.length
    ? Math.round(
        (dominadas.length /
          callesActivas.length) *
          100
      )
    : 0;

  const calleActual = calles.find(
    (calle) =>
      calle.nombre === actual?.nombre
  );

  function volver() {
    setVista("inicio");
    setActual(null);
    setRespuesta("");
    setEstado("pendiente");
  }

  function borrarCalle(error: ErrorCalle) {
    setMensaje("");
    setExito("");

    try {
      if (eliminarCalleRepaso(error.nombre)) {
        const actualizado = cargarDatos(calles);

        if (actual?.nombre === error.nombre) {
          volver();
        }

        if (actualizado) {
          setExito(
            "Calle eliminada del repaso. Puedes recuperarla desde el apartado Eliminadas. Tus notas no han cambiado."
          );
        }
      }
    } catch {
      setMensaje(
        "No se ha podido eliminar la calle."
      );
    }
  }

  function reiniciarProgresoCalle(
    error: ErrorCalle
  ) {
    setMensaje("");
    setExito("");

    const estabaEliminada =
      estaExcluida(error);

    try {
      if (reiniciarCalle(error.nombre)) {
        const actualizado = cargarDatos(calles);

        if (actual?.nombre === error.nombre) {
          volver();
        }

        if (actualizado) {
          setFiltro("pendientes");

          setExito(
            estabaEliminada
              ? "Calle recuperada correctamente. Ya puedes volver a practicarla."
              : "Progreso reiniciado. La calle vuelve a estar pendiente con 0 de 3 aciertos."
          );
        }
      }
    } catch {
      setMensaje(
        "No se ha podido actualizar la calle."
      );
    }
  }

  function comenzar(error: ErrorCalle) {
    if (estaExcluida(error)) return;

    setActual(error);
    setRespuesta("");
    setEstado("pendiente");
    setMensaje("");
    setExito("");
    setVista("practica");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function comenzarRepaso() {
    if (!pendientes.length) return;

    const seleccionada =
      pendientes[
        Math.floor(
          Math.random() * pendientes.length
        )
      ];

    comenzar(seleccionada);
  }

  function comprobar() {
    if (
      !actual ||
      !respuesta.trim() ||
      estado !== "pendiente"
    ) {
      return;
    }

    const correcta = esCorrecta(
      respuesta,
      actual.nombre
    );

    try {
      const historialActual =
        obtenerSimulacros();

      const ultimoError = historialActual
        .filter((examen) =>
          (examen.preguntas || []).some(
            (pregunta) =>
              pregunta.calle === actual.nombre &&
              !pregunta.correcta
          )
        )
        .sort(
          (a, b) =>
            new Date(b.fecha).getTime() -
            new Date(a.fecha).getTime()
        )[0]?.fecha;

      const exclusion =
        obtenerCallesExcluidas()[actual.nombre];

      if (
        ultimoError !== actual.ultimoError ||
        (
          exclusion &&
          new Date(actual.ultimoError).getTime() <=
            new Date(exclusion).getTime()
        )
      ) {
        cargarDatos(calles);
        volver();

        setMensaje(
          "Los datos de esta calle han cambiado. Selecciónala nuevamente para continuar."
        );

        return;
      }

      const progresoGuardado =
        obtenerRepasos();

      const registro =
        progresoGuardado[actual.nombre];

      const anteriores =
        registro &&
        registro.ultimoError === actual.ultimoError
          ? registro.aciertos
          : 0;

      const nuevoProgreso: Progreso = {
        ...progresoGuardado,

        [actual.nombre]: {
          aciertos: correcta
            ? Math.min(3, anteriores + 1)
            : 0,

          fecha: new Date().toISOString(),

          ultimoError: actual.ultimoError,
        },
      };

      localStorage.setItem(
        "melilla-repaso-errores",
        JSON.stringify(nuevoProgreso)
      );

      setProgreso(nuevoProgreso);
      setMensaje("");

      setEstado(
        correcta
          ? "correcta"
          : "incorrecta"
      );

      window.dispatchEvent(
        new Event("melilla-datos-actualizados")
      );
    } catch {
      setMensaje(
        "No se ha podido guardar el progreso. Inténtalo nuevamente."
      );
    }
  }

  function siguiente() {
    const disponibles = pendientes.filter(
      (error) =>
        error.nombre !== actual?.nombre
    );

    if (disponibles.length) {
      comenzar(
        disponibles[
          Math.floor(
            Math.random() *
              disponibles.length
          )
        ]
      );
    } else if (pendientes.length) {
      comenzar(pendientes[0]);
    } else {
      volver();

      setExito(
        "¡Repaso finalizado! No tienes calles pendientes."
      );
    }
  }

  if (cargando) {
    return (
      <p>
        Preparando tu repaso personalizado...
      </p>
    );
  }

  if (
    vista === "practica" &&
    actual &&
    calleActual
  ) {
    const aciertos =
      aciertosConsecutivos(actual);

    const color =
      estado === "correcta"
        ? verde
        : estado === "incorrecta"
        ? rojo
        : dorado;

    return (
      <div style={{ display: "grid", gap: 18 }}>

        <button
          style={boton}
          onClick={volver}
        >
          <ArrowLeft size={18} />
          Volver a mis errores
        </button>

        <h2>Repasar errores</h2>

        <div
          style={{
            ...panel,
            textAlign: "center",
          }}
        >
          <p>
            Has fallado esta calle{" "}
            <strong>{actual.fallos}</strong>{" "}
            {actual.fallos === 1
              ? "vez"
              : "veces"}
            {" "}en tus simulacros.
          </p>

          <strong>
            Aciertos consecutivos: {aciertos}/3
          </strong>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 10,
              marginTop: 15,
            }}
          >
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  background:
                    aciertos >= n
                      ? verde
                      : "#e5e7eb",
                  color:
                    aciertos >= n
                      ? "#ffffff"
                      : "#718096",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                }}
              >
                {aciertos >= n ? "✓" : n}
              </div>
            ))}
          </div>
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
          <MapPin
            size={30}
            color="#e5c997"
          />

          <h2 style={{ color: "#ffffff" }}>
            ¿Recuerdas esta calle?
          </h2>

          <p style={{ color: "#e5c997" }}>
            Escribe su nombre completo y exacto.
          </p>
        </div>

        <MapContainer
          center={[35.2923, -2.9381]}
          zoom={15}
          maxZoom={21}
          preferCanvas={true}
          style={{
            height: 550,
            width: "100%",
            borderRadius: 14,
            background: "#eee9df",
            border: "2px solid " + dorado,
            boxSizing: "border-box",
            zIndex: 1,
          }}
        >
          <MapaBase />

          <AjustarMapa calle={calleActual} />

          <Polyline
            positions={calleActual.trazados}
            pathOptions={{
              color: azul,
              weight: 12,
              opacity: 1,
              interactive: false,
            }}
          />

          <Polyline
            positions={calleActual.trazados}
            pathOptions={{
              color,
              weight: 7,
              opacity: 1,
              interactive: false,
            }}
          />
        </MapContainer>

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
            htmlFor="respuesta-repaso"
            style={{
              display: "block",
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            Nombre de la calle
          </label>

          <input
            id="respuesta-repaso"
            type="text"
            value={respuesta}
            placeholder="Escribe el nombre exacto..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={estado !== "pendiente"}
            onChange={(e) =>
              setRespuesta(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                comprobar();
              }
            }}
            style={{
              width: "100%",
              padding: 15,
              fontSize: 18,
              border: "2px solid " + color,
              borderRadius: 10,
              boxSizing: "border-box",
            }}
          />

          {estado === "pendiente" && (
            <button
              onClick={comprobar}
              disabled={!respuesta.trim()}
              style={{
                ...boton,
                width: "100%",
                marginTop: 15,
                opacity: respuesta.trim()
                  ? 1
                  : 0.5,
              }}
            >
              Comprobar respuesta
            </button>
          )}
        </div>

        {estado !== "pendiente" && (
          <div
            style={{
              background:
                estado === "correcta"
                  ? "#e5f5eb"
                  : "#fceaea",
              color:
                estado === "correcta"
                  ? "#176b40"
                  : "#a52d2d",
              padding: 22,
              borderRadius: 14,
              border: "1px solid " + color,
            }}
          >
            <h3>
              {estado === "correcta"
                ? "¡Respuesta correcta!"
                : "Respuesta incorrecta"}
            </h3>

            <p>
              Tu respuesta:{" "}
              <strong>{respuesta}</strong>
            </p>

            <p>
              Nombre correcto:{" "}
              <strong>{actual.nombre}</strong>
            </p>

            <p>
              {estado === "correcta"
                ? aciertos >= 3
                  ? "¡Calle dominada! Has conseguido tres aciertos consecutivos."
                  : "¡Muy bien! Cada vez estás más cerca de dominarla."
                : "Fíjate en las tildes, las mayúsculas y el nombre completo. Volveremos a practicarla."}
            </p>
          </div>
        )}

        {estado !== "pendiente" && (
          <button
            onClick={siguiente}
            style={boton}
          >
            {pendientes.length
              ? "Siguiente calle"
              : "Finalizar repaso"}

            <ArrowRight size={18} />
          </button>
        )}

        {mensaje && (
          <p
            role="alert"
            style={{ color: rojo }}
          >
            {mensaje}
          </p>
        )}

      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>

      <div>
        <h2>Repasar errores</h2>

        <p>
          Tu espacio personalizado para reforzar
          las calles que todavía no dominas.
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
        <RotateCcw
          size={35}
          color="#e5c997"
        />

        <h2 style={{ color: "#e5c997" }}>
          De cada error nace un aprendizaje
        </h2>

        <p>
          No importa cuántas veces te equivoques,
          sino cuántas veces decidas volver a intentarlo.
        </p>
      </div>

      {mensaje && (
        <div
          role="alert"
          style={{
            background: "#fff1f1",
            color: rojo,
            padding: 15,
            borderRadius: 10,
            border: "1px solid #e8b5b5",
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
            padding: 15,
            borderRadius: 10,
            border: "1px solid #a9d8b7",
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

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(120px, 1fr))",
          gap: 12,
          textAlign: "center",
        }}
      >
        {[
          {
            titulo: "Calles detectadas",
            valor: errores.length,
            color: azul,
          },
          {
            titulo: "Pendientes",
            valor: pendientes.length,
            color: rojo,
          },
          {
            titulo: "Dominadas",
            valor: dominadas.length,
            color: verde,
          },
          {
            titulo: "Eliminadas",
            valor: callesEliminadas.length,
            color: "#718096",
          },
          {
            titulo: "Errores en exámenes",
            valor: totalFallos,
            color: dorado,
          },
        ].map((dato) => (
          <div
            key={dato.titulo}
            style={panel}
          >
            <small>{dato.titulo}</small>

            <h2
              style={{
                color: dato.color,
                fontSize: 32,
              }}
            >
              {dato.valor}
            </h2>
          </div>
        ))}
      </div>

      <div style={panel}>
        <h3>Tu progreso de repaso</h3>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <span>Calles dominadas</span>
          <strong>{porcentaje}%</strong>
        </div>

        <div
          style={{
            height: 14,
            background: "#e5e7eb",
            borderRadius: 10,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: porcentaje + "%",
              background: verde,
              transition: "width 0.4s",
            }}
          />
        </div>

        <p style={{ fontSize: 14 }}>
          Una calle se considera dominada cuando
          consigues tres respuestas correctas
          consecutivas en el repaso.
        </p>

        <small>
          Las calles eliminadas no cuentan
          como pendientes ni como dominadas.
        </small>
      </div>

      {!errores.length ? (
        <div
          style={{
            ...panel,
            textAlign: "center",
          }}
        >
          <h2>
            Todavía no tienes errores registrados
          </h2>

          <p>
            Realiza un simulacro de examen.
            Las calles que falles o dejes sin contestar
            aparecerán automáticamente aquí.
          </p>
        </div>
      ) : (
        <>
          {pendientes.length > 0 ? (
            <button
              onClick={comenzarRepaso}
              style={{
                ...boton,
                padding: 18,
                fontSize: 17,
              }}
            >
              <MapPin size={21} />
              Comenzar repaso personalizado
            </button>
          ) : (
            <div
              style={{
                background: "#e5f5eb",
                color: "#176b40",
                padding: 22,
                borderRadius: 14,
                textAlign: "center",
              }}
            >
              <CheckCircle2 size={30} />

              <h3>
                {callesActivas.length
                  ? "¡Enhorabuena!"
                  : "No tienes repasos activos"}
              </h3>

              <p>
                {callesActivas.length
                  ? "Has dominado todas las calles activas del repaso."
                  : "Puedes recuperar las calles eliminadas cuando quieras."}
              </p>
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {[
              {
                id: "pendientes" as const,
                titulo: "Pendientes",
                total: pendientes.length,
              },
              {
                id: "dominadas" as const,
                titulo: "Dominadas",
                total: dominadas.length,
              },
              {
                id: "excluidas" as const,
                titulo: "Eliminadas",
                total: callesEliminadas.length,
              },
              {
                id: "todas" as const,
                titulo: "Todas",
                total: errores.length,
              },
            ].map((opcion) => (
              <button
                key={opcion.id}
                onClick={() =>
                  setFiltro(opcion.id)
                }
                aria-pressed={
                  filtro === opcion.id
                }
                style={{
                  ...boton,
                  background:
                    filtro === opcion.id
                      ? azul
                      : "#fcf7ed",
                  color:
                    filtro === opcion.id
                      ? "#ffffff"
                      : azul,
                }}
              >
                {opcion.titulo} ({opcion.total})
              </button>
            ))}
          </div>

          {filtro === "excluidas" && (
            <div
              style={{
                ...panel,
                fontSize: 14,
                lineHeight: 1.7,
              }}
            >
              Aquí encontrarás las calles que
              has eliminado del repaso.

              Puedes recuperarlas en cualquier
              momento sin modificar tus notas.

              Si vuelves a fallar una de estas
              calles en un nuevo simulacro,
              regresará automáticamente a
              tus repasos pendientes.
            </div>
          )}

          {listaVisible.length === 0 && (
            <p>
              No hay calles en este apartado.
            </p>
          )}

          {listaVisible.map((error) => {
            const eliminada =
              estaExcluida(error);

            const dominada =
              estaDominada(error);

            const aciertos =
              aciertosConsecutivos(error);

            const colorEstado = eliminada
              ? "#718096"
              : dominada
              ? verde
              : rojo;

            return (
              <div
                key={error.nombre}
                style={{
                  ...panel,
                  borderLeft:
                    "5px solid " + colorEstado,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <h3
                    style={{
                      overflowWrap: "anywhere",
                    }}
                  >
                    {error.nombre}
                  </h3>

                  <strong
                    style={{
                      color: colorEstado,
                    }}
                  >
                    {eliminada
                      ? "Eliminada del repaso"
                      : dominada
                      ? "✓ Dominada"
                      : "Pendiente"}
                  </strong>
                </div>

                <p>
                  Veces fallada:{" "}
                  <strong>{error.fallos}</strong>
                </p>

                <p>
                  Última respuesta incorrecta:{" "}

                  <strong>
                    {error.ultimaRespuesta ||
                      "Sin contestar"}
                  </strong>
                </p>

                <p
                  style={{
                    fontSize: 13,
                    color: "#718096",
                  }}
                >
                  Último error:{" "}

                  {new Date(
                    error.ultimoError
                  ).toLocaleDateString("es-ES")}
                </p>

                {!eliminada && (
                  <>
                    <p>
                      Aciertos consecutivos:{" "}

                      <strong>{aciertos}/3</strong>
                    </p>

                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        marginBottom: 15,
                      }}
                    >
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          style={{
                            height: 8,
                            flex: 1,
                            borderRadius: 8,
                            background:
                              aciertos >= n
                                ? verde
                                : "#e5e7eb",
                          }}
                        />
                      ))}
                    </div>
                  </>
                )}

                {eliminada ? (
                  <div
                    style={{
                      background: "#f8f9fa",
                      color: azul,
                      borderRadius: 10,
                      padding: 15,
                    }}
                  >
                    <p
                      style={{
                        fontSize: 14,
                        marginTop: 0,
                      }}
                    >
                      Esta calle no aparecerá
                      en el repaso personalizado
                      mientras esté excluida.
                    </p>

                    <button
                      onClick={() =>
                        reiniciarProgresoCalle(
                          error
                        )
                      }
                      style={{
                        ...boton,
                        background: verde,
                        border: "1px solid " + verde,
                      }}
                    >
                      <RotateCcw size={18} />
                      Recuperar calle
                    </button>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 10,
                      marginTop: 18,
                    }}
                  >
                    <button
                      onClick={() =>
                        comenzar(error)
                      }
                      style={boton}
                    >
                      <MapPin size={18} />

                      {dominada
                        ? "Volver a practicar"
                        : "Practicar esta calle"}
                    </button>

                    <button
                      onClick={() =>
                        reiniciarProgresoCalle(
                          error
                        )
                      }
                      style={botonReiniciar}
                    >
                      <RotateCcw size={17} />
                      Reiniciar calle
                    </button>

                    <button
                      onClick={() =>
                        borrarCalle(error)
                      }
                      style={botonEliminar}
                    >
                      <Trash2 size={17} />
                      Eliminar calle
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      <div style={panel}>
        <h3>Gestiona tus repasos</h3>

        <p>
          <strong>Practicar:</strong>{" "}
          vuelve a identificar la calle
          en el mapa.
        </p>

        <p>
          <strong>Reiniciar:</strong>{" "}
          elimina los aciertos consecutivos
          y vuelve a empezar desde cero.
        </p>

        <p>
          <strong>Eliminar:</strong>{" "}
          retira temporalmente la calle
          del repaso sin borrar tus exámenes.
        </p>

        <p>
          <strong>Recuperar:</strong>{" "}
          devuelve una calle eliminada
          a los repasos pendientes.
        </p>

        <small>
          Los cambios se reflejan en
          el apartado Mi evolución.
        </small>
      </div>

      <div
        style={{
          background: azul,
          color: "#e5c997",
          padding: 25,
          borderRadius: 14,
          textAlign: "center",
        }}
      >
        <Heart
          size={30}
          color="#e5c997"
        />

        <h3>
          Cada calle, un paso más hacia tu plaza.
        </h3>

        <p>
          Confía en ti y en todo lo que estás
          consiguiendo.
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
        Tu progreso se guarda en este dispositivo.
      </small>

    </div>
  );
}
