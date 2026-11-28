
"use client";

import { useState } from "react";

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
} from "lucide-react";

const azul = "#142b40";
const dorado = "#b4955d";
const doradoClaro = "#e5c997";

type Barrio = {
  id: string;
  nombre: string;
};

type Distrito = {
  id: number;
  barrios: Barrio[];
};

const distritos: Distrito[] = [
  {
    id: 1,
    barrios: [
      {
        id: "1.2",
        nombre: "General Larrea",
      },
      {
        id: "1.3",
        nombre: "Ataque Seco",
      },
    ],
  },
  {
    id: 2,
    barrios: [
      {
        id: "2.1",
        nombre: "Héroes de España",
      },
      {
        id: "2.2",
        nombre: "General Gómez Jordana",
      },
      {
        id: "2.3",
        nombre: "Príncipe de Asturias",
      },
    ],
  },
  {
    id: 3,
    barrios: [
      {
        id: "3",
        nombre: "Barrio del Carmen",
      },
    ],
  },
  {
    id: 4,
    barrios: [
      {
        id: "4.1",
        nombre: "Monte María Cristina",
      },
      {
        id: "4.2",
        nombre: "Polígono Residencial La Paz",
      },
      {
        id: "4.3",
        nombre: "Barrio Hebreo y Tiro Nacional",
      },
    ],
  },
  {
    id: 5,
    barrios: [
      {
        id: "5.1",
        nombre: "Barrio de Colón",
      },
      {
        id: "5.2",
        nombre: "Barrio de Cabrerizas",
      },
      {
        id: "5.3",
        nombre: "Batería Jota",
      },
      {
        id: "5.5",
        nombre:
          "Los Pinares, Reina Regente y La Cañada",
      },
    ],
  },
  {
    id: 6,
    barrios: [
      {
        id: "6.1",
        nombre: "Concepción Arenal",
      },
      {
        id: "6.2",
        nombre: "Isaac Peral",
      },
    ],
  },
  {
    id: 7,
    barrios: [
      {
        id: "7.1",
        nombre: "Barrio del Real",
      },
      {
        id: "7.2",
        nombre: "Polígono del SEPES",
      },
    ],
  },
  {
    id: 8,
    barrios: [
      {
        id: "8.1",
        nombre: "General Sanjurjo y Minas del Rif",
      },
      {
        id: "8.2",
        nombre: "Barrio del Industrial",
      },
      {
        id: "8.3",
        nombre: "Urbanización Lomeña",
      },
      {
        id: "8.4",
        nombre: "Barrio de la Libertad",
      },
      {
        id: "8.5",
        nombre: "Barrio de Alfonso XIII",
      },
      {
        id: "8.6",
        nombre: "Barriada de Alfonso XIII",
      },
      {
        id: "8.7",
        nombre: "Barrio de la Victoria",
      },
      {
        id: "8.8",
        nombre: "La Quinta",
      },
    ],
  },
];

const totalBarrios = distritos.reduce(
  (total, distrito) =>
    total + distrito.barrios.length,
  0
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

export default function DistritosMelilla() {
  const [distrito, setDistrito] =
    useState<Distrito | null>(null);

  const [barrio, setBarrio] =
    useState<Barrio | null>(null);

  const [busqueda, setBusqueda] =
    useState("");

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
    subirArriba();
  }

  function abrirBarrio(
    grupo: Distrito,
    item: Barrio
  ) {
    setDistrito(grupo);
    setBarrio(item);
    setBusqueda("");
    subirArriba();
  }

  function volver() {
    if (barrio) {
      setBarrio(null);
    } else {
      setDistrito(null);
    }

    setBusqueda("");
    subirArriba();
  }

  const resultadosBusqueda = distritos.flatMap(
    (grupo) =>
      grupo.barrios
        .filter((item) =>
          normalizar(
            item.id +
            " " +
            item.nombre +
            " distrito " +
            grupo.id
          ).includes(normalizar(busqueda))
        )
        .map((item) => ({
          distrito: grupo,
          barrio: item,
        }))
  );

  const actividades = [
    {
      titulo: "Plano de la academia",
      descripcion:
        "Consulta el plano original de esta zona.",
      icono: FileText,
    },
    {
      titulo: "Explorar el barrio",
      descripcion:
        "Recorre sus calles en el mapa real interactivo.",
      icono: Map,
    },
    {
      titulo: "Listado de calles",
      descripcion:
        "Estudia los nombres de las calles de esta zona.",
      icono: BookOpen,
    },
    {
      titulo: "Practicar calles",
      descripcion:
        "Identifica las calles señaladas en el mapa.",
      icono: GraduationCap,
    },
    {
      titulo: "Simulacro del barrio",
      descripcion:
        "Pon a prueba tus conocimientos de esta zona.",
      icono: ClipboardCheck,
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
            repeat(auto-fit, minmax(240px, 1fr));
          gap: 18px;
        }

        .distritos-melilla .rejilla-barrios {
          display: grid;
          grid-template-columns:
            repeat(auto-fit, minmax(240px, 1fr));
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
          padding: 28,
          textAlign: "center",
          border: "1px solid " + dorado,
        }}
      >
        <Layers
          size={36}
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
            fontSize: "clamp(23px,4vw,32px)",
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
            gap: 35,
            marginTop: 22,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 30,
                fontWeight: 800,
                color: doradoClaro,
              }}
            >
              {distritos.length}
            </div>

            <small>Distritos</small>
          </div>

          <div
            style={{
              width: 1,
              background: dorado,
              opacity: 0.6,
            }}
          />

          <div>
            <div
              style={{
                fontSize: 30,
                fontWeight: 800,
                color: doradoClaro,
              }}
            >
              {totalBarrios}
            </div>

            <small>Planos de zonas</small>
          </div>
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
            {barrio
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
                onClick={() =>
                  setBusqueda("")
                }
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

                      <span>
                        Ver zona →
                      </span>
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
                        justifyContent:
                          "space-between",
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
                      {item.barrios.map(
                        (zona) => (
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
                        )
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent:
                          "space-between",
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

          <div
            style={{
              ...tarjeta,
              background: "#fffaf0",
              fontSize: 14,
              lineHeight: 1.7,
            }}
          >
            <strong>
              Estamos preparando esta zona.
            </strong>

            <p>
              Los planos y las calles se
              incorporarán progresivamente
              siguiendo el material de la
              academia.
            </p>
          </div>

          <div className="rejilla-barrios">
            {actividades.map((actividad) => {
              const Icono = actividad.icono;

              return (
                <div
                  key={actividad.titulo}
                  style={{
                    ...tarjeta,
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

                    <Lock
                      size={17}
                      color="#a0a9b2"
                    />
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
                    disabled
                    style={{
                      ...boton,
                      background: "#f0f1f3",
                      color: "#718096",
                      border:
                        "1px solid #e1e4e8",
                      cursor: "not-allowed",
                    }}
                  >
                    <Lock size={15} />
                    Próximamente
                  </button>
                </div>
              );
            })}
          </div>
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
