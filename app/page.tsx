
"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

import AccesoPrivado, {
  obtenerSupabase,
} from "./AccesoPrivado";

import SincronizacionMelilla from "./SincronizacionMelilla";

import {
  MensajeDiarioLucia,
  RinconSecretoLucia,
} from "./MotivacionLucia";

import {
  Map,
  MapPinned,
  Keyboard,
  Move,
  MapPin,
  Route,
  ClipboardList,
  RotateCcw,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  Shield,
  ShieldCheck,
  Heart,
  ArrowRight,
  ArrowLeft,
  Users,
  Layers,
} from "lucide-react";

const MapaMelilla = dynamic(
  () => import("./MapaMelilla"),
  {
    ssr: false,
    loading: () => <p>Cargando mapa de Melilla...</p>,
  }
);

const DistritosMelilla = dynamic(
  () => import("./DistritosMelilla"),
  {
    ssr: false,
    loading: () => <p>Preparando los distritos y barrios de Melilla...</p>,
  }
);

const EscribeCalle = dynamic(
  () => import("./EscribeCalle"),
  {
    ssr: false,
    loading: () => <p>Preparando el juego...</p>,
  }
);

const ArrastraCalle = dynamic(
  () => import("./ArrastraCalle"),
  {
    ssr: false,
    loading: () => <p>Preparando el juego...</p>,
  }
);

const EncuentraCalle = dynamic(
  () => import("./EncuentraCalle"),
  {
    ssr: false,
    loading: () => <p>Preparando el juego...</p>,
  }
);

const RutasMelilla = dynamic(
  () => import("./RutasMelilla"),
  {
    ssr: false,
    loading: () => <p>Preparando los recorridos...</p>,
  }
);

const SimulacroMelilla = dynamic(
  () => import("./SimulacroMelilla"),
  {
    ssr: false,
    loading: () => <p>Preparando el simulacro de examen...</p>,
  }
);

const RepasarErrores = dynamic(
  () => import("./RepasarErrores"),
  {
    ssr: false,
    loading: () => <p>Preparando tu repaso personalizado...</p>,
  }
);

const CalendarioMelilla = dynamic(
  () => import("./CalendarioMelilla"),
  {
    ssr: false,
    loading: () => <p>Preparando tu calendario de estudio...</p>,
  }
);

const EvolucionMelilla = dynamic(
  () => import("./EvolucionMelilla"),
  {
    ssr: false,
    loading: () => <p>Calculando tu evolución...</p>,
  }
);

const ConfiguracionMelilla = dynamic(
  () => import("./ConfiguracionMelilla"),
  {
    ssr: false,
    loading: () => <p>Cargando tu configuración...</p>,
  }
);

const Administracion = dynamic(
  () => import("./Administracion"),
  {
    ssr: false,
    loading: () => <p>Cargando administración privada...</p>,
  }
);

