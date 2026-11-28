
"use client";

import { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Tooltip,
  useMap,
} from "react-leaflet";
import MapaBase from "./MapaBase";
import "leaflet/dist/leaflet.css";

type Punto = [number, number];

type Recorrido = {
  coordenadas: Punto[];
  calles: string[];
  distancia: number;
  duracion: number;
};

const lugares: { nombre: string; punto: Punto }[] = [
  {
    nombre: "Plaza de España",
    punto: [35.2915, -2.9381],
  },
  {
    nombre: "Parque Hernández",
    punto: [35.2911, -2.9410],
  },
  {
    nombre: "Zona del puerto",
    punto: [35.2905, -2.9325],
  },
  {
    nombre: "Zona de la Plaza de Toros",
    punto: [35.2868, -2.9441],
  },
  {
    nombre: "Zona de la playa de San Lorenzo",
    punto: [35.2829, -2.9382],
  },
  {
    nombre: "Zona de la playa de la Hípica",
    punto: [35.2739, -2.9421],
  },
];

function normalizar(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(
      /\b(calle|avenida|paseo|plaza|carretera)\b/g,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}

function AjustarMapa({
  puntos,
}: {
  puntos: Punto[];
}) {
  const mapa = useMap();

  useEffect(() => {
    if (!puntos.length) return;

    const ajustar = () => {
      mapa.invalidateSize();

      mapa.fitBounds(L.latLngBounds(puntos), {
        padding: [65, 65],
        maxZoom: 17,
        animate: false,
      });
    };

    ajustar();

    const temporizador = setTimeout(ajustar, 200);

    return () => clearTimeout(temporizador);
  }, [puntos, mapa]);

  return null;
}

export default function RutasMelilla() {
  const [origen, setOrigen] = useState(0);
  const [destino, setDestino] = useState(1);

  const [modo, setModo] = useState<
    "aprendizaje" | "examen"
  >("aprendizaje");

  const [ruta, setRuta] =
    useState<Recorrido | null>(null);

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [respuesta, setRespuesta] = useState("");
  const [corregido, setCorregido] = useState(false);
  const [pista, setPista] = useState(false);

  const [resultados, setResultados] = useState<
    { nombre: string; correcta: boolean }[]
  >([]);

  const [incorrectas, setIncorrectas] =
    useState<string[]>([]);

  const [nota, setNota] = useState(0);

  const [limites, setLimites] = useState<Punto[]>([
    lugares[0].punto,
    lugares[1].punto,
  ]);

  function limpiar() {
    setRuta(null);
    setRespuesta("");
    setCorregido(false);
    setPista(false);
    setResultados([]);
    setIncorrectas([]);
    setNota(0);
    setError("");
  }

  function cambiarModo(
    nuevo: "aprendizaje" | "examen"
  ) {
    limpiar();
    setModo(nuevo);

    setLimites([
      lugares[origen].punto,
      lugares[destino].punto,
    ]);
  }

  async function calcularRuta() {
    limpiar();

    if (origen === destino) {
      setError(
        "Selecciona un origen y un destino diferentes."
      );
      return;
    }

    setCargando(true);

    const inicio = lugares[origen].punto;
    const final = lugares[destino].punto;

    const coordenadas =
      `${inicio[1]},${inicio[0]};` +
      `${final[1]},${final[0]}`;

    try {
      const url =
        "https://router.project-osrm.org/route/v1/driving/" +
        coordenadas +
        "?overview=full&geometries=geojson&steps=true";

      const respuestaServidor = await fetch(url);

      if (!respuestaServidor.ok) {
        throw new Error("Error de conexión");
      }

      const datos = await respuestaServidor.json();

      if (
        datos.code !== "Ok" ||
        !datos.routes?.length
      ) {
        throw new Error("No hay ruta disponible");
      }

      const recorrido = datos.routes[0];

      const puntos: Punto[] =
        recorrido.geometry.coordinates.map(
          (p: number[]) =>
            [p[1], p[0]] as Punto
        );

      const nombres: string[] =
        recorrido.legs.flatMap(
          (leg: { steps: { name: string }[] }) =>
            leg.steps.map((step) => step.name)
        );

      const calles = nombres
        .filter((nombre) => nombre && nombre.trim())
        .filter(
          (nombre, i, lista) =>
            i === 0 ||
            normalizar(nombre) !==
              normalizar(lista[i - 1])
        );

      if (!calles.length && modo === "examen") {
        throw new Error("Ruta sin nombres");
      }

      setRuta({
        coordenadas: puntos,
        calles,
        distancia: recorrido.distance,
        duracion: recorrido.duration,
      });

      setLimites(
        modo === "aprendizaje"
          ? [inicio, ...puntos, final]
          : [inicio, final]
      );
    } catch {
      setError(
        "No se ha podido preparar el recorrido. " +
        "Prueba con otros puntos o inténtalo más tarde."
      );
    } finally {
      setCargando(false);
    }
  }

  function rutaAleatoria() {
    const a = Math.floor(
      Math.random() * lugares.length
    );

    let b = Math.floor(
      Math.random() * lugares.length
    );

    while (a === b) {
      b = Math.floor(
        Math.random() * lugares.length
      );
    }

    limpiar();
    setOrigen(a);
    setDestino(b);

    setLimites([
      lugares[a].punto,
      lugares[b].punto,
    ]);
  }

  function comprobar() {
    if (!ruta || corregido) return;

    const originales = respuesta
      .split(/\n|;|,/)
      .map((calle) => calle.trim())
      .filter(Boolean);

    const escritas = originales.map(normalizar);
    const correctas = ruta.calles.map(normalizar);

    const n = correctas.length;
    const m = escritas.length;

    const tabla = Array.from(
      { length: n + 1 },
      () => Array(m + 1).fill(0)
    );

    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        tabla[i][j] =
          correctas[i - 1] === escritas[j - 1]
            ? tabla[i - 1][j - 1] + 1
            : Math.max(
                tabla[i - 1][j],
                tabla[i][j - 1]
              );
      }
    }

    const indicesCorrectos = new Set<number>();
    const indicesEscritos = new Set<number>();

    let i = n;
    let j = m;

    while (i > 0 && j > 0) {
      if (
        correctas[i - 1] === escritas[j - 1]
      ) {
        indicesCorrectos.add(i - 1);
        indicesEscritos.add(j - 1);
        i--;
        j--;
      } else if (
        tabla[i - 1][j] >= tabla[i][j - 1]
      ) {
        i--;
      } else {
        j--;
      }
    }

    const revision = ruta.calles.map(
      (nombre, indice) => ({
        nombre,
        correcta: indicesCorrectos.has(indice),
      })
    );

    const sobrantes = originales.filter(
      (_, indice) =>
        !indicesEscritos.has(indice)
    );

    const aciertos = indicesCorrectos.size;

    const porcentaje = n
      ? Math.round(
          (aciertos /
            Math.max(n, m)) * 100
        )
      : 0;

    setResultados(revision);
    setIncorrectas(sobrantes);
    setNota(porcentaje);
    setCorregido(true);

    setLimites([
      lugares[origen].punto,
      ...ruta.coordenadas,
      lugares[destino].punto,
    ]);
  }

  const boton = {
    background: "#142b40",
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "12px 18px",
    fontWeight: 700,
    cursor: "pointer",
  };

  const selector = {
    width: "100%",
    padding: 12,
    borderRadius: 10,
    border: "1px solid #b4955d",
    fontSize: 15,
    background: "white",
    color: "#142b40",
  };

  const ocultarNombres =
    modo === "examen" && !corregido;

  const mostrarRuta =
    ruta &&
    (modo === "aprendizaje" || corregido);

  return (
    <div style={{ display: "grid", gap: 20 }}>

      <div>
        <h2>Rutas y recorridos</h2>

        <p>
          Aprende a desplazarte entre diferentes
          puntos de Melilla y memoriza las calles
          que forman cada recorrido.
        </p>
      </div>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 10,
      }}>
        <button
          disabled={cargando}
          style={{
            ...boton,
            background:
              modo === "aprendizaje"
                ? "#142b40"
                : "#b4955d",
          }}
          onClick={() =>
            cambiarModo("aprendizaje")
          }
        >
          Modo aprendizaje
        </button>

        <button
          disabled={cargando}
          style={{
            ...boton,
            background:
              modo === "examen"
                ? "#142b40"
                : "#b4955d",
          }}
          onClick={() =>
            cambiarModo("examen")
          }
        >
          Modo examen
        </button>
      </div>

      <div style={{
        background: "#142b40",
        color: "white",
        borderRadius: 15,
        padding: 22,
        display: "grid",
        gap: 15,
      }}>

        <div>
          <p style={{ color: "#e5c997" }}>
            PUNTO DE ORIGEN
          </p>

          <select
            style={selector}
            value={origen}
            disabled={cargando}
            onChange={(e) => {
              const nuevo = Number(e.target.value);
              limpiar();
              setOrigen(nuevo);

              setLimites([
                lugares[nuevo].punto,
                lugares[destino].punto,
              ]);
            }}
          >
            {lugares.map((lugar, i) => (
              <option key={i} value={i}>
                {lugar.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <p style={{ color: "#e5c997" }}>
            PUNTO DE DESTINO
          </p>

          <select
            style={selector}
            value={destino}
            disabled={cargando}
            onChange={(e) => {
              const nuevo = Number(e.target.value);
              limpiar();
              setDestino(nuevo);

              setLimites([
                lugares[origen].punto,
                lugares[nuevo].punto,
              ]);
            }}
          >
            {lugares.map((lugar, i) => (
              <option key={i} value={i}>
                {lugar.nombre}
              </option>
            ))}
          </select>
        </div>

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
        }}>
          <button
            disabled={cargando}
            onClick={calcularRuta}
            style={{
              ...boton,
              background: "#b4955d",
            }}
          >
            {cargando
              ? "Calculando..."
              : modo === "aprendizaje"
                ? "Mostrar recorrido"
                : "Comenzar examen"}
          </button>

          <button
            disabled={cargando}
            onClick={rutaAleatoria}
            style={{
              ...boton,
              border: "1px solid #b4955d",
            }}
          >
            Ruta aleatoria
          </button>
        </div>
      </div>

      {error && (
        <p style={{
          color: "#b84444",
          background: "#fceaea",
          padding: 15,
          borderRadius: 10,
        }}>
          {error}
        </p>
      )}

      {ocultarNombres && (
        <div style={{
          background: "#f5eddc",
          color: "#806433",
          borderRadius: 10,
          padding: 14,
        }}>
          Modo examen: los nombres de las calles
          están ocultos. ¡Confía en lo que sabes!
        </div>
      )}

      <MapContainer
        center={[35.2915, -2.9381]}
        zoom={15}
        maxZoom={19}
        style={{
          width: "100%",
          height: 550,
          borderRadius: 15,
          background: "#eae8e2",
        }}
      >

        {ocultarNombres ? (
          <TileLayer
            key="sin-nombres"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}.png"
            subdomains="abcd"
            maxZoom={19}
          />
        ) : (
          <TileLayer
            key="con-nombres"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
        )}

        <AjustarMapa puntos={limites} />

        <CircleMarker
          center={lugares[origen].punto}
          radius={9}
          pathOptions={{
            color: "#ffffff",
            fillColor: "#26945b",
            fillOpacity: 1,
            weight: 3,
          }}
        >
          <Tooltip permanent direction="top">
            ORIGEN
          </Tooltip>
        </CircleMarker>

        <CircleMarker
          center={lugares[destino].punto}
          radius={9}
          pathOptions={{
            color: "#ffffff",
            fillColor: "#d65353",
            fillOpacity: 1,
            weight: 3,
          }}
        >
          <Tooltip permanent direction="top">
            DESTINO
          </Tooltip>
        </CircleMarker>

        {mostrarRuta && (
          <Polyline
            positions={ruta.coordenadas}
            pathOptions={{
              color: "#142b40",
              weight: 6,
              opacity: 0.9,
            }}
          />
        )}

      </MapContainer>

      <small>
        Recorridos calculados mediante OSRM.
        Trayectos orientativos para vehículos.
      </small>

      {mostrarRuta && (
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 15,
        }}>
          <div style={{
            border: "1px solid #b4955d",
            borderRadius: 12,
            padding: 20,
            textAlign: "center",
          }}>
            <small>Distancia aproximada</small>

            <h2>
              {(ruta.distancia / 1000).toFixed(2)} km
            </h2>
          </div>

          <div style={{
            border: "1px solid #b4955d",
            borderRadius: 12,
            padding: 20,
            textAlign: "center",
          }}>
            <small>Tiempo estimado en coche</small>

            <h2>
              {Math.ceil(ruta.duracion / 60)} min
            </h2>
          </div>
        </div>
      )}

      {ruta && modo === "aprendizaje" && (
        <div style={{
          border: "1px solid #b4955d",
          borderRadius: 15,
          padding: 22,
        }}>
          <h3>Calles del recorrido</h3>

          {ruta.calles.map((calle, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 15,
                padding: "12px 0",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              <span style={{
                background: "#142b40",
                color: "white",
                borderRadius: "50%",
                width: 30,
                height: 30,
                display: "grid",
                placeItems: "center",
              }}>
                {i + 1}
              </span>

              <strong>{calle}</strong>
            </div>
          ))}

          <p style={{ color: "#718096" }}>
            Memoriza el recorrido y después
            practica en el modo examen.
          </p>
        </div>
      )}

      {ruta && modo === "examen" && (
        <div style={{
          border: "1px solid #b4955d",
          borderRadius: 15,
          padding: 22,
          display: "grid",
          gap: 15,
        }}>

          <h3>¿Por qué calles pasarías?</h3>

          <p>
            Escribe las calles del recorrido
            en el orden correcto, una por línea.
          </p>

          <textarea
            value={respuesta}
            disabled={corregido}
            onChange={(e) =>
              setRespuesta(e.target.value)
            }
            placeholder={
              "Primera calle...\n" +
              "Segunda calle...\n" +
              "Tercera calle..."
            }
            style={{
              ...selector,
              minHeight: 160,
              resize: "vertical",
              boxSizing: "border-box",
            }}
          />

          {!corregido && (
            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}>
              <button
                style={boton}
                onClick={comprobar}
                disabled={!respuesta.trim()}
              >
                Comprobar recorrido
              </button>

              <button
                style={{
                  ...boton,
                  background: "#b4955d",
                }}
                onClick={() => setPista(true)}
              >
                Ver pista
              </button>
            </div>
          )}

          {pista && !corregido && (
            <div style={{
              background: "#f5eddc",
              padding: 15,
              borderRadius: 10,
              color: "#806433",
            }}>
              Primera calle del recorrido:
              {" "}
              <strong>
                {ruta.calles[0]}
              </strong>
            </div>
          )}

          {corregido && (
            <>
              <div style={{
                background: "#142b40",
                color: "white",
                borderRadius: 12,
                padding: 22,
                textAlign: "center",
              }}>
                <p>
                  Coincidencia con la ruta propuesta
                </p>

                <h1 style={{ color: "#e5c997" }}>
                  {nota}%
                </h1>

                <p>
                  {nota === 100
                    ? "¡Excelente! Recorrido perfecto."
                    : nota >= 70
                      ? "¡Muy bien! Sigue practicando."
                      : "Cada intento te acerca a tu meta."}
                </p>
              </div>

              <h3>Corrección del recorrido</h3>

              {resultados.map((r, i) => (
                <div
                  key={i}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: r.correcta
                      ? "#e5f5eb"
                      : "#fceaea",
                    color: r.correcta
                      ? "#26945b"
                      : "#b84444",
                  }}
                >
                  {r.correcta ? "✓" : "✗"}
                  {" "}
                  {i + 1}. {r.nombre}
                </div>
              ))}

              {incorrectas.length > 0 && (
                <div style={{
                  background: "#fceaea",
                  color: "#b84444",
                  padding: 15,
                  borderRadius: 10,
                }}>
                  <strong>
                    Calles adicionales o fuera de orden:
                  </strong>

                  {incorrectas.map((nombre, i) => (
                    <p key={i}>✗ {nombre}</p>
                  ))}
                </div>
              )}

              <small>
                La puntuación compara tu respuesta
                con el recorrido propuesto por OSRM.
                Pueden existir otras rutas válidas.
              </small>

              <button
                style={boton}
                onClick={rutaAleatoria}
              >
                Practicar otro recorrido →
              </button>
            </>
          )}
        </div>
      )}

    </div>
  );
}
