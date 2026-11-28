
"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  Polyline,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cargarCalles, type Calle } from "./calles";
import MapaBase from "./MapaBase";

type Nivel = "facil" | "medio" | "dificil";

function AjustarMapa({
  calle,
  nivel,
  pista,
  corregido,
  calles,
}: {
  calle: Calle;
  nivel: Nivel;
  pista: number;
  corregido: boolean;
  calles: Calle[];
}) {
  const mapa = useMap();

  useEffect(() => {
    const limites = L.latLngBounds(
      calle.trazados.flat()
    );

    mapa.invalidateSize();

    if (corregido) {
      mapa.fitBounds(limites, {
        padding: [70, 70],
        maxZoom: 18,
      });
      return;
    }

    if (pista > 0) {
      mapa.fitBounds(limites.pad(1.5), {
        padding: [50, 50],
        maxZoom: pista === 1 ? 16 : 18,
      });
      return;
    }

    if (nivel === "facil") {
      mapa.fitBounds(limites.pad(2), {
        padding: [50, 50],
        maxZoom: 16,
      });
    } else if (nivel === "medio") {
      mapa.fitBounds(limites.pad(5), {
        padding: [50, 50],
        maxZoom: 14,
      });
    } else {
      mapa.fitBounds(
        L.latLngBounds(
          calles.flatMap((c) => c.trazados.flat())
        ),
        {
          padding: [25, 25],
          maxZoom: 13,
        }
      );
    }
  }, [calle, nivel, pista, corregido, calles, mapa]);

  return null;
}