const modules = [
  {
    id: "mapa",
    title: "Explorar Melilla",
    description:
      "Descubre las calles y los barrios de nuestra ciudad.",
    icon: Map,
    active: true,
  },
  {
    id: "distritos",
    title: "Distritos y barrios",
    description:
      "Aprende el callejero de Melilla por zonas, siguiendo los planos de tu academia.",
    icon: Layers,
    active: true,
  },
  {
    id: "escribe",
    title: "Escribe la calle",
    description:
      "Identifica la calle señalada y escribe su nombre.",
    icon: Keyboard,
    active: true,
  },
  {
    id: "arrastra",
    title: "Arrastra y coloca",
    description:
      "Coloca cada nombre en su lugar correcto del mapa.",
    icon: Move,
    active: true,
  },
  {
    id: "encuentra",
    title: "Encuentra la calle",
    description:
      "Localiza en el mapa la calle que te proponemos.",
    icon: MapPin,
    active: true,
  },
  {
    id: "rutas",
    title: "Rutas y recorridos",
    description:
      "Aprende a desplazarte entre diferentes puntos de Melilla.",
    icon: Route,
    active: true,
  },
  {
    id: "examen",
    title: "Simulacros de examen",
    description:
      "Identifica las calles señaladas en el mapa real de Melilla y escribe su nombre exacto.",
    icon: ClipboardList,
    active: true,
  },
  {
    id: "errores",
    title: "Repasar errores",
    description:
      "Practica automáticamente las calles que has fallado en tus simulacros hasta conseguir dominarlas.",
    icon: RotateCcw,
    active: true,
  },
  {
    id: "calendario",
    title: "Mi calendario",
    description:
      "Organiza tus objetivos de estudio y consulta automáticamente tus simulacros, notas y actividad mensual.",
    icon: CalendarDays,
    active: true,
  },
  {
    id: "evolucion",
    title: "Mi evolución",
    description:
      "Consulta tus notas, estadísticas, gráficas de progreso y logros conseguidos.",
    icon: ChartNoAxesCombined,
    active: true,
  },
  {
    id: "configuracion",
    title: "Mi configuración",
    description:
      "Gestiona tus datos, realiza copias de seguridad y reinicia tu progreso cuando lo necesites.",
    icon: Settings,
    active: true,
  },
];

