
"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";

import { obtenerSupabase } from "./AccesoPrivado";
import {
  contarCallesDistrito,
  obtenerCallesDistrito,
} from "./callesDistritos";

import {
  Map,
  MapPin,
  Layers,
  ChevronRight,
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileText,
  Search,
  Heart,
  GraduationCap,
  Lock,
  Maximize,
  ExternalLink,
  RefreshCw,
  X,
  ShieldCheck,
} from "lucide-react";

const MapaDistrito = dynamic(
  () => import("./MapaDistrito"),
  { ssr: false }
);

const PracticaDistrito = dynamic(
  () => import("./PracticaDistrito"),
  { ssr: false }
);

const azul = "#142b40";
const dorado = "#b4955d";
const doradoClaro = "#e5c997";

const BUCKET = "planos-melilla";

type Barrio = {
  id: string;
  nombre: string;
  pagina: number;
};

type Distrito = {
  id: number;
  barrios: Barrio[];
};

type Actividad =
  | "plano"
  | "mapa"
  | "listado"
  | "practicar"
  | "simulacro";

const distritos: Distrito[] = [
  {
    id: 1,
    barrios: [
      {
        id: "1.1",
        nombre: "Medina Sidonia",
        pagina: 0,
      },
      {
        id: "1.2",
        nombre: "General Larrea",
        pagina: 1,
      },
      {
        id: "1.3",
        nombre: "Ataque Seco",
        pagina: 2,
      },
    ],
  },
  {
    id: 2,
    barrios: [
      {
        id: "2.1",
        nombre: "Héroes de España",
        pagina: 3,
      },
      {
        id: "2.2",
        nombre: "General Gómez Jordana",
        pagina: 4,
      },
      {
        id: "2.3",
        nombre: "Príncipe de Asturias",
        pagina: 5,
      },
    ],
  },
  {
    id: 3,
    barrios: [
      {
        id: "3",
        nombre: "Barrio del Carmen",
        pagina: 6,
      },
    ],
  },
  {
    id: 4,
    barrios: [
      {
        id: "4.1",
        nombre: "Monte María Cristina",
        pagina: 7,
      },
      {
        id: "4.2",
        nombre: "Polígono Residencial La Paz",
        pagina: 8,
      },
      {
        id: "4.3",
        nombre: "Barrio Hebreo y Tiro Nacional",
        pagina: 9,
      },
    ],
  },
  {
    id: 5,
    barrios: [
      {
        id: "5.1",
        nombre: "Barrio de Colón",
        pagina: 10,
      },
      {
        id: "5.2",
        nombre: "Barrio de Cabrerizas",
        pagina: 11,
      },
      {
        id: "5.3",
        nombre: "Batería Jota",
        pagina: 12,
      },
      {
        id: "5.4",
        nombre: "Hernán Cortés y Las Palmeras",
        pagina: 26,
      },
      {
        id: "5.5",
        nombre: "Los Pinares, Reina Regente y La Cañada",
        pagina: 13,
      },
    ],
  },
  {
    id: 6,
    barrios: [
      {
        id: "6.1",
        nombre: "Concepción Arenal",
        pagina: 14,
      },
      {
        id: "6.2",
        nombre: "Isaac Peral",
        pagina: 15,
      },
    ],
  },
  {
    id: 7,
    barrios: [
      {
        id: "7.1",
        nombre: "Barrio del Real",
        pagina: 16,
      },
      {
        id: "7.2",
        nombre: "Polígono del SEPES",
        pagina: 17,
      },
    ],
  },
  {
    id: 8,
    barrios: [
      {
        id: "8.1",
        nombre: "General Sanjurjo y Minas del Rif",
        pagina: 18,
      },
      {
        id: "8.2",
        nombre: "Barrio del Industrial",
        pagina: 19,
      },
      {
        id: "8.3",
        nombre: "Urbanización Lomeña",
        pagina: 20,
      },
      {
        id: "8.4",
        nombre: "Barrio de la Libertad",
        pagina: 21,
      },
      {
        id: "8.5",
        nombre: "Barrio de Alfonso XIII",
        pagina: 22,
      },
      {
        id: "8.6",
        nombre: "Barriada de Alfonso XIII",
        pagina: 23,
      },
      {
        id: "8.7",
        nombre: "Barrio de las Victorias",
        pagina: 24,
      },
      {
        id: "8.8",
        nombre: "Jardines del Mar, Iberpuerto, Farhana, La Quinta y La Constitución",
        pagina: 25,
      },
    ],
  },
];