export default function EncuentraCalle() {
  const [calles, setCalles] = useState<Calle[]>([]);
  const [objetivo, setObjetivo] = useState<Calle | null>(null);
  const [elegida, setElegida] = useState<Calle | null>(null);
  const [nivel, setNivel] = useState<Nivel>("facil");
  const [corregido, setCorregido] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const [errores, setErrores] = useState(0);
  const [saltadas, setSaltadas] = useState(0);
  const [pistasUsadas, setPistasUsadas] = useState(0);
  const [pista, setPista] = useState(0);
  const [pregunta, setPregunta] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  function nuevaPregunta(datos: Calle[]) {
    const disponibles = datos.filter(
      (c) => c.nombre !== objetivo?.nombre
    );

    const opciones = disponibles.length
      ? disponibles
      : datos;

    if (!opciones.length) return;

    const nueva =
      opciones[
        Math.floor(Math.random() * opciones.length)
      ];

    setObjetivo(nueva);
    setElegida(null);
    setCorregido(false);
    setPista(0);
    setMensaje("");
    setPregunta((n) => n + 1);
  }

  useEffect(() => {
    let cancelado = false;

    cargarCalles()
      .then((datos) => {
        if (cancelado) return;

        const validas = datos.filter((calle) =>
          calle.trazados.some((tramo) => tramo.length >= 2)
        );

        if (!validas.length) {
          setError("No hay calles disponibles.");
          return;
        }

        setCalles(validas);
        nuevaPregunta(validas);
      })
      .catch(() => {
        if (!cancelado) {
          setError("No se pudo cargar el callejero.");
        }
      });

    return () => {
      cancelado = true;
    };
  }, []);

  function seleccionar(calle: Calle) {
    if (corregido || !objetivo) return;

    setElegida(calle);
    setCorregido(true);

    if (calle.nombre === objetivo.nombre) {
      setAciertos((n) => n + 1);
      setMensaje("¡Correcto, Lucía! Has encontrado la calle.");
    } else {
      setErrores((n) => n + 1);
      setMensaje(
        "Has seleccionado " +
        calle.nombre +
        ". La calle correcta aparece en verde."
      );
    }
  }

  function mostrarPista() {
    if (corregido || pista >= 2) return;

    setPista((n) => n + 1);
    setPistasUsadas((n) => n + 1);
  }

  function saltar() {
    if (corregido) return;

    setSaltadas((n) => n + 1);
    setCorregido(true);
    setMensaje(
      "Esta es la ubicación correcta. ¡Recuérdala!"
    );
  }

  function reiniciar() {
    setAciertos(0);
    setErrores(0);
    setSaltadas(0);
    setPistasUsadas(0);
    nuevaPregunta(calles);
    setPregunta(1);
  }

  const total = aciertos + errores + saltadas;

  const porcentaje = total
    ? Math.round((aciertos / total) * 100)
    : 0;

  const boton = {
    padding: "12px 16px",
    borderRadius: 10,
    border: "1px solid #b4955d",
    background: "#b4955d",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  };

  if (error) {
    return (
      <div>
        <p>{error}</p>

        <button
          style={boton}
          onClick={() => window.location.reload()}
        >
          Volver a intentar
        </button>
      </div>
    );
  }

  if (!objetivo) {
    return <p>Preparando el callejero de Melilla...</p>;
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>

      <div>
        <h2>Encuentra la calle</h2>

        <p>
          Localiza en el mapa la calle que te proponemos
          y pulsa directamente sobre ella.
        </p>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "center",
        }}
      >
        <strong>Dificultad:</strong>

        {(["facil", "medio", "dificil"] as Nivel[]).map(
          (n) => (
            <button
              key={n}
              onClick={() => setNivel(n)}
              style={{
                ...boton,
                background:
                  nivel === n ? "#142b40" : "#b4955d",
              }}
            >
              {n === "facil"
                ? "Fácil"
                : n === "medio"
                ? "Medio"
                : "Difícil"}
            </button>
          )
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(100px, 1fr))",
          gap: 12,
          padding: 18,
          border: "1px solid #b4955d",
          borderRadius: 14,
          textAlign: "center",
        }}
      >
        <div>
          <small>Pregunta</small>
          <h2>{pregunta}</h2>
        </div>

        <div>
          <small>Aciertos</small>
          <h2 style={{ color: "#26945b" }}>
            {aciertos}
          </h2>
        </div>

        <div>
          <small>Errores</small>
          <h2 style={{ color: "#d65353" }}>
            {errores}
          </h2>
        </div>

        <div>
          <small>Saltadas</small>
          <h2>{saltadas}</h2>
        </div>

        <div>
          <small>Pistas</small>
          <h2>{pistasUsadas}</h2>
        </div>

        <div>
          <small>Éxito</small>
          <h2 style={{ color: "#b4955d" }}>
            {porcentaje}%
          </h2>
        </div>
      </div>

      <div
        style={{
          background: "#142b40",
          color: "white",
          padding: 25,
          borderRadius: 15,
          textAlign: "center",
        }}
      >
        <p style={{ color: "#e5c997" }}>
          ¿Dónde está esta calle?
        </p>

        <h2
          style={{
            color: "#ffffff",
            fontSize: 26,
            margin: "10px 0",
          }}
        >
          {objetivo.nombre}
        </h2>

        <small>
          Pulsa sobre su trazado en el mapa.
        </small>
      </div>

      <MapContainer
        center={[35.2923, -2.9381]}
        zoom={15}
        maxZoom={21}
        preferCanvas={true}
        style={{
          height: 600,
          width: "100%",
          borderRadius: 14,
          background: "#eee9df",
          border: "2px solid #b4955d",
          boxSizing: "border-box",
          zIndex: 1,
        }}
      >

        <MapaBase />

        <AjustarMapa
          calle={objetivo}
          nivel={nivel}
          pista={pista}
          corregido={corregido}
          calles={calles}
        />

        {!corregido &&
          calles.map((calle, i) => (
            <Polyline
              key={"seleccion-" + i}
              positions={calle.trazados}
              pathOptions={{
                color: "#ffffff",
                weight: 12,
                opacity: 0,
                interactive: true,
              }}
              eventHandlers={{
                click: () => seleccionar(calle),
              }}
            />
          ))}

        {corregido &&
          elegida &&
          elegida.nombre !== objetivo.nombre && (
            <>
              <Polyline
                positions={elegida.trazados}
                pathOptions={{
                  color: "#142b40",
                  weight: 12,
                  opacity: 0.9,
                  interactive: false,
                }}
              />

              <Polyline
                positions={elegida.trazados}
                pathOptions={{
                  color: "#d65353",
                  weight: 8,
                  opacity: 1,
                }}
              >
                <Tooltip permanent direction="top">
                  {elegida.nombre}
                </Tooltip>
              </Polyline>
            </>
          )}

        {corregido && (
          <>
            <Polyline
              positions={objetivo.trazados}
              pathOptions={{
                color: "#142b40",
                weight: 12,
                opacity: 0.9,
                interactive: false,
              }}
            />

            <Polyline
              positions={objetivo.trazados}
              pathOptions={{
                color: "#26945b",
                weight: 8,
                opacity: 1,
              }}
            >
              <Tooltip permanent direction="top">
                {objetivo.nombre}
              </Tooltip>
            </Polyline>
          </>
        )}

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

      {pista > 0 && !corregido && (
        <div
          style={{
            padding: 14,
            background: "#f5eddc",
            color: "#806433",
            borderRadius: 10,
          }}
        >
          Pista {pista} de 2: hemos aproximado el mapa
          a la zona donde se encuentra la calle.
        </div>
      )}

      {corregido && (
        <div
          style={{
            padding: 20,
            borderRadius: 12,
            background:
              elegida?.nombre === objetivo.nombre
                ? "#e5f5eb"
                : elegida
                ? "#fceaea"
                : "#f5eddc",
            color:
              elegida?.nombre === objetivo.nombre
                ? "#26945b"
                : elegida
                ? "#b84444"
                : "#806433",
            textAlign: "center",
            fontWeight: 700,
          }}
        >
          {mensaje}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        {!corregido && (
          <>
            <button
              style={{
                ...boton,
                opacity: pista >= 2 ? 0.5 : 1,
              }}
              disabled={pista >= 2}
              onClick={mostrarPista}
            >
              Ver pista ({2 - pista})
            </button>

            <button
              style={{
                ...boton,
                background: "#142b40",
              }}
              onClick={saltar}
            >
              Saltar calle
            </button>
          </>
        )}

        {corregido && (
          <button
            style={{
              ...boton,
              background: "#142b40",
            }}
            onClick={() => nuevaPregunta(calles)}
          >
            Siguiente calle →
          </button>
        )}

        <button
          style={{
            ...boton,
            background: "#ffffff",
            color: "#142b40",
          }}
          onClick={reiniciar}
        >
          Reiniciar partida
        </button>
      </div>

      <div
        style={{
          background: "#142b40",
          color: "#e5c997",
          padding: 20,
          borderRadius: 14,
          textAlign: "center",
        }}
      >
        Cada calle que aprendes es un paso más
        hacia tu plaza.
      </div>

    </div>
  );
}
