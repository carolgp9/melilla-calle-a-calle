
"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";

import { obtenerSupabase } from "./AccesoPrivado";
import {
  distritoDisponible,
  contarCallesDistrito,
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
  {
    ssr: false,
    loading: () => (
      <p>Cargando mapa interactivo...</p>
    ),
  }
);

const azul = "#142b40";
const dorado = "#b4955d";
const doradoClaro = "#e5c997";

const BUCKET = "planos-melilla";
const ARCHIVO =
  "Callejero_Melilla_Academia_completo.pdf";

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
        id: "5.5",
        nombre:
          "Los Pinares, Reina Regente y La Cañada",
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
        nombre: "Barrio de la Victoria",
        pagina: 24,
      },
      {
        id: "8.8",
        nombre: "La Quinta",
        pagina: 25,
      },
    ],
  },
];

const todosBarrios = distritos.flatMap(
  (grupo) =>
    grupo.barrios.map((barrio) => ({
      distrito: grupo,
      barrio,
    }))
);

const totalBarrios = todosBarrios.length;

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

  const contenedor =
    useRef<HTMLDivElement>(null);

  useEffect(() => {
    let activo = true;

    async function cargarPlano() {
      setCargando(true);
      setError("");
      setUrl("");

      try {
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

        if (
          errorPermiso ||
          autorizado !== true
        ) {
          throw new Error(
            "Tu cuenta no tiene permiso para consultar este documento."
          );
        }

        const {
          data,
          error: errorArchivo,
        } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(ARCHIVO, 600);

        if (
          errorArchivo ||
          !data?.signedUrl
        ) {
          throw new Error(
            "No se ha podido abrir el PDF. Comprueba los permisos y el archivo de Supabase."
          );
        }

        if (!activo) return;

        setUrl(
          data.signedUrl +
            "#page=" +
            barrio.pagina +
            "&view=FitH"
        );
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
  }, [barrio.pagina, revision]);

  useEffect(() => {
    contenedor.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  useEffect(() => {
    if (!ampliado) return;

    const anterior =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function alPulsar(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAmpliado(false);
      }
    }

    window.addEventListener(
      "keydown",
      alPulsar
    );

    return () => {
      document.body.style.overflow =
        anterior;

      window.removeEventListener(
        "keydown",
        alPulsar
      );
    };
  }, [ampliado]);

  return (
    <div
      ref={contenedor}
      style={{
        ...tarjeta,
        padding: ampliado ? 14 : 18,
        position: ampliado
          ? "fixed"
          : "relative",
        inset: ampliado ? 0 : undefined,
        zIndex: ampliado ? 99999 : undefined,
        overflow: ampliado
          ? "auto"
          : "hidden",
        borderRadius: ampliado ? 0 : 18,
        scrollMarginTop: 15,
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
        <FileText
          size={30}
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

          <small>
            Página {barrio.pagina} de{" "}
            {totalBarrios}
          </small>
        </div>

        <button
          onClick={cerrar}
          style={{
            ...boton,
            padding: 10,
          }}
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
          <RefreshCw
            size={32}
            color={dorado}
          />

          <h3>Cargando tu plano...</h3>

          <p>
            Comprobando el acceso al
            documento privado.
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            padding: 22,
            borderRadius: 12,
            background: "#fff1f1",
            color: "#a83232",
            textAlign: "center",
          }}
        >
          <h3>
            No se ha podido abrir el plano
          </h3>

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
              gap: 9,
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
            src={url}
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
            Puedes ampliar el mapa utilizando
            los controles del visor PDF.
            Si tu navegador no muestra
            directamente la página correcta,
            selecciona la página{" "}
            <strong>{barrio.pagina}</strong>.
            En móviles, también puedes
            utilizar el botón Abrir PDF.
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "#39734c",
              fontSize: 12,
              flexWrap: "wrap",
            }}
          >
            <ShieldCheck size={18} />
            Documento privado · Acceso
            temporal autorizado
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

  const [busqueda, setBusqueda] =
    useState("");

  const [actividadActual, setActividadActual] =
    useState<Actividad | null>(null);

  const zonaDisponible = barrio
    ? distritoDisponible(barrio.id)
    : false;

  const totalCalles = barrio
    ? contarCallesDistrito(barrio.id)
    : 0;

  const zonasClasificadas =
    todosBarrios.filter((item) =>
      distritoDisponible(item.barrio.id)
    ).length;

  function subirArriba() {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function abrirDistrito(item: Distrito) {
    setDistrito(item);
    setBarrio(null);
    setBusqueda("");
    setActividadActual(null);
    subirArriba();
  }

  function abrirBarrio(
    grupo: Distrito,
    item: Barrio
  ) {
    setDistrito(grupo);
    setBarrio(item);
    setBusqueda("");
    setActividadActual(null);
    subirArriba();
  }

  function cerrarActividad() {
    setActividadActual(null);
    subirArriba();
  }

  function volver() {
    if (actividadActual) {
      setActividadActual(null);
    } else if (barrio) {
      setBarrio(null);
    } else {
      setDistrito(null);
    }

    setBusqueda("");
    subirArriba();
  }

  const resultadosBusqueda =
    todosBarrios.filter((item) =>
      normalizar(
        item.barrio.id +
          " " +
          item.barrio.nombre +
          " distrito " +
          item.distrito.id
      ).includes(normalizar(busqueda))
    );

  const actividades = [
    {
      id: "plano" as const,
      titulo: "Plano de la academia",
      descripcion:
        "Consulta el plano de esta zona, amplíalo y estudia los nombres de sus calles.",
      icono: FileText,
      activo: true,
      textoBoton: "Ver plano",
    },
    {
      id: "mapa" as const,
      titulo: "Explorar el barrio",
      descripcion:
        "Recorre sus calles en el mapa real interactivo y aprende a localizarlas.",
      icono: Map,
      activo: zonaDisponible,
      textoBoton: "Explorar mapa",
    },
    {
      id: "listado" as const,
      titulo: "Listado de calles",
      descripcion:
        "Consulta los nombres completos, busca una calle y localízala en el mapa.",
      icono: BookOpen,
      activo: zonaDisponible,
      textoBoton: "Ver calles",
    },
    {
      id: "practicar" as const,
      titulo: "Practicar calles",
      descripcion:
        "Identifica las calles señaladas en el mapa.",
      icono: GraduationCap,
      activo: false,
      textoBoton: "Comenzar práctica",
    },
    {
      id: "simulacro" as const,
      titulo: "Simulacro del barrio",
      descripcion:
        "Pon a prueba tus conocimientos de esta zona.",
      icono: ClipboardCheck,
      activo: false,
      textoBoton: "Comenzar simulacro",
    },
  ];

  return (
    <div
      className="distritos-melilla"
      style={{
        display: "grid",
        gap: 22,
      }}
    >
      <style>{`
        .distritos-melilla .tarjeta-distrito {
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            border-color 0.2s ease;
        }

        .distritos-melilla .tarjeta-distrito:hover {
          transform: translateY(-4px);
          border-color: #b4955d !important;
          box-shadow:
            0 10px 24px rgba(20,43,64,0.13)
            !important;
        }

        .distritos-melilla .rejilla-distritos {
          display: grid;
          grid-template-columns:
            repeat(auto-fit,minmax(240px,1fr));
          gap: 18px;
        }

        .distritos-melilla .rejilla-barrios {
          display: grid;
          grid-template-columns:
            repeat(auto-fit,minmax(240px,1fr));
          gap: 15px;
        }

        @media (max-width: 550px) {
          .distritos-melilla .rejilla-distritos,
          .distritos-melilla .rejilla-barrios {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .distritos-melilla .tarjeta-distrito {
            transition: none;
          }

          .distritos-melilla .tarjeta-distrito:hover {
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
        <Layers
          size={34}
          color={doradoClaro}
        />

        <p
          style={{
            color: doradoClaro,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 3,
            margin: "10px 0",
          }}
        >
          CONOCE TU CIUDAD
        </p>

        <h2
          style={{
            color: "#ffffff",
            fontSize: "clamp(23px,4vw,30px)",
            margin: "8px 0",
          }}
        >
          Estudio por distritos y barrios
        </h2>

        <p
          style={{
            color: "#dce5ed",
            lineHeight: 1.6,
          }}
        >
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
              valor: totalBarrios,
              titulo: "Planos disponibles",
            },
            {
              valor: zonasClasificadas,
              titulo: "Zonas con calles",
            },
          ].map((item) => (
            <div key={item.titulo}>
              <div
                style={{
                  fontSize: 30,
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

      {(distrito || barrio) && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 10,
          }}
        >
          <button
            onClick={volver}
            style={boton}
          >
            <ArrowLeft size={18} />

            {actividadActual
              ? "Volver al barrio"
              : barrio
              ? "Volver al distrito"
              : "Todos los distritos"}
          </button>

          <small
            style={{
              color: dorado,
              fontWeight: 700,
            }}
          >
            Distrito {distrito?.id}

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
            <Search
              size={23}
              color={dorado}
              style={{ flexShrink: 0 }}
            />

            <input
              value={busqueda}
              onChange={(e) =>
                setBusqueda(e.target.value)
              }
              placeholder="Buscar un barrio o distrito..."
              aria-label="Buscar barrio o distrito"
              style={{
                width: "100%",
                minWidth: 0,
                border: "none",
                background: "transparent",
                outline: "none",
                fontSize: 16,
                color: azul,
                padding: 8,
              }}
            />

            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                style={{
                  ...boton,
                  padding: "7px 10px",
                  fontSize: 12,
                }}
              >
                Limpiar
              </button>
            )}
          </div>

          {busqueda.trim() ? (
            <>
              <h3 style={{ color: azul }}>
                Resultados de búsqueda
              </h3>

              {!resultadosBusqueda.length && (
                <p>
                  No se han encontrado barrios
                  con ese nombre.
                </p>
              )}

              <div className="rejilla-barrios">
                {resultadosBusqueda.map(
                  (resultado) => (
                    <button
                      key={resultado.barrio.id}
                      className="tarjeta-distrito"
                      onClick={() =>
                        abrirBarrio(
                          resultado.distrito,
                          resultado.barrio
                        )
                      }
                      style={{
                        ...tarjeta,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <MapPin
                        size={24}
                        color={dorado}
                      />

                      <p
                        style={{
                          color: dorado,
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        DISTRITO{" "}
                        {resultado.distrito.id}
                        {" · "}
                        {resultado.barrio.id}
                      </p>

                      <h3>
                        {resultado.barrio.nombre}
                      </h3>

                      <span>Ver zona →</span>
                    </button>
                  )
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <h2 style={{ color: azul }}>
                  Selecciona un distrito
                </h2>

                <p style={{ color: "#718096" }}>
                  Elige la zona que quieres
                  estudiar hoy.
                </p>
              </div>

              <div className="rejilla-distritos">
                {distritos.map((item) => (
                  <button
                    key={item.id}
                    className="tarjeta-distrito"
                    onClick={() =>
                      abrirDistrito(item)
                    }
                    style={{
                      ...tarjeta,
                      cursor: "pointer",
                      textAlign: "left",
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                      borderTop:
                        "4px solid " + dorado,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          width: 54,
                          height: 54,
                          borderRadius: 13,
                          background: azul,
                          color: doradoClaro,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 26,
                          fontWeight: 800,
                        }}
                      >
                        {String(item.id).padStart(
                          2,
                          "0"
                        )}
                      </div>

                      <Map
                        size={27}
                        color={dorado}
                      />
                    </div>

                    <h2
                      style={{
                        color: azul,
                        margin: 0,
                        fontSize: 22,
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
                      {item.barrios.length}{" "}
                      {item.barrios.length === 1
                        ? "zona disponible"
                        : "zonas disponibles"}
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
                            lineHeight: 1.5,
                          }}
                        >
                          <MapPin
                            size={14}
                            color={dorado}
                            style={{
                              flexShrink: 0,
                            }}
                          />

                          {zona.nombre}
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        background: "#f4efe5",
                        borderRadius: 9,
                        padding: 12,
                        marginTop: 6,
                        fontWeight: 800,
                        color: azul,
                        fontSize: 14,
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
            <h2 style={{ color: azul }}>
              Distrito {distrito.id}
            </h2>

            <p>
              Selecciona el barrio o zona
              que quieres aprender.
            </p>
          </div>

          <div className="rejilla-barrios">
            {distrito.barrios.map((item) => (
              <button
                key={item.id}
                className="tarjeta-distrito"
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
                    justifyContent: "space-between",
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

                  <MapPin
                    size={25}
                    color={dorado}
                  />
                </div>

                <h3
                  style={{
                    margin: 0,
                    color: azul,
                  }}
                >
                  {item.nombre}
                </h3>

                <small
                  style={{
                    color: "#39734c",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <FileText size={15} />
                  Plano disponible
                </small>

                {distritoDisponible(item.id) && (
                  <small
                    style={{
                      color: "#39734c",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Map size={15} />

                    {contarCallesDistrito(item.id)}{" "}
                    calles registradas
                  </small>
                )}

                <div
                  style={{
                    color: dorado,
                    fontWeight: 700,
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

            <h2
              style={{
                color: azul,
                fontSize: 26,
              }}
            >
              {barrio.nombre}
            </h2>

            <p>
              Tu espacio de estudio
              dedicado a esta zona de Melilla.
            </p>
          </div>

          {actividadActual === "plano" ? (
            <VisorPlano
              key={barrio.id}
              barrio={barrio}
              cerrar={cerrarActividad}
            />
          ) : actividadActual === "mapa" ||
            actividadActual === "listado" ? (
            <MapaDistrito
              key={
                barrio.id +
                "-" +
                actividadActual
              }
              barrioId={barrio.id}
              nombreBarrio={barrio.nombre}
              modo={
                actividadActual === "listado"
                  ? "listado"
                  : "mapa"
              }
              cerrar={cerrarActividad}
            />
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
                  {zonaDisponible
                    ? "Tu zona de estudio ya está en marcha."
                    : "Tu plano ya está disponible."}
                </strong>

                {zonaDisponible ? (
                  <p>
                    Consulta el plano de tu academia,
                    explora el mapa real y estudia
                    las {totalCalles} calles y plazas
                    registradas inicialmente.
                    La clasificación está pendiente
                    de revisión definitiva.
                  </p>
                ) : (
                  <p>
                    Consulta el material de tu
                    academia y familiarízate con
                    las calles del barrio.
                    El mapa y el listado se activarán
                    cuando incorporemos sus calles.
                  </p>
                )}
              </div>

              <div className="rejilla-barrios">
                {actividades.map((actividad) => {
                  const Icono = actividad.icono;

                  return (
                    <div
                      key={actividad.id}
                      className={
                        actividad.activo
                          ? "tarjeta-distrito"
                          : undefined
                      }
                      style={{
                        ...tarjeta,
                        display: "grid",
                        gap: 12,
                        borderColor:
                          actividad.activo
                            ? dorado
                            : "#e3d8c4",
                        background:
                          actividad.activo
                            ? "#fffcf5"
                            : "#ffffff",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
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
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icono size={25} />
                        </div>

                        {actividad.activo ? (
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
                            size={17}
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
                        {actividad.titulo}
                      </h3>

                      <p
                        style={{
                          color: "#718096",
                          fontSize: 14,
                          lineHeight: 1.6,
                        }}
                      >
                        {actividad.descripcion}
                      </p>

                      <button
                        disabled={!actividad.activo}
                        onClick={() => {
                          if (!actividad.activo) return;

                          setActividadActual(
                            actividad.id
                          );

                          subirArriba();
                        }}
                        style={{
                          ...boton,
                          background:
                            actividad.activo
                              ? azul
                              : "#f0f1f3",
                          color:
                            actividad.activo
                              ? "#ffffff"
                              : "#718096",
                          border:
                            actividad.activo
                              ? "1px solid " + dorado
                              : "1px solid #e1e4e8",
                          cursor:
                            actividad.activo
                              ? "pointer"
                              : "not-allowed",
                        }}
                      >
                        {actividad.activo ? (
                          <>
                            <Icono size={17} />
                            {actividad.textoBoton}
                          </>
                        ) : (
                          <>
                            <Lock size={15} />
                            Próximamente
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
        <Heart
          size={27}
          color={doradoClaro}
        />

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
            fontSize: 22,
            color: doradoClaro,
          }}
        >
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
        Organización basada en los archivos
        de callejero facilitados por la academia.
      </small>
    </div>
  );
}