const todosBarrios = distritos.flatMap(
  (distrito) =>
    distrito.barrios.map((barrio) => ({
      distrito,
      barrio,
    }))
);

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
  boxShadow: "0 5px 18px rgba(20,43,64,0.06)",
} as const;

function normalizar(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function VisorPlano({
  barrio,
  cerrar,
}: {
  barrio: Barrio;
  cerrar: () => void;
}) {
  const [url, setUrl] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [ampliado, setAmpliado] = useState(false);

  const archivo = `plano-${barrio.id}.pdf`;

  useEffect(() => {
    let activo = true;

    async function cargarPlano() {
      setCargando(true);
      setError("");
      setUrl("");

      try {
        if (barrio.pagina === 0) {
          throw new Error(
            "El plano de este barrio todavía no está disponible."
          );
        }

        const supabase = obtenerSupabase();

        const {
          data: { user },
          error: errorUsuario,
        } = await supabase.auth.getUser();

        if (errorUsuario || !user) {
          throw new Error(
            "Debes iniciar sesión para consultar los planos."
          );
        }

        const {
          data: autorizado,
          error: errorPermiso,
        } = await supabase.rpc(
          "tiene_acceso",
          {
            plataforma: "callejero",
          }
        );

        if (errorPermiso || autorizado !== true) {
          throw new Error(
            "Tu cuenta no tiene permiso para consultar este plano."
          );
        }

        const {
          data,
          error: errorArchivo,
        } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(archivo, 600);

        if (errorArchivo || !data?.signedUrl) {
          throw new Error(
            "No se ha podido abrir " +
              archivo +
              ". Comprueba que está subido a Supabase."
          );
        }

        if (!activo) return;

        setUrl(data.signedUrl);
      } catch (e) {
        if (!activo) return;

        setError(
          e instanceof Error
            ? e.message
            : "No se ha podido cargar el plano."
        );
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void cargarPlano();

    return () => {
      activo = false;
    };
  }, [archivo, barrio.pagina, revision]);

  useEffect(() => {
    if (!ampliado) return;

    const anterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function alPulsar(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAmpliado(false);
      }
    }

    window.addEventListener("keydown", alPulsar);

    return () => {
      document.body.style.overflow = anterior;

      window.removeEventListener(
        "keydown",
        alPulsar
      );
    };
  }, [ampliado]);

  return (
    <div
      style={{
        ...tarjeta,
        position: ampliado ? "fixed" : "relative",
        inset: ampliado ? 0 : undefined,
        zIndex: ampliado ? 99999 : undefined,
        overflow: ampliado ? "auto" : "hidden",
        borderRadius: ampliado ? 0 : 16,
      }}
    >
      <div
        style={{
          background: azul,
          color: "#ffffff",
          borderRadius: 12,
          padding: 18,
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 15,
        }}
      >
        <FileText size={30} color={doradoClaro} />

        <div style={{ flex: 1 }}>
          <small
            style={{
              color: doradoClaro,
              fontWeight: 800,
              letterSpacing: 1,
            }}
          >
            PLANO DE LA ACADEMIA
          </small>

          <h3
            style={{
              color: "#ffffff",
              margin: "6px 0",
            }}
          >
            {barrio.nombre}
          </h3>

          <small>Zona {barrio.id}</small>
        </div>

        <button
          onClick={cerrar}
          style={boton}
          aria-label="Cerrar plano"
        >
          <X size={20} />
        </button>
      </div>

      {cargando && (
        <div
          style={{
            padding: 40,
            textAlign: "center",
          }}
        >
          <RefreshCw size={30} color={dorado} />

          <h3>Cargando tu plano...</h3>
        </div>
      )}

      {error && (
        <div
          style={{
            background: "#fff1f1",
            color: "#a83232",
            padding: 20,
            borderRadius: 12,
            textAlign: "center",
          }}
        >
          <h3>No se ha podido abrir el plano</h3>

          <p>{error}</p>

          <button
            onClick={() =>
              setRevision((n) => n + 1)
            }
            style={boton}
          >
            <RefreshCw size={17} />
            Volver a intentar
          </button>
        </div>
      )}

      {!cargando && !error && url && (
        <>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 14,
            }}
          >
            <button
              onClick={() =>
                setAmpliado(!ampliado)
              }
              style={boton}
            >
              <Maximize size={17} />

              {ampliado
                ? "Reducir pantalla"
                : "Pantalla completa"}
            </button>

            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                ...boton,
                textDecoration: "none",
              }}
            >
              <ExternalLink size={17} />
              Abrir PDF
            </a>

            <button
              onClick={() =>
                setRevision((n) => n + 1)
              }
              style={{
                ...boton,
                background: "#f4efe5",
                color: azul,
              }}
            >
              <RefreshCw size={17} />
              Recargar
            </button>
          </div>

          <iframe
            key={url}
            src={url + "#view=FitH"}
            title={"Plano de " + barrio.nombre}
            referrerPolicy="no-referrer"
            style={{
              width: "100%",
              height: ampliado
                ? "calc(100dvh - 230px)"
                : "75vh",
              minHeight: 350,
              border: "1px solid #d9dfe5",
              borderRadius: 10,
              background: "#eeeeee",
            }}
          />

          <p
            style={{
              color: "#64748b",
              fontSize: 13,
              lineHeight: 1.6,
            }}
          >
            Utiliza los controles del visor
            para ampliar o reducir el plano.
            Si tu navegador no permite
            visualizarlo, pulsa Abrir PDF.
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "#39734c",
              fontSize: 12,
            }}
          >
            <ShieldCheck size={18} />
            Documento privado · Acceso autorizado
          </div>
        </>
      )}
    </div>
  );
}

