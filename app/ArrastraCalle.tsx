
"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  Polyline,
  Marker,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cargarCalles, Calle } from "./calles";

type Punto = [number, number];

function centro(calle: Calle): Punto {
  const tramo = [...calle.trazados].sort(
    (a, b) => b.length - a.length
  )[0];
  return tramo[Math.floor(tramo.length / 2)];
}

function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function AjustarMapa({ calles }: { calles: Calle[] }) {
  const mapa = useMap();

  useEffect(() => {
    const puntos = calles.flatMap((c) =>
      c.trazados.flat()
    );
    if (puntos.length) {
      mapa.fitBounds(L.latLngBounds(puntos), {
        padding: [65, 65],
        maxZoom: 17,
      });
    }
  }, [calles, mapa]);

  return null;
}

export default function ArrastraCalle() {
  const [calles, setCalles] = useState<Calle[]>([]);
  const [ronda, setRonda] = useState<Calle[]>([]);
  const [opciones, setOpciones] = useState<string[]>([]);
  const [respuestas, setRespuestas] = useState<
    Record<number, string>
  >({});
  const [seleccion, setSeleccion] = useState("");
  const [corregido, setCorregido] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const [errores, setErrores] = useState(0);
  const [numeroRonda, setNumeroRonda] = useState(0);
  const [error, setError] = useState("");

  function nuevaRonda(datos: Calle[]) {
    if (datos.length < 5) return;

    const inicial =
      datos[Math.floor(Math.random() * datos.length)];

    const punto = centro(inicial);

    const cercanas = [...datos].sort((a, b) => {
      const pa = centro(a);
      const pb = centro(b);

      const da =
        (pa[0] - punto[0]) ** 2 +
        (pa[1] - punto[1]) ** 2;

      const db =
        (pb[0] - punto[0]) ** 2 +
        (pb[1] - punto[1]) ** 2;

      return da - db;
    });

    const elegidas = mezclar(cercanas.slice(0, 5));

    setRonda(elegidas);
    setOpciones(mezclar(elegidas.map((c) => c.nombre)));
    setRespuestas({});
    setSeleccion("");
    setCorregido(false);
    setNumeroRonda((n) => n + 1);
  }

  useEffect(() => {
    cargarCalles()
      .then((datos) => {
        setCalles(datos);
        nuevaRonda(datos);
      })
      .catch(() => {
        setError("No se pudo cargar el callejero.");
      });
  }, []);

  function colocar(indice: number, nombre: string) {
    if (corregido || !opciones.includes(nombre)) return;

    setRespuestas((anteriores) => {
      const nuevas = { ...anteriores };

      Object.keys(nuevas).forEach((clave) => {
        if (nuevas[Number(clave)] === nombre) {
          delete nuevas[Number(clave)];
        }
      });

      nuevas[indice] = nombre;
      return nuevas;
    });

    setSeleccion("");
  }

  function comprobar() {
    if (corregido) return;
    if (Object.keys(respuestas).length !== 5) return;

    const correctas = ronda.filter(
      (calle, i) => respuestas[i] === calle.nombre
    ).length;

    setAciertos((n) => n + correctas);
    setErrores((n) => n + 5 - correctas);
    setCorregido(true);
  }

  const boton = {
    padding: "12px 16px",
    borderRadius: 10,
    border: "1px solid #b4955d",
    background: "#b4955d",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  };

  if (error) return <p>{error}</p>;
  if (!ronda.length) return <p>Cargando callejero...</p>;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div>
        <h2>Arrastra y coloca</h2>
        <p>
          Relaciona cada nombre con su calle en el mapa.
          También puedes seleccionar un nombre y pulsar
          el número correspondiente.
        </p>
      </div>

      <div
        style={{
          display: "flex",
          gap: 20,
          flexWrap: "wrap",
          padding: 15,
          border: "1px solid #b4955d",
          borderRadius: 12,
        }}
      >
        <strong>Ronda: {numeroRonda}</strong>
        <strong style={{ color: "#26945b" }}>
          Aciertos: {aciertos}
        </strong>
        <strong style={{ color: "#d65353" }}>
          Errores: {errores}
        </strong>
      </div>

      <MapContainer
        center={[35.2923, -2.9381]}
        zoom={15}
        style={{
          height: 440,
          width: "100%",
          borderRadius: 14,
          background: "#eae8e2",
        }}
      >
        <AjustarMapa calles={ronda} />

        {calles.map((calle, i) => (
          <Polyline
            key={"fondo-" + i}
            positions={calle.trazados}
            pathOptions={{
              color: "#b7b7b7",
              weight: 2,
              opacity: 0.8,
              interactive: false,
            }}
          />
        ))}

        {ronda.map((calle, i) => {
          const color = corregido
            ? respuestas[i] === calle.nombre
              ? "#26945b"
              : "#d65353"
            : "#b4955d";

          return (
            <Polyline
              key={"calle-" + i}
              positions={calle.trazados}
              pathOptions={{
                color,
                weight: 7,
                opacity: 1,
              }}
              eventHandlers={{
                click: () => {
                  if (seleccion) colocar(i, seleccion);
                },
              }}
            />
          );
        })}

        {ronda.map((calle, i) => (
          <Marker
            key={"numero-" + i}
            position={centro(calle)}
            icon={L.divIcon({
              className: "",
              html: `<div style="
                background:#b4955d;
                color:white;
                width:30px;
                height:30px;
                border-radius:50%;
                border:2px solid white;
                display:flex;
                align-items:center;
                justify-content:center;
                font-weight:bold;
                font-size:16px;
                box-shadow:0 2px 6px #0005;
              ">${i + 1}</div>`,
              iconSize: [30, 30],
              iconAnchor: [15, 15],
            })}
            eventHandlers={{
              click: () => {
                if (seleccion) colocar(i, seleccion);
              },
              add: (e) => {
                const elemento = e.target.getElement();
                if (!elemento) return;

                elemento.ondragover = (ev: DragEvent) =>
                  ev.preventDefault();

                elemento.ondrop = (ev: DragEvent) => {
                  ev.preventDefault();
                  const nombre =
                    ev.dataTransfer?.getData("text/plain");
                  if (nombre) colocar(i, nombre);
                };
              },
            }}
          >
            {corregido && (
              <Tooltip permanent direction="top">
                {calle.nombre}
              </Tooltip>
            )}
          </Marker>
        ))}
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
        {" "}— ODbL
      </small>

      <h3>Nombres de las calles</h3>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        {opciones.map((nombre) => {
          const utilizado =
            Object.values(respuestas).includes(nombre);

          return (
            <button
              key={nombre}
              draggable={!corregido}
              disabled={corregido}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", nombre);
              }}
              onClick={() => setSeleccion(nombre)}
              style={{
                ...boton,
                background:
                  seleccion === nombre
                    ? "#806433"
                    : utilizado
                    ? "#999999"
                    : "#b4955d",
              }}
            >
              {utilizado ? "✓ " : ""}
              {nombre}
            </button>
          );
        })}
      </div>

      <h3>Coloca cada calle en su número</h3>

      {ronda.map((calle, i) => {
        const correcta = respuestas[i] === calle.nombre;

        return (
          <div
            key={i}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              colocar(
                i,
                e.dataTransfer.getData("text/plain")
              );
            }}
            onClick={() => {
              if (seleccion) colocar(i, seleccion);
            }}
            style={{
              border: `2px dashed ${
                corregido
                  ? correcta
                    ? "#26945b"
                    : "#d65353"
                  : "#b4955d"
              }`,
              borderRadius: 12,
              padding: 16,
              cursor: "pointer",
            }}
          >
            <strong>{i + 1}. </strong>

            {respuestas[i] || "Coloca aquí una calle"}

            {corregido && (
              <div
                style={{
                  marginTop: 8,
                  color: correcta ? "#26945b" : "#d65353",
                }}
              >
                {correcta
                  ? "✓ ¡Correcto!"
                  : "✗ Respuesta correcta: " + calle.nombre}
              </div>
            )}
          </div>
        );
      })}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <button
          style={{
            ...boton,
            opacity:
              Object.keys(respuestas).length === 5 &&
              !corregido
                ? 1
                : 0.5,
          }}
          disabled={
            corregido ||
            Object.keys(respuestas).length !== 5
          }
          onClick={comprobar}
        >
          Comprobar respuestas
        </button>

        <button
          style={boton}
          onClick={() => nuevaRonda(calles)}
        >
          Nueva ronda
        </button>
      </div>
    </div>
  );
}
