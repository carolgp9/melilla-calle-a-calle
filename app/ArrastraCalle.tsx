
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
import { cargarCalles, type Calle } from "./calles";
import MapaBase from "./MapaBase";

type Punto = [number, number];

function longitud(tramo: Punto[]) {
  let total = 0;

  for (let i = 1; i < tramo.length; i++) {
    total += L.latLng(tramo[i - 1]).distanceTo(tramo[i]);
  }

  return total;
}

function tramoPrincipal(calle: Calle): Punto[] {
  return [...calle.trazados]
    .filter((t) => t.length >= 2)
    .sort((a, b) => longitud(b) - longitud(a))[0];
}

function posicion(calle: Calle) {
  const tramo = tramoPrincipal(calle);
  const mitad = longitud(tramo) / 2;
  let acumulado = 0;

  for (let i = 1; i < tramo.length; i++) {
    const a = tramo[i - 1];
    const b = tramo[i];

    const distancia = L.latLng(a).distanceTo(b);

    if (distancia > 0 && acumulado + distancia >= mitad) {
      const proporcion = (mitad - acumulado) / distancia;

      const punto: Punto = [
        a[0] + (b[0] - a[0]) * proporcion,
        a[1] + (b[1] - a[1]) * proporcion,
      ];

      const dx =
        (b[1] - a[1]) *
        Math.cos((a[0] * Math.PI) / 180);

      const dy = -(b[0] - a[0]);

      let angulo = Math.atan2(dy, dx) * 180 / Math.PI;

      if (angulo > 90) angulo -= 180;
      if (angulo < -90) angulo += 180;

      return { punto, angulo };
    }

    acumulado += distancia;
  }

  return { punto: tramo[0], angulo: 0 };
}

function centro(calle: Calle): Punto {
  return posicion(calle).punto;
}

function distancia(a: Calle, b: Calle) {
  return L.latLng(centro(a)).distanceTo(centro(b));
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
    const puntos = calles.map(centro);

    if (puntos.length) {
      mapa.invalidateSize();

      mapa.fitBounds(L.latLngBounds(puntos), {
        padding: [85, 85],
        maxZoom: 19,
      });
    }
  }, [calles, mapa]);

  return null;
}

function SoltarEnMapa({
  calles,
  colocar,
  corregido,
}: {
  calles: Calle[];
  colocar: (i: number, nombre: string) => void;
  corregido: boolean;
}) {
  const mapa = useMap();

  useEffect(() => {
    const contenedor = mapa.getContainer();

    function permitir(e: DragEvent) {
      if (!corregido) {
        e.preventDefault();
      }
    }

    function soltar(e: DragEvent) {
      e.preventDefault();

      if (corregido) return;

      const nombre = e.dataTransfer?.getData("text/plain");

      if (!nombre) return;

      const punto = mapa.mouseEventToLayerPoint(e);

      let mejorIndice = -1;
      let menorDistancia = 30;

      calles.forEach((calle, indice) => {
        calle.trazados.forEach((tramo) => {
          for (let i = 1; i < tramo.length; i++) {
            const a = mapa.latLngToLayerPoint(tramo[i - 1]);
            const b = mapa.latLngToLayerPoint(tramo[i]);

            const d = L.LineUtil.pointToSegmentDistance(
              punto,
              a,
              b
            );

            if (d < menorDistancia) {
              menorDistancia = d;
              mejorIndice = indice;
            }
          }
        });
      });

      if (mejorIndice !== -1) {
        colocar(mejorIndice, nombre);
      }
    }

    contenedor.addEventListener("dragover", permitir);
    contenedor.addEventListener("drop", soltar);

    return () => {
      contenedor.removeEventListener("dragover", permitir);
      contenedor.removeEventListener("drop", soltar);
    };
  }, [mapa, calles, colocar, corregido]);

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
    const candidatas = datos.filter(
      (c) => longitud(tramoPrincipal(c)) >= 40
    );

    let elegidas: Calle[] = [];

    for (let intento = 0; intento < 30; intento++) {
      const inicial =
        candidatas[Math.floor(Math.random() * candidatas.length)];

      if (!inicial) break;

      const cercanas = candidatas
        .filter((c) => distancia(c, inicial) <= 650)
        .sort(
          (a, b) =>
            distancia(a, inicial) - distancia(b, inicial)
        );

      const grupo: Calle[] = [inicial];

      for (const calle of cercanas) {
        if (
          grupo.every(
            (otra) =>
              otra.nombre !== calle.nombre &&
              distancia(calle, otra) >= 125
          )
        ) {
          grupo.push(calle);
        }

        if (grupo.length === 5) break;
      }

      if (grupo.length === 5) {
        elegidas = mezclar(grupo);
        break;
      }
    }

    if (elegidas.length !== 5) {
      setError(
        "No se pudo preparar una ronda. Inténtalo de nuevo."
      );
      return;
    }

    setError("");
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

  if (error) {
    return (
      <div>
        <p>{error}</p>
        <button
          style={boton}
          onClick={() => {
            if (calles.length) nuevaRonda(calles);
            else window.location.reload();
          }}
        >
          Volver a intentar
        </button>
      </div>
    );
  }

  if (!ronda.length) return <p>Cargando callejero...</p>;

  return (
    <div style={{ display: "grid", gap: 18 }}>

      <div>
        <h2>Arrastra y coloca</h2>

        <p>
          Arrastra cada nombre sobre su calle dorada.
          También puedes seleccionar un nombre y pulsar
          directamente sobre la calle.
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
        zoom={17}
        maxZoom={21}
        preferCanvas={true}
        style={{
          height: 600,
          width: "100%",
          borderRadius: 14,
          background: "#eee9df",
        }}
      >
        <AjustarMapa calles={ronda} />

        <SoltarEnMapa
          calles={ronda}
          colocar={colocar}
          corregido={corregido}
        />

        <MapaBase />

        {ronda.map((calle, i) => (
          <Polyline
            key={"borde-" + i}
            positions={calle.trazados}
            pathOptions={{
              color: "#142b40",
              weight: 12,
              opacity: 0.9,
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
          const { punto, angulo } = posicion(calle);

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
            : String(i + 1);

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
              key={`${numeroRonda}-${i}`}
              position={punto}
              zIndexOffset={1000}
              icon={L.divIcon({
                className: "",
                html: `
                  <div
                    data-indice="${i}"
                    style="
                    position:absolute;
                    left:50%;
                    top:50%;
                    transform:translate(-50%,-50%)
                      rotate(${respuesta ? angulo : 0}deg);
                    transform-origin:center;
                    background:${fondo};
                    color:${colorTexto};
                    border:2px solid #b4955d;
                    border-radius:${respuesta ? "5px" : "50%"};
                    padding:${respuesta ? "4px 7px" : "0"};
                    width:${respuesta ? "max-content" : "25px"};
                    min-height:25px;
                    line-height:${respuesta ? "14px" : "25px"};
                    max-width:135px;
                    text-align:center;
                    font-size:11px;
                    font-weight:700;
                    box-shadow:0 2px 5px #0003;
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