export default function DistritosMelilla() {
  const [distrito, setDistrito] =
    useState<Distrito | null>(null);

  const [barrio, setBarrio] =
    useState<Barrio | null>(null);

  const [busqueda, setBusqueda] = useState("");

  const [actividad, setActividad] =
    useState<Actividad | null>(null);

  const [buscarCalle, setBuscarCalle] =
    useState("");

  const calles = barrio
    ? obtenerCallesDistrito(barrio.id)
    : [];

  const totalCalles = barrio
    ? contarCallesDistrito(barrio.id)
    : 0;

  const callesLocalizables = calles.filter(
    (calle) => calle.nombresMapa.length > 0
  ).length;

  const totalPlanos = todosBarrios.filter(
    (item) => item.barrio.pagina > 0
  ).length;

  const totalRegistradas = todosBarrios.reduce(
    (total, item) =>
      total + contarCallesDistrito(item.barrio.id),
    0
  );

  function subirArriba() {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function abrirDistrito(item: Distrito) {
    setDistrito(item);
    setBarrio(null);
    setActividad(null);
    setBusqueda("");
    setBuscarCalle("");
    subirArriba();
  }

  function abrirBarrio(
    grupo: Distrito,
    item: Barrio
  ) {
    setDistrito(grupo);
    setBarrio(item);
    setActividad(null);
    setBusqueda("");
    setBuscarCalle("");
    subirArriba();
  }

  function cerrarActividad() {
    setActividad(null);
    setBuscarCalle("");
    subirArriba();
  }

  function volver() {
    if (actividad) {
      if (
        actividad === "practicar" ||
        actividad === "simulacro"
      ) {
        if (
          !window.confirm(
            "¿Quieres salir de esta sesión de estudio?"
          )
        ) {
          return;
        }
      }

      setActividad(null);
    } else if (barrio) {
      setBarrio(null);
    } else {
      setDistrito(null);
    }

    setBusqueda("");
    setBuscarCalle("");
    subirArriba();
  }

  const resultadosBusqueda = todosBarrios.filter(
    (item) =>
      normalizar(
        item.barrio.id +
          " " +
          item.barrio.nombre +
          " distrito " +
          item.distrito.id
      ).includes(normalizar(busqueda))
  );

  const callesFiltradas = calles.filter(
    (calle) =>
      normalizar(calle.nombre).includes(
        normalizar(buscarCalle)
      )
  );

  const actividades = [
    {
      id: "plano" as const,
      titulo: "Plano de la academia",
      descripcion:
        "Consulta el plano original de este barrio y amplíalo para estudiar.",
      icono: FileText,
      activo: !!barrio && barrio.pagina > 0,
      texto: "Ver plano",
    },
    {
      id: "mapa" as const,
      titulo: "Explorar el barrio",
      descripcion:
        "Localiza las calles del barrio en el mapa real interactivo.",
      icono: Map,
      activo: callesLocalizables > 0,
      texto: "Explorar mapa",
    },
    {
      id: "listado" as const,
      titulo: "Listado de calles",
      descripcion:
        "Estudia todos los nombres recogidos en el listado de la academia.",
      icono: BookOpen,
      activo: totalCalles > 0,
      texto: "Ver calles",
    },
    {
      id: "practicar" as const,
      titulo: "Practicar calles",
      descripcion:
        "Identifica las calles señaladas con pistas y corrección inmediata.",
      icono: GraduationCap,
      activo: callesLocalizables > 0,
      texto: "Comenzar práctica",
    },
    {
      id: "simulacro" as const,
      titulo: "Simulacro del barrio",
      descripcion:
        "Pon a prueba tus conocimientos con un examen de esta zona.",
      icono: ClipboardCheck,
      activo: false,
      texto: "Comenzar simulacro",
    },
  ];

  return (
    <div
      className="distritos-melilla"
      style={{
        display: "grid",
        gap: 20,
      }}
    >
      <style>{`
        .distritos-melilla .rejilla {
          display: grid;
          grid-template-columns:
            repeat(auto-fit,minmax(240px,1fr));
          gap: 16px;
        }

        .distritos-melilla .tarjeta-interactiva {
          transition:
            transform .2s ease,
            box-shadow .2s ease;
        }

        .distritos-melilla .tarjeta-interactiva:hover {
          transform: translateY(-4px);
          box-shadow:
            0 10px 24px rgba(20,43,64,.13)
            !important;
        }

        @media(max-width:550px) {
          .distritos-melilla .rejilla {
            grid-template-columns: 1fr;
          }
        }

        @media(prefers-reduced-motion:reduce) {
          .distritos-melilla .tarjeta-interactiva {
            transition: none;
          }

          .distritos-melilla .tarjeta-interactiva:hover {
            transform: none;
          }
        }
      `}</style>

      <div
        style={{
          background:
            "linear-gradient(135deg,#142b40,#244b68)",
          color: "#ffffff",
          borderRadius: 20,
          padding: 24,
          textAlign: "center",
          border: "1px solid " + dorado,
        }}
      >
        <Layers size={34} color={doradoClaro} />

        <p
          style={{
            color: doradoClaro,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 3,
          }}
        >
          CONOCE TU CIUDAD
        </p>

        <h2
          style={{
            color: "#ffffff",
            margin: "8px 0",
          }}
        >
          Estudio por distritos y barrios
        </h2>

        <p style={{ color: "#dce5ed" }}>
          Aprende Melilla zona a zona,
          calle a calle.
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 25,
            marginTop: 18,
          }}
        >
          {[
            {
              valor: distritos.length,
              titulo: "Distritos",
            },
            {
              valor: todosBarrios.length,
              titulo: "Zonas",
            },
            {
              valor: totalPlanos,
              titulo: "Planos",
            },
            {
              valor: totalRegistradas,
              titulo: "Vías registradas",
            },
          ].map((item) => (
            <div key={item.titulo}>
              <div
                style={{
                  fontSize: 29,
                  fontWeight: 800,
                  color: doradoClaro,
                }}
              >
                {item.valor}
              </div>

              <small>{item.titulo}</small>
            </div>
          ))}
        </div>
      </div>

      {distrito && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 12,
          }}
        >
          <button
            onClick={volver}
            style={boton}
          >
            <ArrowLeft size={18} />

            {actividad
              ? "Volver al barrio"
              : barrio
              ? "Volver al distrito"
              : "Todos los distritos"}
          </button>

          <small
            style={{
              color: dorado,
              fontWeight: 800,
            }}
          >
            Distrito {distrito.id}
            {barrio
              ? " / " + barrio.nombre
              : ""}
          </small>
        </div>
      )}

      {!distrito && (
        <>
          <div
            style={{
              ...tarjeta,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: 14,
            }}
          >
            <Search size={23} color={dorado} />

            <input
              value={busqueda}
              onChange={(e) =>
                setBusqueda(e.target.value)
              }
              placeholder="Buscar barrio o distrito..."
              style={{
                width: "100%",
                minWidth: 0,
                padding: 8,
                border: "none",
                outline: "none",
                fontSize: 16,
                color: azul,
                background: "transparent",
              }}
            />

            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                style={boton}
              >
                Limpiar
              </button>
            )}
          </div>

          {busqueda.trim() ? (
            <>
              <h3>Resultados de búsqueda</h3>

              {!resultadosBusqueda.length && (
                <p>No se han encontrado barrios.</p>
              )}

              <div className="rejilla">
                {resultadosBusqueda.map(
                  (item) => (
                    <button
                      key={item.barrio.id}
                      className="tarjeta-interactiva"
                      onClick={() =>
                        abrirBarrio(
                          item.distrito,
                          item.barrio
                        )
                      }
                      style={{
                        ...tarjeta,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <MapPin
                        size={25}
                        color={dorado}
                      />

                      <p
                        style={{
                          color: dorado,
                          fontWeight: 800,
                        }}
                      >
                        ZONA {item.barrio.id}
                      </p>

                      <h3>{item.barrio.nombre}</h3>

                      <span>Entrar en la zona →</span>
                    </button>
                  )
                )}
              </div>
            </>
          ) : (
            <>
              <h2 style={{ color: azul }}>
                Selecciona un distrito
              </h2>

              <div className="rejilla">
                {distritos.map((item) => (
                  <button
                    key={item.id}
                    className="tarjeta-interactiva"
                    onClick={() =>
                      abrirDistrito(item)
                    }
                    style={{
                      ...tarjeta,
                      cursor: "pointer",
                      textAlign: "left",
                      borderTop:
                        "4px solid " + dorado,
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent:
                          "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          background: azul,
                          color: doradoClaro,
                          width: 54,
                          height: 54,
                          borderRadius: 12,
                          display: "grid",
                          placeItems: "center",
                          fontSize: 25,
                          fontWeight: 800,
                        }}
                      >
                        {String(item.id).padStart(
                          2,
                          "0"
                        )}
                      </div>

                      <Map size={28} color={dorado} />
                    </div>

                    <h2
                      style={{
                        color: azul,
                        margin: 0,
                      }}
                    >
                      Distrito {item.id}
                    </h2>

                    <small
                      style={{
                        color: dorado,
                        fontWeight: 800,
                      }}
                    >
                      {item.barrios.length} zonas
                    </small>

                    <div
                      style={{
                        display: "grid",
                        gap: 8,
                        flex: 1,
                      }}
                    >
                      {item.barrios.map((zona) => (
                        <div
                          key={zona.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 7,
                            color: "#526477",
                            fontSize: 13,
                          }}
                        >
                          <MapPin
                            size={14}
                            color={dorado}
                            style={{ flexShrink: 0 }}
                          />

                          {zona.nombre}
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        background: "#f4efe5",
                        borderRadius: 9,
                        padding: 12,
                        display: "flex",
                        justifyContent:
                          "space-between",
                        alignItems: "center",
                        fontWeight: 800,
                      }}
                    >
                      Explorar distrito

                      <ChevronRight
                        size={18}
                        color={dorado}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {distrito && !barrio && (
        <>
          <div
            style={{
              ...tarjeta,
              background: "#f5eddc",
            }}
          >
            <h2>Distrito {distrito.id}</h2>

            <p>
              Selecciona el barrio que quieres
              estudiar.
            </p>
          </div>

          <div className="rejilla">
            {distrito.barrios.map((item) => (
              <button
                key={item.id}
                className="tarjeta-interactiva"
                onClick={() =>
                  abrirBarrio(distrito, item)
                }
                style={{
                  ...tarjeta,
                  textAlign: "left",
                  cursor: "pointer",
                  display: "grid",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent:
                      "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      background: azul,
                      color: doradoClaro,
                      padding: "8px 13px",
                      borderRadius: 8,
                      fontWeight: 800,
                    }}
                  >
                    {item.id}
                  </span>

                  <MapPin size={25} color={dorado} />
                </div>

                <h3
                  style={{
                    color: azul,
                    margin: 0,
                  }}
                >
                  {item.nombre}
                </h3>

                <small
                  style={{
                    color:
                      item.pagina > 0
                        ? "#39734c"
                        : "#718096",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <FileText size={15} />

                  {item.pagina > 0
                    ? "Plano disponible"
                    : "Plano pendiente"}
                </small>

                <small
                  style={{
                    color: "#39734c",
                    fontWeight: 700,
                  }}
                >
                  {contarCallesDistrito(item.id)}
                  {" vías registradas"}
                </small>

                <div
                  style={{
                    color: dorado,
                    fontWeight: 800,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  Entrar en la zona
                  <ChevronRight size={18} />
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {distrito && barrio && (
        <>
          <div
            style={{
              ...tarjeta,
              background: "#f5eddc",
              borderColor: dorado,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                color: dorado,
              }}
            >
              <MapPin size={24} />

              <strong>
                DISTRITO {distrito.id}
                {" · "}
                ZONA {barrio.id}
              </strong>
            </div>

            <h2 style={{ color: azul }}>
              {barrio.nombre}
            </h2>

            <p>
              {totalCalles} vías registradas
              en el catálogo de la academia.
            </p>
          </div>

          {actividad === "plano" ? (
            <VisorPlano
              key={barrio.id}
              barrio={barrio}
              cerrar={cerrarActividad}
            />
          ) : actividad === "mapa" ? (
            <MapaDistrito
              key={barrio.id}
              barrioId={barrio.id}
              nombreBarrio={barrio.nombre}
              modo="mapa"
              cerrar={cerrarActividad}
            />
          ) : actividad === "practicar" ? (
            <PracticaDistrito
              key={barrio.id}
              barrioId={barrio.id}
              nombreBarrio={barrio.nombre}
              modo="practicar"
              cerrar={cerrarActividad}
            />
          ) : actividad === "listado" ? (
            <div style={tarjeta}>
              <h2>
                Listado de calles
              </h2>

              <p>
                Consulta todas las vías
                registradas en este barrio.
              </p>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 20,
                }}
              >
                <Search size={22} color={dorado} />

                <input
                  value={buscarCalle}
                  onChange={(e) =>
                    setBuscarCalle(e.target.value)
                  }
                  placeholder="Buscar una calle..."
                  style={{
                    width: "100%",
                    padding: 12,
                    border: "1px solid " + dorado,
                    borderRadius: 9,
                    color: azul,
                    fontSize: 16,
                  }}
                />
              </div>

              <p
                style={{
                  color: dorado,
                  fontWeight: 800,
                }}
              >
                {callesFiltradas.length} de{" "}
                {totalCalles} vías
              </p>

              {!callesFiltradas.length && (
                <p>No se han encontrado calles.</p>
              )}

              <div
                style={{
                  display: "grid",
                  gap: 8,
                }}
              >
                {callesFiltradas.map(
                  (calle, indice) => (
                    <div
                      key={calle.nombre + indice}
                      style={{
                        background:
                          indice % 2 === 0
                            ? "#f5efe4"
                            : "#ffffff",
                        border: "1px solid #e3d8c4",
                        borderRadius: 9,
                        padding: 14,
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <span
                        style={{
                          color: dorado,
                          fontWeight: 800,
                          minWidth: 25,
                        }}
                      >
                        {indice + 1}
                      </span>

                      <strong
                        style={{
                          color: azul,
                          flex: 1,
                        }}
                      >
                        {calle.nombre}
                      </strong>

                      {calle.nombresMapa.length > 0 && (
                        <MapPin
                          size={18}
                          color={dorado}
                        />
                      )}
                    </div>
                  )
                )}
              </div>

              <p
                style={{
                  color: "#718096",
                  fontSize: 13,
                  lineHeight: 1.7,
                }}
              >
                Las denominaciones y las
                correspondencias cartográficas
                están pendientes de revisión
                definitiva.
              </p>

              {callesLocalizables > 0 && (
                <button
                  onClick={() => {
                    setActividad("mapa");
                    subirArriba();
                  }}
                  style={boton}
                >
                  <Map size={18} />
                  Explorar calles en el mapa
                </button>
              )}
            </div>
          ) : (
            <>
              <div
                style={{
                  ...tarjeta,
                  background: "#fffaf0",
                  fontSize: 14,
                  lineHeight: 1.7,
                }}
              >
                <strong>
                  Tu zona de estudio
                </strong>

                <p>
                  Consulta los planos de tu
                  academia, estudia los nombres
                  y practica las calles
                  disponibles en el mapa.
                  Los simulacros definitivos
                  se activarán tras revisar
                  la clasificación.
                </p>
              </div>

              <div className="rejilla">
                {actividades.map((item) => {
                  const Icono = item.icono;

                  return (
                    <div
                      key={item.id}
                      className={
                        item.activo
                          ? "tarjeta-interactiva"
                          : undefined
                      }
                      style={{
                        ...tarjeta,
                        display: "grid",
                        gap: 12,
                        background: item.activo
                          ? "#fffcf5"
                          : "#ffffff",
                        borderColor: item.activo
                          ? dorado
                          : "#e3d8c4",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent:
                            "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div
                          style={{
                            background: azul,
                            color: doradoClaro,
                            borderRadius: 12,
                            width: 48,
                            height: 48,
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          <Icono size={25} />
                        </div>

                        {item.activo ? (
                          <span
                            style={{
                              background: "#e8f4eb",
                              color: "#39734c",
                              borderRadius: 20,
                              padding: "6px 10px",
                              fontSize: 10,
                              fontWeight: 800,
                            }}
                          >
                            DISPONIBLE
                          </span>
                        ) : (
                          <Lock
                            size={18}
                            color="#a0a9b2"
                          />
                        )}
                      </div>

                      <h3
                        style={{
                          color: azul,
                          margin: 0,
                        }}
                      >
                        {item.titulo}
                      </h3>

                      <p
                        style={{
                          color: "#718096",
                          fontSize: 14,
                          lineHeight: 1.6,
                        }}
                      >
                        {item.descripcion}
                      </p>

                      <button
                        disabled={!item.activo}
                        onClick={() => {
                          if (!item.activo) return;

                          setActividad(item.id);
                          subirArriba();
                        }}
                        style={{
                          ...boton,
                          background: item.activo
                            ? azul
                            : "#f0f1f3",
                          color: item.activo
                            ? "#ffffff"
                            : "#718096",
                          cursor: item.activo
                            ? "pointer"
                            : "not-allowed",
                        }}
                      >
                        {item.activo ? (
                          <>
                            <Icono size={17} />
                            {item.texto}
                          </>
                        ) : (
                          <>
                            <Lock size={15} />

                            {item.id === "plano"
                              ? "Plano pendiente"
                              : "Próximamente"}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      <div
        style={{
          background: azul,
          color: "#ffffff",
          padding: 28,
          borderRadius: 18,
          textAlign: "center",
          border: "1px solid " + dorado,
        }}
      >
        <Heart size={27} color={doradoClaro} />

        <h3 style={{ color: doradoClaro }}>
          Cada calle, un paso más.
        </h3>

        <p
          style={{
            lineHeight: 1.7,
            color: "#e5eaf0",
          }}
        >
          No necesitas aprender toda la ciudad
          en un solo día. Barrio a barrio,
          calle a calle, estarás más cerca
          de conseguir tu plaza.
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

      <small
        style={{
          textAlign: "center",
          color: "#718096",
          lineHeight: 1.6,
        }}
      >
        Organización basada en los listados
        y planos facilitados por la academia.
      </small>
    </div>
  );
}
