
"use client";

import {
  useEffect,
  useMemo,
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

import {
  cargarCallesZona, puntosZona, referenciasZona,
} from "./calles";

import {
  obtenerCallesDistrito,
} from "./callesDistritos";

import {
  Map,
  MapPin,
  Search,
  BookOpen,
  ArrowLeft,
  LocateFixed,
  Layers,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";

const azul = "#142b40";
const dorado = "#b4955d";
const doradoClaro = "#e5c997";
const verde = "#26834a";

type Coordenada = [number, number];

type CalleMapa = {
  nombre: string;
  trazados: Coordenada[][];
};

type CalleBarrio = {
  nombre: string;
  trazados: Coordenada[][];
};

type Props = {
  barrioId: string;
  nombreBarrio: string;
  cerrar?: () => void;
  modo?: "mapa" | "listado";
};

const boton = {
  background: azul,
  color: "#ffffff",
  border: "1px solid " + dorado,
  borderRadius: 10,
  padding: "11px 15px",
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
  padding: 18,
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

function AjustarMapa({
  calles,
  seleccionada,
  revision,
}: {
  calles: CalleBarrio[];
  seleccionada: string | null;
  revision: number;
}) {
  const mapa = useMap();

  useEffect(() => {
    const calle = calles.find(
      (item) =>
        item.nombre === seleccionada
    );

    const coordenadas = calle
      ? calle.trazados.flat()
      : calles.flatMap(
          (item) =>
            item.trazados.flat()
        );

    if (!coordenadas.length) return;

    const limites =
      L.latLngBounds(coordenadas);

    if (!limites.isValid()) return;

    const frame =
      window.requestAnimationFrame(() => {
        mapa.invalidateSize();

        mapa.fitBounds(limites, {
          padding: [45, 45],
          maxZoom: calle ? 18 : 17,
          animate: true,
        });
      });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [
    mapa,
    calles,
    seleccionada,
    revision,
  ]);

  return null;
}

export default function MapaDistrito({
  barrioId,
  nombreBarrio,
  cerrar,
  modo = "mapa",
}: Props) {
  const [callesMapa, setCallesMapa] =
    useState<CalleMapa[]>([]);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  const [intento, setIntento] =
    useState(0);

  const [busqueda, setBusqueda] =
    useState("");

  const [seleccionada, setSeleccionada] =
    useState<string | null>(null);

  const [revision, setRevision] =
    useState(0);

  const [vista, setVista] =
    useState<"mapa" | "listado">(modo);

  const [mostrarNombres, setMostrarNombres] =
    useState(false);

  const catalogo = useMemo(
    () => obtenerCallesDistrito(barrioId),
    [barrioId]
  );

  useEffect(() => {
    setVista(modo);
    setSeleccionada(null);
    setBusqueda("");
  }, [barrioId, modo]);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      setCargando(true);
      setError("");

      try {
        const datos = await cargarCallesZona();

        if (!Array.isArray(datos)) {
          throw new Error(
            "El callejero no está disponible."
          );
        }

        if (activo) {
          setCallesMapa(datos);
        }
      } catch {
        if (activo) {
          setError(
            "No se ha podido cargar el callejero de Melilla."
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
  }, [intento]);

  const callesBarrio = useMemo(() => {
    return catalogo.map((calle) => {
      const nombres = new Set(
        [
          calle.nombre,
          ...calle.nombresMapa,
        ].map(normalizar)
      );

      const coincidencias =
        callesMapa.filter((item) =>
          nombres.has(
            normalizar(item.nombre)
          )
        );

      const trazados =
        coincidencias
          .flatMap(
            (item) => item.trazados
          )
          .filter(
            (trazado) =>
              (trazado.length >= 2 || (trazado.length===1 && !!puntosZona[calle.nombre])) &&
              trazado.every(
                (punto) =>
                  Number.isFinite(punto[0]) &&
                  Number.isFinite(punto[1])
              )
          );

      return {
        nombre: calle.nombre,
        trazados,
      };
    });
  }, [catalogo, callesMapa]);

  const localizadas = useMemo(
    () =>
      callesBarrio.filter(
        (calle) =>
          calle.trazados.length > 0
      ),
    [callesBarrio]
  );

  const pendientes = useMemo(
    () =>
      callesBarrio.filter(
        (calle) =>
          calle.trazados.length === 0
      ),
    [callesBarrio]
  );

  const filtradas = useMemo(
    () =>
      callesBarrio.filter((calle) =>
        normalizar(
          calle.nombre
        ).includes(
          normalizar(busqueda)
        )
      ),
    [callesBarrio, busqueda]
  );

  function seleccionarCalle(
    calle: CalleBarrio
  ) {
    if (!calle.trazados.length) return;

    setSeleccionada(calle.nombre);
    setVista("mapa");
    setRevision((n) => n + 1);
  }

  function verBarrioCompleto() {
    setSeleccionada(null);
    setRevision((n) => n + 1);
  }

  return (
    <div
      className="mapa-distrito"
      style={{
        display: "grid",
        gap: 18,
      }}
    >
      <style>{`
        .mapa-distrito .distribucion-mapa {
          display: grid;
          grid-template-columns:
            minmax(0, 1fr) 310px;
          gap: 16px;
          align-items: start;
        }

        .mapa-distrito .fila-calle {
          transition:
            background 0.18s ease,
            border-color 0.18s ease;
        }

        .mapa-distrito .fila-calle:hover {
          background: #f5eddc !important;
          border-color: #b4955d !important;
        }

        @media (max-width: 950px) {
          .mapa-distrito .distribucion-mapa {
            grid-template-columns:
              minmax(0, 1fr);
          }
        }
      `}</style>

      <div
        style={{
          background:
            "linear-gradient(135deg,#142b40,#244b68)",
          color: "#ffffff",
          border: "1px solid " + dorado,
          borderRadius: 18,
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
          <Map
            size={38}
            color={doradoClaro}
          />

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
              ESTUDIO POR BARRIOS
            </small>

            <h2
              style={{
                color: "#ffffff",
                margin: "8px 0",
                fontSize: 26,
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
              Conoce cada calle de esta zona.
            </p>
          </div>

          {cerrar && (
            <button
              onClick={cerrar}
              style={boton}
            >
              <ArrowLeft size={18} />
              Volver al barrio
            </button>
          )}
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

          <h3>Cargando el callejero...</h3>

          <p>
            Localizando las calles
            en el mapa real.
          </p>
        </div>
      ) : error ? (
        <div
          role="alert"
          style={{
            ...tarjeta,
            background: "#fff1f1",
            color: "#a83232",
            textAlign: "center",
          }}
        >
          <AlertCircle size={30} />

          <h3>{error}</h3>

          <button
            onClick={() =>
              setIntento((n) => n + 1)
            }
            style={boton}
          >
            <RefreshCw size={17} />
            Volver a intentar
          </button>
        </div>
      ) : !catalogo.length ? (
        <div
          style={{
            ...tarjeta,
            textAlign: "center",
            padding: 35,
          }}
        >
          <BookOpen
            size={34}
            color={dorado}
          />

          <h3>
            Estamos preparando este barrio
          </h3>

          <p>
            Las calles de esta zona
            todavía están pendientes
            de clasificación.
          </p>
        </div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit,minmax(140px,1fr))",
              gap: 12,
            }}
          >
            {[
              {
                titulo: "Calles registradas",
                valor: catalogo.length,
                color: azul,
                icono: BookOpen,
              },
              {
                titulo: "Localizadas en el mapa",
                valor: localizadas.length,
                color: verde,
                icono: CheckCircle,
              },
              {
                titulo: "Sin localizar",
                valor: pendientes.length,
                color: "#92723d",
                icono: AlertCircle,
              },
            ].map((item) => {
              const Icono = item.icono;

              return (
                <div
                  key={item.titulo}
                  style={{
                    ...tarjeta,
                    textAlign: "center",
                  }}
                >
                  <Icono
                    size={24}
                    color={item.color}
                  />

                  <div
                    style={{
                      fontSize: 30,
                      fontWeight: 800,
                      color: item.color,
                      margin: "7px 0",
                    }}
                  >
                    {item.valor}
                  </div>

                  <small>
                    {item.titulo}
                  </small>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <button
              onClick={() =>
                setVista("mapa")
              }
              style={{
                ...boton,
                background:
                  vista === "mapa"
                    ? azul
                    : "#f4efe5",
                color:
                  vista === "mapa"
                    ? "#ffffff"
                    : azul,
              }}
            >
              <Map size={18} />
              Mapa interactivo
            </button>

            <button
              onClick={() =>
                setVista("listado")
              }
              style={{
                ...boton,
                background:
                  vista === "listado"
                    ? azul
                    : "#f4efe5",
                color:
                  vista === "listado"
                    ? "#ffffff"
                    : azul,
              }}
            >
              <BookOpen size={18} />
              Listado de calles
            </button>
          </div>

          <div
            className={
              vista === "mapa"
                ? "distribucion-mapa"
                : undefined
            }
          >
            {vista === "mapa" && (
              <div
                style={{
                  ...tarjeta,
                  padding: 12,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 9,
                    marginBottom: 12,
                  }}
                >
                  <button
                    onClick={
                      verBarrioCompleto
                    }
                    style={boton}
                  >
                    <LocateFixed size={17} />
                    Ver zona completa
                  </button>

                  <button
                    onClick={() =>
                      setMostrarNombres(
                        (valor) => !valor
                      )
                    }
                    style={{
                      ...boton,
                      background: "#f4efe5",
                      color: azul,
                    }}
                  >
                    <Layers size={17} />

                    {mostrarNombres
                      ? "Ocultar nombres"
                      : "Mostrar nombres"}
                  </button>
                </div>

                {seleccionada && (
                  <div
                    style={{
                      background: "#e8f4eb",
                      color: verde,
                      borderRadius: 10,
                      padding: 14,
                      marginBottom: 12,
                      fontWeight: 800,
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                    }}
                  >
                    <MapPin size={20} />

                    <span
                      style={{ flex: 1 }}
                    >
                      {seleccionada}
                    </span>

                    <button
                      onClick={
                        verBarrioCompleto
                      }
                      aria-label="Quitar selección"
                      style={{
                        background: "transparent",
                        color: verde,
                        border: 0,
                        cursor: "pointer",
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>
                )}

                {localizadas.length > 0 ? (
                  <MapContainer
                    center={[
                      35.2905,
                      -2.9381,
                    ]}
                    zoom={15}
                    minZoom={12}
                    maxZoom={19}
                    preferCanvas={true}
                    style={{
                      width: "100%",
                      height: 600,
                      borderRadius: 12,
                      background: "#eee9df",
                      border:
                        "1px solid " + dorado,
                    }}
                  >
                    <MapaBase />

                    <AjustarMapa
                      calles={localizadas}
                      seleccionada={
                        seleccionada
                      }
                      revision={revision}
                    />

                    {localizadas.filter(c=>!puntosZona[c.nombre]).map(
                      (calle) => (
                        <Polyline
                          key={
                            calle.nombre +
                            "-borde"
                          }
                          positions={
                            calle.trazados
                          }
                          pathOptions={{
                            color: azul,
                            weight: 10,
                            opacity: 0.85,
                            interactive: false,
                          }}
                        />
                      )
                    )}

                    {localizadas.filter(c=>!puntosZona[c.nombre]).map(
                      (calle) => (
                        <Polyline
                          key={
                            calle.nombre +
                            "-calle"
                          }
                          positions={
                            calle.trazados
                          }
                          pathOptions={{
                            color:
                              seleccionada ===
                              calle.nombre
                                ? verde
                                : dorado,
                            weight:
                              seleccionada ===
                              calle.nombre
                                ? 8
                                : 6,
                            opacity: 1,
                          }}
                          eventHandlers={{
                            click: () =>
                              seleccionarCalle(
                                calle
                              ),
                          }}
                        >
                          <Tooltip
                            key={
                              mostrarNombres
                                ? "visible"
                                : "oculto"
                            }
                            permanent={
                              mostrarNombres
                            }
                            sticky={
                              !mostrarNombres
                            }
                            direction="top"
                          >
                            {calle.nombre}
                          </Tooltip>
                        </Polyline>
                      )
                    )}
                    {localizadas.filter(c=>puntosZona[c.nombre]).map(c=>
                      <CircleMarker key={c.nombre} center={puntosZona[c.nombre]} radius={9}
                        pathOptions={{color:azul,fillColor:seleccionada===c.nombre?verde:dorado,fillOpacity:1}}
                        eventHandlers={{click:()=>seleccionarCalle(c)}}>
                        <Tooltip key={String(mostrarNombres)} permanent={mostrarNombres} direction="top">{c.nombre}</Tooltip>
                      </CircleMarker>)}
                  </MapContainer>

                ) : (
                  <div
                    style={{
                      background: "#fffaf0",
                      padding: 30,
                      borderRadius: 12,
                      textAlign: "center",
                    }}
                  >
                    No hay calles localizadas
                    todavía para esta zona.
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 18,
                    marginTop: 14,
                    fontSize: 12,
                    color: azul,
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                    }}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: dorado,
                      }}
                    />

                    Calles de estudio
                  </span>

                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                    }}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: verde,
                      }}
                    />

                    Calle seleccionada
                  </span>
                </div>
              </div>
            )}

            <div style={tarjeta}>
              <h3
                style={{
                  color: azul,
                  marginTop: 0,
                }}
              >
                Calles de {nombreBarrio}
              </h3>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border:
                    "1px solid #dce1e6",
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 15,
                }}
              >
                <Search
                  size={19}
                  color={dorado}
                  style={{ flexShrink: 0 }}
                />

                <input
                  value={busqueda}
                  onChange={(e) =>
                    setBusqueda(
                      e.target.value
                    )
                  }
                  placeholder="Buscar calle..."
                  aria-label="Buscar calle"
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: 0,
                    outline: "none",
                    background: "transparent",
                    color: azul,
                    fontSize: 14,
                  }}
                />
              </div>

              <p
                style={{
                  color: "#718096",
                  fontSize: 12,
                }}
              >
                {filtradas.length} de{" "}
                {catalogo.length} calles
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    vista === "listado"
                      ? "repeat(auto-fit,minmax(240px,1fr))"
                      : "1fr",
                  gap: 8,
                  maxHeight:
                    vista === "mapa"
                      ? 530
                      : undefined,
                  overflowY:
                    vista === "mapa"
                      ? "auto"
                      : undefined,
                }}
              >
                {filtradas.map(
                  (calle) => {
                    const disponible =
                      calle.trazados.length > 0;

                    const elegida =
                      seleccionada ===
                      calle.nombre;

                    return (
                      <button
                        key={calle.nombre}
                        className="fila-calle"
                        disabled={!disponible}
                        onClick={() =>
                          seleccionarCalle(
                            calle
                          )
                        }
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 9,
                          textAlign: "left",
                          border:
                            "1px solid " +
                            (elegida
                              ? verde
                              : "#e2e7ec"),
                          background:
                            elegida
                              ? "#e8f4eb"
                              : "#ffffff",
                          color:
                            elegida
                              ? verde
                              : azul,
                          borderRadius: 10,
                          padding: 12,
                          cursor: disponible
                            ? "pointer"
                            : "default",
                          fontSize: 13,
                        }}
                      >
                        <MapPin
                          size={18}
                          color={
                            elegida
                              ? verde
                              : dorado
                          }
                          style={{
                            flexShrink: 0,
                          }}
                        />

                        <div
                          style={{ flex: 1 }}
                        >
                          <strong>
                            {calle.nombre}
                          </strong>

                          {!disponible && (
                            <div
                              style={{
                                color:
                                  "#92723d",
                                fontSize: 11,
                                marginTop: 5,
                              }}
                            >
                              Pendiente de localizar
                            </div>
                          )}
                        </div>

                        {disponible && (
                          <CheckCircle
                            size={15}
                            color={verde}
                            style={{
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </button>
                    );
                  }
                )}

                {!filtradas.length && (
                  <p>
                    No se han encontrado
                    calles con ese nombre.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div
            style={{
              ...tarjeta,
              background: "#fffaf0",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              fontSize: 13,
              lineHeight: 1.7,
            }}
          >
            <AlertCircle
              size={22}
              color={dorado}
              style={{ flexShrink: 0 }}
            />

            <div>
              <strong>
                Información del callejero
              </strong>

              <p>
                {seleccionada && referenciasZona[seleccionada] && <strong>{referenciasZona[seleccionada]} </strong>}
                Los círculos indican referencias puntuales. Clasificación de estudio
                basada en los planos
                de la academia.
                Los trazados proceden
                del IGN y de OpenStreetMap, con referencias de CartoCiudad.
                La clasificación y las
                denominaciones están
                pendientes de revisión
                definitiva.
              </p>

              <p>
                Algunas calles pueden
                prolongarse fuera del barrio.
                El mapa muestra sus trazados
                disponibles completos.
              </p>
            </div>
          </div>
        </>
      )}

      <div
        style={{
          background: azul,
          color: "#ffffff",
          borderRadius: 15,
          border: "1px solid " + dorado,
          padding: 22,
          textAlign: "center",
        }}
      >
        <h3 style={{ color: doradoClaro }}>
          Cada calle cuenta.
        </h3>

        <p>
          Lo que hoy estás aprendiendo,
          mañana formará parte de tu trabajo.
        </p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 21,
            color: doradoClaro,
          }}
        >
          Carol Glez. ♡
        </p>
      </div>
    </div>
  );
}
