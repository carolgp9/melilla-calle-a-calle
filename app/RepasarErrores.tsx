
"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { cargarCalles, type Calle } from "./calles";
import MapaBase from "./MapaBase";

type ErrorCalle = {
  nombre: string;
  fallos: number;
  ultimaRespuesta: string;
  ultimoError: string;
};

type Resultado = {
  fecha: string;
  preguntas: {
    calle: string;
    respuesta: string;
    correcta: boolean;
  }[];
};

type Progreso = Record<
  string,
  {
    aciertos: number;
    fecha: string;
    ultimoError: string;
  }
>;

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

function esCorrecta(respuesta: string, nombre: string) {
  return (
    respuesta.trim().normalize("NFC") ===
    nombre.trim().normalize("NFC")
  );
}

export default function RepasarErrores() {
  const [calles, setCalles] = useState<Calle[]>([]);
  const [errores, setErrores] = useState<ErrorCalle[]>([]);
  const [progreso, setProgreso] = useState<Progreso>({});

  const [actual, setActual] = useState<ErrorCalle | null>(null);
  const [respuesta, setRespuesta] = useState("");

  const [estado, setEstado] = useState<
    "pendiente" | "correcta" | "incorrecta"
  >("pendiente");

  const [vista, setVista] = useState<
    "inicio" | "practica"
  >("inicio");

  const [filtro, setFiltro] = useState<
    "pendientes" | "dominadas" | "todas"
  >("pendientes");

  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    async function preparar() {
      try {
        const datos = await cargarCalles();
        setCalles(datos);

        const historial: Resultado[] = JSON.parse(
          localStorage.getItem("melilla-simulacros") || "[]"
        );

        const progresoGuardado: Progreso = JSON.parse(
          localStorage.getItem("melilla-repaso-errores") || "{}"
        );

        setProgreso(progresoGuardado);

        const acumulados: Record<string, ErrorCalle> = {};

        historial.forEach((resultado) => {
          resultado.preguntas.forEach((pregunta) => {
            if (pregunta.correcta) return;

            const nombre = pregunta.calle;

            if (!acumulados[nombre]) {
              acumulados[nombre] = {
                nombre,
                fallos: 0,
                ultimaRespuesta: "",
                ultimoError: "",
              };
            }

            acumulados[nombre].fallos += 1;

            if (
              resultado.fecha >=
              acumulados[nombre].ultimoError
            ) {
              acumulados[nombre].ultimaRespuesta =
                pregunta.respuesta || "";

              acumulados[nombre].ultimoError =
                resultado.fecha;
            }
          });
        });

        const nombresDisponibles = new Set(
          datos.map((calle) => calle.nombre)
        );

        const lista = Object.values(acumulados)
          .filter((error) =>
            nombresDisponibles.has(error.nombre)
          )
          .sort((a, b) => b.fallos - a.fallos);

        setErrores(lista);
      } catch {
        setMensaje(
          "No se pudieron cargar los datos de repaso."
        );
      } finally {
        setCargando(false);
      }
    }

    preparar();
  }, []);

  function estaDominada(error: ErrorCalle) {
    const registro = progreso[error.nombre];

    return (
      !!registro &&
      registro.aciertos >= 3 &&
      registro.ultimoError === error.ultimoError
    );
  }

  function aciertosConsecutivos(error: ErrorCalle) {
    const registro = progreso[error.nombre];

    if (
      !registro ||
      registro.ultimoError !== error.ultimoError
    ) {
      return 0;
    }

    return registro.aciertos;
  }

  const pendientes = errores.filter(
    (error) => !estaDominada(error)
  );

  const dominadas = errores.filter(
    (error) => estaDominada(error)
  );

  const totalFallos = errores.reduce(
    (total, error) => total + error.fallos,
    0
  );

  const listaVisible =
    filtro === "pendientes"
      ? pendientes
      : filtro === "dominadas"
      ? dominadas
      : errores;

  const porcentaje = errores.length
    ? Math.round(
        (dominadas.length / errores.length) * 100
      )
    : 0;

  const calleActual = calles.find(
    (calle) => calle.nombre === actual?.nombre
  );

  function comenzar(error: ErrorCalle) {
    setActual(error);
    setRespuesta("");
    setEstado("pendiente");
    setMensaje("");
    setVista("practica");
  }

  function comenzarRepaso() {
    if (!pendientes.length) return;

    const seleccionada =
      pendientes[
        Math.floor(Math.random() * pendientes.length)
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

    const anteriores = aciertosConsecutivos(actual);

    const nuevoProgreso: Progreso = {
      ...progreso,
      [actual.nombre]: {
        aciertos: correcta
          ? Math.min(3, anteriores + 1)
          : 0,
        fecha: new Date().toISOString(),
        ultimoError: actual.ultimoError,
      },
    };

    setProgreso(nuevoProgreso);

    try {
      localStorage.setItem(
        "melilla-repaso-errores",
        JSON.stringify(nuevoProgreso)
      );
    } catch {
      setMensaje(
        "No se ha podido guardar el progreso."
      );
    }

    setEstado(
      correcta ? "correcta" : "incorrecta"
    );
  }

  function siguiente() {
    const disponibles = pendientes.filter(
      (error) => error.nombre !== actual?.nombre
    );

    if (disponibles.length) {
      comenzar(
        disponibles[
          Math.floor(Math.random() * disponibles.length)
        ]
      );
    } else if (pendientes.length) {
      comenzar(pendientes[0]);
    } else {
      setVista("inicio");
      setActual(null);
    }
  }

  function volver() {
    setVista("inicio");
    setActual(null);
    setRespuesta("");
    setEstado("pendiente");
  }

  const boton = {
    padding: "12px 18px",
    borderRadius: 10,
    border: "1px solid #b4955d",
    background: "#142b40",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  };

  const panel = {
    padding: 20,
    borderRadius: 14,
    border: "1px solid #b4955d",
  };

  if (cargando) {
    return <p>Preparando tu repaso personalizado...</p>;
  }

  if (vista === "practica" && actual && calleActual) {
    const aciertos = aciertosConsecutivos(actual);

    const color =
      estado === "correcta"
        ? "#26945b"
        : estado === "incorrecta"
        ? "#d65353"
        : "#b4955d";

    return (
      <div style={{ display: "grid", gap: 18 }}>

        <button
          style={boton}
          onClick={volver}
        >
          ← Volver a mis errores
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
            {actual.fallos === 1 ? "vez" : "veces"}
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
                      ? "#26945b"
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
            background: "#142b40",
            color: "#ffffff",
            padding: 22,
            borderRadius: 14,
            textAlign: "center",
          }}
        >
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
            border: "2px solid #b4955d",
            boxSizing: "border-box",
            zIndex: 1,
          }}
        >
          <MapaBase />

          <AjustarMapa calle={calleActual} />

          <Polyline
            positions={calleActual.trazados}
            pathOptions={{
              color: "#142b40",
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
                opacity: respuesta.trim() ? 1 : 0.5,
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
              ? "Siguiente calle →"
              : "Finalizar repaso"}
          </button>
        )}

        {mensaje && (
          <p style={{ color: "#d65353" }}>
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
          background: "#142b40",
          color: "#ffffff",
          borderRadius: 16,
          padding: 25,
          textAlign: "center",
        }}
      >
        <h2 style={{ color: "#e5c997" }}>
          De cada error nace un aprendizaje
        </h2>

        <p>
          No importa cuántas veces te equivoques,
          sino cuántas veces decidas volver a intentarlo.
        </p>
      </div>

      {mensaje && (
        <p style={{ color: "#d65353" }}>
          {mensaje}
        </p>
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
            color: "#142b40",
          },
          {
            titulo: "Pendientes",
            valor: pendientes.length,
            color: "#d65353",
          },
          {
            titulo: "Dominadas",
            valor: dominadas.length,
            color: "#26945b",
          },
          {
            titulo: "Errores en exámenes",
            valor: totalFallos,
            color: "#b4955d",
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
              background: "#26945b",
              transition: "width 0.4s",
            }}
          />
        </div>

        <p style={{ fontSize: 14 }}>
          Una calle se considera dominada cuando
          consigues tres respuestas correctas
          consecutivas en el repaso.
        </p>
      </div>

      {!errores.length ? (
        <div
          style={{
            ...panel,
            textAlign: "center",
          }}
        >
          <h2>Todavía no tienes errores registrados</h2>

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
              <h3>¡Enhorabuena!</h3>

              <p>
                Has dominado todas las calles
                pendientes de repaso.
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
                id: "todas" as const,
                titulo: "Todas",
                total: errores.length,
              },
            ].map((opcion) => (
              <button
                key={opcion.id}
                onClick={() => setFiltro(opcion.id)}
                style={{
                  ...boton,
                  background:
                    filtro === opcion.id
                      ? "#142b40"
                      : "#b4955d",
                }}
              >
                {opcion.titulo} ({opcion.total})
              </button>
            ))}
          </div>

          {listaVisible.length === 0 && (
            <p>No hay calles en este apartado.</p>
          )}

          {listaVisible.map((error) => {
            const dominada = estaDominada(error);
            const aciertos =
              aciertosConsecutivos(error);

            return (
              <div
                key={error.nombre}
                style={{
                  ...panel,
                  borderLeft:
                    "5px solid " +
                    (dominada
                      ? "#26945b"
                      : "#d65353"),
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
                  <h3>{error.nombre}</h3>

                  <strong
                    style={{
                      color: dominada
                        ? "#26945b"
                        : "#d65353",
                    }}
                  >
                    {dominada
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
                            ? "#26945b"
                            : "#e5e7eb",
                      }}
                    />
                  ))}
                </div>

                <button
                  onClick={() => comenzar(error)}
                  style={boton}
                >
                  {dominada
                    ? "Volver a practicar"
                    : "Practicar esta calle"}
                </button>
              </div>
            );
          })}
        </>
      )}

      <div
        style={{
          background: "#142b40",
          color: "#e5c997",
          padding: 25,
          borderRadius: 14,
          textAlign: "center",
        }}
      >
        <h3>Cada calle, un paso más hacia tu plaza.</h3>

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
