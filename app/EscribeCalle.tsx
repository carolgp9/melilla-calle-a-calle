
"use client";

import { useEffect, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
  MapContainer,
  Polyline,
  useMap,
} from "react-leaflet";

import MapaBase from "./MapaBase";

import {
  cargarCalles,
  normalizarNombre,
  type Calle,
} from "./calles";

function AjustarMapa({
  calle,
}: {
  calle: Calle | null;
}) {
  const mapa = useMap();

  useEffect(() => {
    if (!calle) return;

    const limites = L.latLngBounds(
      calle.trazados.flat()
    );

    if (!limites.isValid()) return;

    const ajustar = () => {
      mapa.invalidateSize();

      mapa.fitBounds(limites, {
        padding: [70, 70],
        maxZoom: 17,
        animate: false,
      });
    };

    ajustar();

    const temporizador = setTimeout(
      ajustar,
      200
    );

    return () => clearTimeout(temporizador);
  }, [calle, mapa]);

  return null;
}

export default function EscribeCalle() {
  const [calles, setCalles] = useState<Calle[]>([]);
  const [actual, setActual] = useState<Calle | null>(null);
  const [respuesta, setRespuesta] = useState("");
  const [resultado, setResultado] = useState("");
  const [aciertos, setAciertos] = useState(0);
  const [errores, setErrores] = useState(0);
  const [pista, setPista] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  useEffect(() => {
    let cancelado = false;

    cargarCalles()
      .then((datos) => {
        if (cancelado) return;

        const validas = datos.filter(
          (calle) =>
            calle.trazados.some(
              (trazado) => trazado.length >= 2
            )
        );

        if (!validas.length) {
          throw new Error(
            "No hay calles disponibles."
          );
        }

        setCalles(validas);

        setActual(
          validas[
            Math.floor(
              Math.random() * validas.length
            )
          ]
        );

        setCargando(false);
      })
      .catch(() => {
        if (cancelado) return;

        setErrorCarga(
          "No se han podido cargar las calles. Inténtalo de nuevo."
        );

        setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  function comprobar() {
    if (!actual || !respuesta.trim() || resultado) {
      return;
    }

    const correcta =
      normalizarNombre(respuesta) ===
      normalizarNombre(actual.nombre);

    if (correcta) {
      setAciertos((n) => n + 1);
      setResultado("correcto");
    } else {
      setErrores((n) => n + 1);
      setResultado("incorrecto");
    }
  }

  function siguiente() {
    const disponibles = calles.filter(
      (calle) => calle.nombre !== actual?.nombre
    );

    const opciones = disponibles.length
      ? disponibles
      : calles;

    if (!opciones.length) return;

    setActual(
      opciones[
        Math.floor(
          Math.random() * opciones.length
        )
      ]
    );

    setRespuesta("");
    setResultado("");
    setPista(false);
  }

  const colorCalle =
    resultado === "correcto"
      ? "#26945b"
      : resultado === "incorrecto"
        ? "#dc5656"
        : "#d4a43b";

  return (
    <section>
      <h2>Escribe la calle</h2>

      <p style={{ color: "#718096" }}>
        Observa la calle resaltada en dorado y escribe
        su nombre.
      </p>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 10,
        marginBottom: 20,
        textAlign: "center",
      }}>
        <div className="card">
          <strong style={{
            color: "#32966b",
            fontSize: 28,
          }}>
            {aciertos}
          </strong>
          <p>Aciertos</p>
        </div>

        <div className="card">
          <strong style={{
            color: "#dc5656",
            fontSize: 28,
          }}>
            {errores}
          </strong>
          <p>Errores</p>
        </div>

        <div className="card">
          <strong style={{
            color: "#c6a46c",
            fontSize: 28,
          }}>
            {aciertos + errores === 0
              ? 0
              : Math.round(
                  aciertos /
                  (aciertos + errores) * 100
                )}%
          </strong>
          <p>Precisión</p>
        </div>
      </div>

      {cargando && (
        <p>Cargando el callejero de Melilla...</p>
      )}

      {errorCarga && (
        <div className="card">
          <p>{errorCarga}</p>

          <button
            className="btn"
            onClick={() => window.location.reload()}
          >
            Reintentar
          </button>
        </div>
      )}

      <MapContainer
        center={[35.2905, -2.9381]}
        zoom={15}
        minZoom={12}
        maxZoom={19}
        preferCanvas={true}
        className="map-container"
        style={{
          width: "100%",
          height: 550,
          background: "#eee9df",
          border: "2px solid #c6a46c",
          borderRadius: 14,
          zIndex: 1,
          boxSizing: "border-box",
        }}
      >

        <MapaBase />

        <AjustarMapa calle={actual} />

        {actual && (
          <>
            <Polyline
              positions={actual.trazados}
              pathOptions={{
                color: "#142b40",
                weight: 11,
                opacity: 0.9,
                lineCap: "round",
                lineJoin: "round",
                interactive: false,
              }}
            />

            <Polyline
              positions={actual.trazados}
              pathOptions={{
                color: colorCalle,
                weight: 7,
                opacity: 1,
                lineCap: "round",
                lineJoin: "round",
                interactive: false,
              }}
            />
          </>
        )}

      </MapContainer>

      <p style={{
        fontSize: 12,
        color: "#718096",
      }}>
        Datos cartográficos ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          OpenStreetMap contributors
        </a>
        {" "}· Geofabrik · ODbL
      </p>

      {actual && (
        <div
          className="card"
          style={{ marginTop: 20 }}
        >
          <h2>¿Cómo se llama esta calle?</h2>

          <form onSubmit={(e) => {
            e.preventDefault();
            comprobar();
          }}>
            <input
              value={respuesta}
              onChange={(e) =>
                setRespuesta(e.target.value)
              }
              placeholder="Escribe el nombre de la calle..."
              disabled={!!resultado}
              autoComplete="off"
              style={{
                width: "100%",
                marginBottom: 15,
                boxSizing: "border-box",
              }}
            />

            <div style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
            }}>
              <button
                className="btn"
                type="submit"
                disabled={
                  !respuesta.trim() || !!resultado
                }
              >
                Comprobar respuesta
              </button>

              <button
                className="btn"
                type="button"
                disabled={!!resultado}
                onClick={() => setPista(true)}
                style={{
                  background: "#c6a46c",
                  color: "#142b40",
                }}
              >
                Ver pista
              </button>
            </div>
          </form>

          {pista && !resultado && (
            <div style={{
              background: "#f5eddc",
              color: "#806433",
              padding: 15,
              borderRadius: 10,
              marginTop: 15,
            }}>
              Pista: el nombre comienza por{" "}
              <strong>
                {normalizarNombre(actual.nombre)
                  .slice(0, 3)
                  .toUpperCase()}...
              </strong>
            </div>
          )}

          {resultado && (
            <div style={{
              background: resultado === "correcto"
                ? "#e4f5eb"
                : "#fce8e8",
              padding: 18,
              borderRadius: 12,
              marginTop: 20,
            }}>
              <strong style={{
                color: resultado === "correcto"
                  ? "#32966b"
                  : "#dc5656",
              }}>
                {resultado === "correcto"
                  ? "¡Correcto, Lucía!"
                  : "¡Sigue practicando!"}
              </strong>

              <p>
                La calle es:{" "}
                <strong>{actual.nombre}</strong>
              </p>

              <button
                className="btn"
                onClick={siguiente}
              >
                Siguiente calle →
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
