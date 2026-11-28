
"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  Polyline,
  Marker,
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

function orientacion(calle: Calle) {
  const tramo = [...calle.trazados].sort(
    (a, b) => b.length - a.length
  )[0];

  const medio = Math.floor(tramo.length / 2);
  const a = tramo[Math.max(0, medio - 1)];
  const b = tramo[Math.min(tramo.length - 1, medio + 1)];

  const dx =
    (b[1] - a[1]) *
    Math.cos((a[0] * Math.PI) / 180);

  const dy = -(b[0] - a[0]);

  let angulo = Math.atan2(dy, dx) * 180 / Math.PI;

  if (angulo > 90) angulo -= 180;
  if (angulo < -90) angulo += 180;

  return angulo;
}

function escapar(texto: string) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
        padding: [85, 85],
        maxZoom: 18,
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
        const validas = datos.filter((calle) =>
          calle.trazados.some((tramo) => tramo.length >= 2)
        );

        if (validas.length < 5) {
          setError("No hay suficientes calles.");
          return;
        }

        setCalles(validas);
        nuevaRonda(validas);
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
    setSeleccion("");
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
          Arrastra cada nombre directamente sobre su calle.
          También puedes seleccionar un nombre y pulsar
          sobre el hueco correspondiente del mapa.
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
                e.dataTransfer.effectAllowed = "move";
              }}
              onClick={() => setSeleccion(nombre)}
              style={{
                ...boton,
                background:
                  seleccion === nombre
                    ? "#142b40"
                    : utilizado
                    ? "#999999"
                    : "#b4955d",
                opacity: utilizado ? 0.65 : 1,
              }}
            >
              {utilizado ? "✓ " : "↕ "}
              {nombre}
            </button>
          );
        })}
      </div>

      <p style={{ color: "#718096", margin: 0 }}>
        Calles colocadas: {Object.keys(respuestas).length} de 5
      </p>

      <MapContainer
        center={[35.2923, -2.9381]}
        zoom={16}
        style={{
          height: 550,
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
                weight: 8,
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

        {ronda.map((calle, i) => {
          const respuesta = respuestas[i];
          const correcta = respuesta === calle.nombre;
          const angulo = orientacion(calle);

          const fondo = corregido
            ? correcta
              ? "#26945b"
              : "#d65353"
            : respuesta
            ? "#142b40"
            : "#ffffff";

          const colorTexto =
            respuesta || corregido ? "#ffffff" : "#806433";

          const contenido = respuesta
            ? escapar(respuesta)
            : "Coloca aquí";

          const correccion =
            corregido && !correcta
              ? `<div style="
                  font-size:10px;
                  margin-top:4px;
                  background:white;
                  color:#26945b;
                  padding:4px;
                  border-radius:4px;
                ">Correcta: ${escapar(calle.nombre)}</div>`
              : "";

          return (
            <Marker
              key={`${numeroRonda}-${i}-${respuesta || "vacio"}-${corregido}`}
              position={centro(calle)}
              zIndexOffset={1000}
              icon={L.divIcon({
                className: "",
                html: `
                  <div style="
                    position:absolute;
                    left:50%;
                    top:50%;
                    transform:translate(-50%,-50%) rotate(${angulo}deg);
                    transform-origin:center;
                    background:${fondo};
                    color:${colorTexto};
                    border:2px ${respuesta ? "solid" : "dashed"} #b4955d;
                    border-radius:6px;
                    padding:7px 10px;
                    width:max-content;
                    max-width:190px;
                    white-space:normal;
                    text-align:center;
                    font-size:11px;
                    font-weight:700;
                    box-shadow:0 2px 6px #0003;
                    cursor:pointer;
                  ">
                    ${contenido}
                    ${correccion}
                  </div>
                `,
                iconSize: [1, 1],
                iconAnchor: [0, 0],
              })}
              eventHandlers={{
                click: () => {
                  if (seleccion) colocar(i, seleccion);
                },
                add: (e) => {
                  const elemento = e.target.getElement();

                  if (!elemento) return;

                  elemento.ondragover = (ev: DragEvent) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                  };

                  elemento.ondrop = (ev: DragEvent) => {
                    ev.preventDefault();
                    ev.stopPropagation();

                    const nombre =
                      ev.dataTransfer?.getData("text/plain");

                    if (nombre) colocar(i, nombre);
                  };
                },
              }}
            />
          );
        })}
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

      {corregido && (
        <div
          style={{
            padding: 18,
            borderRadius: 12,
            background: "#142b40",
            color: "white",
            textAlign: "center",
          }}
        >
          <h3>
            Has acertado{" "}
            {ronda.filter(
              (calle, i) => respuestas[i] === calle.nombre
            ).length}{" "}
            de 5 calles
          </h3>

          <p>
            Cada calle que aprendes es un paso más
            hacia tu plaza.
          </p>
        </div>
      )}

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
            background: "#142b40",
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
