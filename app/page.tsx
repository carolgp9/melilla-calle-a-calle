
"use client";

import {
  Map,
  MapPinned,
  Keyboard,
  Move,
  MapPin,
  Route,
  Landmark,
  ClipboardList,
  RotateCcw,
  CalendarDays,
  ChartNoAxesCombined,
  Shield,
  Heart,
  ArrowRight,
} from "lucide-react";

const modules = [
  {
    title: "Explorar Melilla",
    description: "Descubre las calles y los barrios de nuestra ciudad.",
    icon: Map,
  },
  {
    title: "Escribe la calle",
    description: "Identifica la calle señalada y escribe su nombre.",
    icon: Keyboard,
  },
  {
    title: "Arrastra y coloca",
    description: "Coloca cada nombre en su lugar correcto del mapa.",
    icon: Move,
  },
  {
    title: "Encuentra la calle",
    description: "Localiza en el mapa la calle que te proponemos.",
    icon: MapPin,
  },
  {
    title: "Rutas y recorridos",
    description: "Aprende a desplazarte entre diferentes puntos de Melilla.",
    icon: Route,
  },
  {
    title: "Lugares de interés",
    description: "Edificios oficiales, colegios, plazas y servicios públicos.",
    icon: Landmark,
  },
  {
    title: "Simulacros de examen",
    description: "Pon a prueba tus conocimientos del callejero.",
    icon: ClipboardList,
  },
  {
    title: "Repasar errores",
    description: "Practica las calles que todavía no dominas.",
    icon: RotateCcw,
  },
  {
    title: "Mi calendario",
    description: "Organiza y registra tus sesiones de estudio.",
    icon: CalendarDays,
  },
  {
    title: "Mi evolución",
    description: "Descubre cuánto has avanzado hacia tu objetivo.",
    icon: ChartNoAxesCombined,
  },
];

export default function Home() {
  return (
    <main>
      <header className="hero">
        <Shield size={25} color="#c6a46c" />

        <div style={{
          fontSize: 12,
          letterSpacing: 3,
          marginTop: 10
        }}>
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
        <div style={{
          marginBottom: 28,
          textAlign: "center"
        }}>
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
                key={module.title}
              >
                <Icon size={34} />

                <h2>{module.title}</h2>

                <p>{module.description}</p>

                <button
                  className="btn"
                  disabled
                  style={{
                    marginTop: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    opacity: 0.6,
                    cursor: "default"
                  }}
                >
                  Próximamente
                  <ArrowRight size={15} color="white" />
                </button>
              </article>
            );
          })}
        </div>

        <div style={{
          background: "#142b40",
          color: "white",
          borderRadius: 18,
          padding: 28,
          marginTop: 30,
          textAlign: "center"
        }}>
          <Heart size={25} color="#c6a46c" />

          <h3>Un sueño, una meta, una plaza.</h3>

          <p style={{ color: "#e5c997" }}>
            Nunca olvides por qué empezaste.
            Cada pequeño esfuerzo te acerca a tu sueño.
          </p>
        </div>
      </section>

      <footer>
        <p>Melilla, calle a calle · 2026</p>
        <p>Creado con amor para Lucía.</p>
        <p style={{
          fontFamily: "cursive",
          fontSize: 21,
          color: "#b4955d"
        }}>
          Carol Glez.
        </p>
      </footer>
    </main>
  );
}