function Plataforma() {
  const [planMinutes,setPlanMinutes]=useState(0);
  const [section, setSection] =
    useState("inicio");

  const [esAdmin, setEsAdmin] =
    useState(false);

  const [nombreUsuario, setNombreUsuario] =
    useState("");

  const [pendientes, setPendientes] =
    useState(0);

  const [comprobando, setComprobando] =
    useState(true);

  useEffect(() => {
    let activo = true;
    let comprobacionEnCurso = false;

    async function cargarUsuario() {
      if (comprobacionEnCurso) return;

      comprobacionEnCurso = true;

      try {
        const supabase = obtenerSupabase();

        const {
          data: { user },
          error: errorUsuario,
        } = await supabase.auth.getUser();

        if (!activo) return;

        if (errorUsuario || !user) {
          setEsAdmin(false);
          setPendientes(0);
          setNombreUsuario("");
          return;
        }

        const nombre =
          user.user_metadata?.nombre ||
          user.user_metadata?.full_name ||
          "";

        if (
          typeof nombre === "string" &&
          nombre.trim()
        ) {
          setNombreUsuario(
            nombre.trim().split(" ")[0]
          );
        } else {
          setNombreUsuario("");
        }

        const {
          data: administrador,
          error: errorAdmin,
        } = await supabase.rpc(
          "es_administrador"
        );

        if (!activo) return;

        const autorizado =
          !errorAdmin &&
          administrador === true;

        setEsAdmin(autorizado);

        if (!autorizado) {
          setPendientes(0);

          setSection((actual) =>
            actual === "administracion"
              ? "inicio"
              : actual
          );

          return;
        }

        const {
          data: usuarios,
          error: errorUsuarios,
        } = await supabase.rpc(
          "listar_usuarios"
        );

        if (!activo) return;

        if (
          !errorUsuarios &&
          Array.isArray(usuarios)
        ) {
          const totalPendientes =
            usuarios.filter(
              (usuario: { status: string }) =>
                usuario.status === "pending"
            ).length;

          setPendientes(totalPendientes);
        } else {
          setPendientes(0);
        }
      } catch {
        if (!activo) return;

        setEsAdmin(false);
        setPendientes(0);

        setSection((actual) =>
          actual === "administracion"
            ? "inicio"
            : actual
        );
      } finally {
        comprobacionEnCurso = false;

        if (activo) {
          setComprobando(false);
        }
      }
    }

    void cargarUsuario();

    const intervalo = window.setInterval(
      () => {
        void cargarUsuario();
      },
      30000
    );

    function alVolver() {
      if (
        document.visibilityState === "visible"
      ) {
        void cargarUsuario();
      }
    }

    document.addEventListener(
      "visibilitychange",
      alVolver
    );

    return () => {
      activo = false;

      window.clearInterval(intervalo);

      document.removeEventListener(
        "visibilitychange",
        alVolver
      );
    };
  }, []);

  function abrirSeccion(id: string, minutes=0) {
    if (
      id === "administracion" &&
      !esAdmin
    ) {
      return;
    }

    setPlanMinutes(minutes);
    setSection(id);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function volverInicio() {
    if (section === "examen") {
      const confirmar = window.confirm(
        "¿Quieres volver al inicio? Si tienes un examen en curso o un resultado pendiente de guardar, podrías perderlo."
      );

      if (!confirmar) return;
    }

    setSection("inicio");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  return (
    <main>
      <header className="hero">
        <Shield
          size={25}
          color="#c6a46c"
        />

        <div
          style={{
            fontSize: 12,
            letterSpacing: 3,
            marginTop: 10,
          }}
        >
          PREPARACIÓN POLICÍA LOCAL
        </div>

        <MapPinned
          size={55}
          color="#c6a46c"
          style={{ marginTop: 25 }}
        />

        <h1
          style={{
            fontSize: "clamp(2rem, 4vw, 3rem)",
            lineHeight: 1.12,
            margin: "18px 0 10px",
            letterSpacing: "-0.8px",
          }}
        >
          Melilla, calle a calle
        </h1>

        <p>
          Cada calle, un paso más hacia tu plaza.
        </p>
      </header>

      <section className="container">
        {section === "inicio" ? (
          <>
            <div
              style={{
                marginBottom: 28,
                textAlign: "center",
                background:
                  "linear-gradient(135deg, #ffffff 0%, #f8f5ee 100%)",
                border: "1px solid #e8dfcf",
                borderRadius: 22,
                padding: "26px 22px",
                boxShadow:
                  "0 10px 28px rgba(20, 43, 64, 0.07)",
              }}
            >
              <h2
                style={{
                  color: "#142b40",
                  margin: "0 0 10px",
                  fontSize:
                    "clamp(1.35rem, 2.5vw, 1.8rem)",
                }}
              >
                {nombreUsuario
                  ? `¡Hola, ${nombreUsuario}!`
                  : "¡A por tu plaza!"}
              </h2>

              <p
                style={{
                  color: "#64748b",
                  margin: "0 0 14px",
                }}
              >
                Tu espacio personal para dominar
                el callejero de Melilla.
              </p>

              {!comprobando && esAdmin && (
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    background: "#fcf7ed",
                    border: "1px solid #b4955d",
                    borderRadius: 20,
                    padding: "8px 14px",
                    color: "#142b40",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  <ShieldCheck
                    size={17}
                    color="#b4955d"
                  />

                  Cuenta de administradora
                </div>
              )}
            </div>

            {/* MENSAJE DIARIO PARA LUCIA */}

            <MensajeDiarioLucia />
            <section style={{background:"#e6f4f3",border:"1px solid #cce6e3",borderRadius:18,padding:18,margin:"14px 0",color:"#143d48"}}>
              <h2 style={{margin:0,fontSize:19,color:"#143d48"}}>¿Qué estudio hoy?</h2>
              <p style={{fontSize:14,lineHeight:1.5,color:"#325662",margin:"8px 0 14px"}}>Practica 20 calles o 7 en la sesión corta. Damos prioridad a las que has fallado en tus últimos simulacros.</p>
              <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>
                {([30,10] as const).map(minutes=>(
                  <button type="button" key={minutes} disabled={comprobando} onClick={()=>abrirSeccion("examen",minutes)}
                    style={{flex:"1 1 145px",borderRadius:12,padding:"13px 9px",fontSize:14,fontWeight:650,border:"1px solid #16716e",background:minutes===30?"#166863":"white",color:minutes===30?"white":"#155653",opacity:(comprobando)?0.55:1}}>
                    {minutes===30?"Sesión de hoy · 30 min":"Solo tengo 10 minutos"}
                  </button>
                ))}
              </div>
              <p style={{fontSize:12,color:"#446574",margin:"10px 0 0"}}>Duración orientativa, sin cuenta atrás. <a style={{color:"#14585c",textDecoration:"underline"}} href="https://mi-academia-app.vercel.app/">Combinar las tres materias en Mi Academia</a></p>
            </section>

            {/* ADMINISTRACION PRIVADA */}

            {!comprobando && esAdmin && (
              <div
                style={{
                  background: "#142b40",
                  border: "1px solid #b4955d",
                  color: "#ffffff",
                  borderRadius: 18,
                  padding: 25,
                  marginBottom: 28,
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
                  <ShieldCheck
                    size={42}
                    color="#e5c997"
                  />

                  <div
                    style={{
                      flex: 1,
                      minWidth: 180,
                    }}
                  >
                    <h2
                      style={{
                        color: "#e5c997",
                        margin: "0 0 8px",
                      }}
                    >
                      Administración privada
                    </h2>

                    <p
                      style={{
                        margin: 0,
                        fontSize: 14,
                        color: "#ffffff",
                      }}
                    >
                      Gestiona los usuarios y los
                      permisos de ambas plataformas.
                    </p>
                  </div>

                  {pendientes > 0 && (
                    <div
                      style={{
                        background: "#e5c997",
                        color: "#142b40",
                        padding: "9px 14px",
                        borderRadius: 20,
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      {pendientes}{" "}
                      {pendientes === 1
                        ? "solicitud pendiente"
                        : "solicitudes pendientes"}
                    </div>
                  )}
                </div>

                <button
                  onClick={() =>
                    abrirSeccion("administracion")
                  }
                  style={{
                    background: "#e5c997",
                    color: "#142b40",
                    border: 0,
                    borderRadius: 10,
                    padding: "12px 18px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 9,
                    marginTop: 20,
                  }}
                >
                  <Users size={19} />

                  Gestionar usuarios

                  <ArrowRight size={17} />
                </button>

                <p
                  style={{
                    color: "#e5c997",
                    fontSize: 11,
                    marginBottom: 0,
                    marginTop: 15,
                  }}
                >
                  Melilla, calle a calle · El rincón de Lucía
                </p>
              </div>
            )}

            {/* MODULOS DE ESTUDIO */}

            <div className="grid">
              {modules.map((module) => {
                const Icon = module.icon;

                const esDistritos =
                  module.id === "distritos";

                return (
                  <article
                    className="card"
                    key={module.id}
                    style={{
                      border: esDistritos
                        ? "1px solid #b4955d"
                        : "1px solid #e3e9f0",
                      borderRadius: 20,
                      padding: 24,
                      position: "relative",
                      background: esDistritos
                        ? "linear-gradient(160deg, #ffffff 0%, #f8f2e7 100%)"
                        : "linear-gradient(160deg, #ffffff 0%, #fbfcfe 100%)",
                      boxShadow:
                        "0 8px 22px rgba(20, 43, 64, 0.055)",
                      transition:
                        "transform 180ms ease, box-shadow 180ms ease",
                    }}
                  >
                    {esDistritos && (
                      <span
                        style={{
                          position: "absolute",
                          top: 15,
                          right: 15,
                          background: "#142b40",
                          color: "#e5c997",
                          borderRadius: 20,
                          padding: "5px 10px",
                          fontSize: 10,
                          fontWeight: 800,
                          letterSpacing: 1,
                        }}
                      >
                        NUEVO
                      </span>
                    )}

                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 15,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#f8f2e7",
                        marginBottom: 12,
                      }}
                    >
                      <Icon
                        size={29}
                        color="#b4955d"
                        strokeWidth={1.9}
                      />
                    </div>

                    <h2
                      style={{
                        color: "#142b40",
                        fontSize: 19,
                        margin: "8px 0 10px",
                      }}
                    >
                      {module.title}
                    </h2>

                    <p
                      style={{
                        color: "#64748b",
                        lineHeight: 1.55,
                        minHeight: 66,
                      }}
                    >
                      {module.description}
                    </p>

                    {esDistritos && (
                      <div
                        style={{
                          color: "#92723d",
                          fontSize: 12,
                          fontWeight: 700,
                          marginBottom: 8,
                        }}
                      >
                        8 distritos · 25 zonas
                      </div>
                    )}

                    <button
                      className="btn"
                      disabled={!module.active}
                      onClick={() => {
                        if (module.active) {
                          abrirSeccion(module.id);
                        }
                      }}
                      style={{
                        marginTop: 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        opacity: module.active
                          ? 1
                          : 0.6,
                        cursor: module.active
                          ? "pointer"
                          : "default",
                      }}
                    >
                      {module.active
                        ? "Comenzar"
                        : "Próximamente"}

                      <ArrowRight
                        size={15}
                        color="white"
                      />
                    </button>
                  </article>
                );
              })}
            </div>

            {/* RINCON SECRETO PARA LUCIA */}

            <RinconSecretoLucia />

            {/* DEDICATORIA ORIGINAL */}

            <div
              style={{
                background: "#142b40",
                color: "white",
                borderRadius: 18,
                padding: 28,
                marginTop: 30,
                textAlign: "center",
              }}
            >
              <Heart
                size={25}
                color="#c6a46c"
              />

              <h3>
                Un sueño, una meta, una plaza.
              </h3>

              <p style={{ color: "#e5c997" }}>
                Nunca olvides por qué empezaste.
                Cada pequeño esfuerzo te acerca
                a tu sueño.
              </p>
            </div>
          </>
        ) : (
          <>
            <button
              className="btn"
              onClick={volverInicio}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 25,
              }}
            >
              <ArrowLeft size={18} />

              Volver al inicio
            </button>

            {section === "mapa" && (
              <MapaMelilla />
            )}

            {section === "distritos" && (
              <DistritosMelilla />
            )}

            {section === "escribe" && (
              <EscribeCalle />
            )}

            {section === "arrastra" && (
              <ArrastraCalle />
            )}

            {section === "encuentra" && (
              <EncuentraCalle />
            )}

            {section === "rutas" && (
              <RutasMelilla />
            )}

            {section === "examen" && (
              <SimulacroMelilla planMinutes={planMinutes} />
            )}

            {section === "errores" && (
              <RepasarErrores />
            )}

            {section === "calendario" && (
              <CalendarioMelilla />
            )}

            {section === "evolucion" && (
              <EvolucionMelilla />
            )}

            {section === "configuracion" && (
              <ConfiguracionMelilla />
            )}

            {section === "administracion" &&
              esAdmin && (
                <Administracion />
              )}

            {section === "administracion" &&
              !esAdmin && (
                <div
                  style={{
                    background: "#fff1f1",
                    border: "1px solid #d65353",
                    borderRadius: 12,
                    padding: 25,
                    textAlign: "center",
                    color: "#d65353",
                  }}
                >
                  <Shield size={35} />

                  <h3>Acceso restringido</h3>

                  <p>
                    No tienes permisos de
                    administración.
                  </p>
                </div>
              )}
          </>
        )}
      </section>

      <footer>
        <p>
          Melilla, calle a calle · 2026
        </p>

        <p>
          Creado con amor para Lucía.
        </p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 21,
            color: "#b4955d",
          }}
        >
          Carol Glez.
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            fontSize: 11,
            marginTop: 15,
            opacity: 0.8,
          }}
        >
          <ShieldCheck
            size={15}
            color="#b4955d"
          />

          Plataforma de acceso restringido
        </div>
      </footer>
    </main>
  );
}

export default function Home() {
  return (
    <AccesoPrivado>
      <SincronizacionMelilla>
        <Plataforma />
      </SincronizacionMelilla>
    </AccesoPrivado>
  );
}
