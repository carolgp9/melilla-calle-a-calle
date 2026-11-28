
"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  cargarCalles,
  normalizarNombre,
  type Calle,
} from "./calles";

export default function EscribeCalle() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const highlightRef = useRef<L.FeatureGroup | null>(null);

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
    if (!containerRef.current) return;

    let cancelado = false;

    const map = L.map(containerRef.current, {
      center: [35.2905, -2.9381],
      zoom: 15,
      minZoom: 12,
      maxZoom: 19,
    });

    mapRef.current = map;

    cargarCalles()
      .then((datos) => {
        if (cancelado) return;

        if (!datos.length) {
          throw new Error("No hay calles disponibles.");
        }

        datos.forEach((calle) => {
          calle.trazados.forEach((trazado) => {
            L.polyline(trazado, {
              color: "#b5bec8",
              weight: 3,
              opacity: 0.9,
              interactive: false,
            }).addTo(map);
          });
        });

        setCalles(datos);

        setActual(
          datos[Math.floor(Math.random() * datos.length)]
        );

        setCargando(false);
        map.invalidateSize();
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
      map.remove();
      mapRef.current = null;
      highlightRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !actual) return;

    if (highlightRef.current) {
      map.removeLayer(highlightRef.current);
    }

    const grupo = L.featureGroup();

    actual.trazados.forEach((trazado) => {
      L.polyline(trazado, {
        color: "#d4a43b",
        weight: 7,
        opacity: 1,
      }).addTo(grupo);
    });

    grupo.addTo(map);
    highlightRef.current = grupo;

    map.fitBounds(grupo.getBounds(), {
      padding: [70, 70],
      maxZoom: 17,
    });
  }, [actual]);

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
      opciones[Math.floor(Math.random() * opciones.length)]
    );

    setRespuesta("");
    setResultado("");
    setPista(false);
  }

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
                  aciertos / (aciertos + errores) * 100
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

      <div
        ref={containerRef}
        className="map-container"
        style={{
          background: "#f0f2f5",
          border: "2px solid #c6a46c",
          zIndex: 1,
        }}
      />

      <p style={{ fontSize: 12 }}>
        Datos cartográficos ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          OpenStreetMap contributors
        </a>
      </p>

      {actual && (
        <div className="card" style={{ marginTop: 20 }}>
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
                disabled={!respuesta.trim() || !!resultado}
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
            <p>
              Pista: el nombre comienza por{" "}
              <strong>
                {normalizarNombre(actual.nombre)
                  .slice(0, 3).toUpperCase()}...
              </strong>
            </p>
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
                La calle es: {actual.nombre}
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
