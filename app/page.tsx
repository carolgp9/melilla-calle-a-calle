
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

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
  Heart,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

const MapaMelilla = dynamic(
  () => import("./MapaMelilla"),
  {
    ssr: false,
    loading: () => <p>Cargando mapa de Melilla...</p>,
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

const modules = [
  {
    id: "mapa",
    title: "Explorar Melilla",
    description: "Descubre las calles y los barrios de nuestra ciudad.",
    icon: Map,
    active: true,
  },
  {
    id: "escribe",
    title: "Escribe la calle",
    description: "Identifica la calle señalada y escribe su nombre.",
    icon: Keyboard,
    active: true,
  },
  {
    id: "arrastra",
    title: "Arrastra y coloca",
    description: "Coloca cada nombre en su lugar correcto del mapa.",
    icon: Move,
    active: true,
  },
  {
    id: "encuentra",
    title: "Encuentra la calle",
    description: "Localiza en el mapa la calle que te proponemos.",
    icon: MapPin,
    active: true,
  },
  {
    id: "rutas",
    title: "Rutas y recorridos",
    description: "Aprende a desplazarte entre diferentes puntos de Melilla.",
    icon: Route,
    active: true,
  },
  {
    id: "examen",
    title: "Simulacros de examen",
    description: "Identifica las calles señaladas en el mapa real de Melilla y escribe su nombre exacto.",
    icon: ClipboardList,
    active: true,
  },
  {
    id: "errores",
    title: "Repasar errores",
    description: "Practica automáticamente las calles que has fallado en tus simulacros hasta conseguir dominarlas.",
    icon: RotateCcw,
    active: true,
  },
  {
    id: "calendario",
    title: "Mi calendario",
    description: "Organiza tus objetivos de estudio y consulta automáticamente tus simulacros, notas y actividad mensual.",
    icon: CalendarDays,
    active: true,
  },
  {
    id: "evolucion",
    title: "Mi evolución",
    description: "Consulta tus notas, estadísticas, gráficas de progreso y logros conseguidos.",
    icon: ChartNoAxesCombined,
    active: true,
  },
  {
    id: "configuracion",
    title: "Mi configuración",
    description: "Gestiona tus datos, realiza copias de seguridad y reinicia tu progreso cuando lo necesites.",
    icon: Settings,
    active: true,
  },
];

export default function Home() {
  const [section, setSection] = useState("inicio");

  function volverInicio() {
    if (section === "examen") {
      const confirmar = window.confirm(
        "¿Quieres volver al inicio? Si tienes un examen en curso, perderás las respuestas que todavía no hayas entregado."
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
        <Shield size={25} color="#c6a46c" />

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

        <h1>Melilla, calle a calle</h1>
        <p>Cada calle, un paso más hacia tu plaza.</p>
      </header>

      <section className="container">
        {section === "inicio" ? (
          <>
            <div
              style={{
                marginBottom: 28,
                textAlign: "center",
              }}
            >
              <h2>¡Bienvenida, Lucía!</h2>

              <p style={{ color: "#718096" }}>
                Tu espacio personal para dominar el callejero de Melilla.
              </p>
            </div>

            <div className="grid">
              {modules.map((module) => {
                const Icon = module.icon;

                return (
                  <article
                    className="card"
                    key={module.id}
                  >
                    <Icon size={34} />

                    <h2>{module.title}</h2>

                    <p>{module.description}</p>

                    <button
                      className="btn"
                      disabled={!module.active}
                      onClick={() => {
                        if (module.active) {
                          setSection(module.id);

                          window.scrollTo({
                            top: 0,
                            behavior: "smooth",
                          });
                        }
                      }}
                      style={{
                        marginTop: 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        opacity: module.active ? 1 : 0.6,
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
              <Heart size={25} color="#c6a46c" />

              <h3>Un sueño, una meta, una plaza.</h3>

              <p style={{ color: "#e5c997" }}>
                Nunca olvides por qué empezaste.
                Cada pequeño esfuerzo te acerca a tu sueño.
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

            {section === "mapa" && <MapaMelilla />}

            {section === "escribe" && <EscribeCalle />}

            {section === "arrastra" && <ArrastraCalle />}

            {section === "encuentra" && <EncuentraCalle />}

            {section === "rutas" && <RutasMelilla />}

            {section === "examen" && <SimulacroMelilla />}

            {section === "errores" && <RepasarErrores />}

            {section === "calendario" && <CalendarioMelilla />}

            {section === "evolucion" && <EvolucionMelilla />}

            {section === "configuracion" && <ConfiguracionMelilla />}
          </>
        )}
      </section>

      <footer>
        <p>Melilla, calle a calle · 2026</p>

        <p>Creado con amor para Lucía.</p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 21,
            color: "#b4955d",
          }}
        >
          Carol Glez.
        </p>
      </footer>
    </main>
  );
}
