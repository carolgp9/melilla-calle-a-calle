
"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cargarCalles, type Calle } from "./calles";
import MapaBase from "./MapaBase";

type Fase = "configuracion" | "examen" | "resultado";

function AjustarMapa({ calle }: { calle: Calle }) {
  const mapa = useMap();

  useEffect(() => {
    mapa.invalidateSize();

    mapa.fitBounds(
      L.latLngBounds(calle.trazados.flat()),
      {
        padding: [85, 85],
        maxZoom: 17,
      }
    );
  }, [calle, mapa]);

  return null;
}

function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

function esCorrecta(respuesta: string, nombre: string) {
  return respuesta.trim().normalize("NFC") ===
    nombre.trim().normalize("NFC");
}

function formatoTiempo(segundos: number) {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;

  return (
    String(minutos).padStart(2, "0") +
    ":" +
    String(resto).padStart(2, "0")
  );
}

export default function SimulacroMelilla() {
  const [calles, setCalles] = useState<Calle[]>([]);
  const [fase, setFase] =
    useState<Fase>("configuracion");

  const [cantidad, setCantidad] = useState(20);
  const [duracion, setDuracion] = useState(30);
  const [preguntas, setPreguntas] = useState<Calle[]>([]);

  const [respuestas, setRespuestas] = useState<
    Record<number, string>
  >({});

  const [indice, setIndice] = useState(0);
  const [tiempo, setTiempo] = useState(0);
  const [inicio, setInicio] = useState(0);
  const [limite, setLimite] = useState(0);
  const [tiempoEmpleado, setTiempoEmpleado] = useState(0);

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [revision, setRevision] = useState<number | null>(null);
  const [guardado, setGuardado] = useState(true);

  useEffect(() => {
    cargarCalles()
      .then((datos) => {
        const nombres = new Set<string>();

        const validas = datos.filter((calle) => {
          if (
            !calle.nombre.trim() ||
            nombres.has(calle.nombre) ||
            !calle.trazados.some((t) => t.length >= 2)
          ) {
            return false;
          }

          nombres.add(calle.nombre);
          return true;
        });

        setCalles(validas);
        setCargando(false);
      })
      .catch(() => {
        setError("No se pudo cargar el callejero.");
        setCargando(false);
      });
  }, []);

  useEffect(() => {
    if (fase !== "examen") return;

    function actualizarTiempo() {
      const ahora = Date.now();

      if (duracion === 0) {
        setTiempo(
          Math.floor((ahora - inicio) / 1000)
        );
        return;
      }

      const restante = Math.max(
        0,
        Math.ceil((limite - ahora) / 1000)
      );

      setTiempo(restante);

      if (restante === 0) {
        setTiempoEmpleado(duracion * 60);
        setFase("resultado");
      }
    }

    actualizarTiempo();

    const intervalo = window.setInterval(
      actualizarTiempo,
      1000
    );

    return () => window.clearInterval(intervalo);
  }, [fase, duracion, inicio, limite]);

  const aciertos = preguntas.filter(
    (calle, i) =>
      esCorrecta(respuestas[i] || "", calle.nombre)
  ).length;

  const blancas = preguntas.filter(
    (_, i) => !(respuestas[i] || "").trim()
  ).length;

  const fallos = preguntas.length - aciertos - blancas;

  const contestadas = preguntas.length - blancas;

  const nota = preguntas.length
    ? (aciertos / preguntas.length) * 10
    : 0;

  useEffect(() => {
    if (fase !== "resultado" || !preguntas.length) {
      return;
    }

    try {
      const historial = JSON.parse(
        localStorage.getItem("melilla-simulacros") || "[]"
      );

      const id = String(inicio);

      const resultado = {
        id,
        fecha: new Date().toISOString(),
        total: preguntas.length,
        aciertos,
        fallos,
        blancas,
        nota,
        tiempoEmpleado,
        preguntas: preguntas.map((calle, i) => ({
          calle: calle.nombre,
          respuesta: respuestas[i] || "",
          correcta: esCorrecta(
            respuestas[i] || "",
            calle.nombre
          ),
        })),
      };

      if (!historial.some(
        (item: { id: string }) => item.id === id
      )) {
        localStorage.setItem(
          "melilla-simulacros",
          JSON.stringify([...historial, resultado])
        );
      }

      setGuardado(true);
    } catch {
      setGuardado(false);
    }
  }, [
    fase,
    preguntas,
    respuestas,
    inicio,
    aciertos,
    fallos,
    blancas,
    nota,
    tiempoEmpleado,
  ]);

  function comenzar() {
    if (calles.length < cantidad) {
      setError("No hay suficientes calles disponibles.");
      return;
    }

    const ahora = Date.now();

    setPreguntas(mezclar(calles).slice(0, cantidad));
    setRespuestas({});
    setIndice(0);
    setRevision(null);
    setInicio(ahora);
    setLimite(ahora + duracion * 60000);
    setTiempo(duracion * 60);
    setTiempoEmpleado(0);
    setError("");
    setGuardado(true);
    setFase("examen");
  }

  function finalizar() {
    const confirmar = window.confirm(
      "¿Quieres finalizar el examen? " +
      "Tienes " + blancas +
      " preguntas sin contestar."
    );

    if (!confirmar) return;

    setTiempoEmpleado(
      Math.floor((Date.now() - inicio) / 1000)
    );

    setFase("resultado");
  }

  function abandonar() {
    if (
      window.confirm(
        "¿Seguro que quieres abandonar el examen? " +
        "No se guardarán los resultados."
      )
    ) {
      setFase("configuracion");
    }
  }

  const boton = {
    padding: "12px 18px",
    borderRadius: 10,
    border: "1px solid #b4955d",
    background: "#b4955d",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  };

  const panel = {
    padding: 22,
    borderRadius: 14,
    border: "1px solid #b4955d",
  };

  if (cargando) {
    return <p>Preparando el callejero de Melilla...</p>;
  }

  if (fase === "configuracion") {
    return (
      <div style={{ display: "grid", gap: 20 }}>

        <div>
          <h2>Simulacros de examen</h2>

          <p>
            Pon a prueba tus conocimientos del
            callejero de Melilla en condiciones
            similares a las de un examen.
          </p>
        </div>

        <div
          style={{
            background: "#142b40",
            color: "#ffffff",
            padding: 25,
            borderRadius: 15,
            textAlign: "center",
          }}
        >
          <h2 style={{ color: "#e5c997" }}>
            Tu plaza empieza aquí
          </h2>

          <p>
            Identifica las calles señaladas en
            el mapa y escribe su nombre exacto.
          </p>
        </div>

        <div style={panel}>
          <h3>Número de preguntas</h3>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {[10, 20, 30, 50].map((n) => (
              <button
                key={n}
                onClick={() => setCantidad(n)}
                style={{
                  ...boton,
                  background:
                    cantidad === n
                      ? "#142b40"
                      : "#b4955d",
                }}
              >
                {n} preguntas
              </button>
            ))}
          </div>
        </div>

        <div style={panel}>
          <h3>Tiempo del examen</h3>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {[0, 15, 30, 45, 60].map((n) => (
              <button
                key={n}
                onClick={() => setDuracion(n)}
                style={{
                  ...boton,
                  background:
                    duracion === n
                      ? "#142b40"
                      : "#b4955d",
                }}
              >
                {n === 0 ? "Sin límite" : n + " min"}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            background: "#f5eddc",
            color: "#806433",
            padding: 20,
            borderRadius: 14,
          }}
        >
          <h3>Normas del examen</h3>

          <ul style={{ lineHeight: 1.9 }}>
            <li>Mapa real de Melilla sin nombres.</li>
            <li>Calles seleccionadas aleatoriamente.</li>
            <li>Escribe el nombre completo y exacto.</li>
            <li>Las tildes son obligatorias.</li>
            <li>Respeta las mayúsculas y minúsculas.</li>
            <li>No se admiten errores ortográficos.</li>
            <li>No hay pistas ni ayudas.</li>
            <li>Corrección al finalizar el examen.</li>
            <li>Los errores no restan puntos.</li>
          </ul>
        </div>

        {error && (
          <p style={{ color: "#d65353" }}>
            {error}
          </p>
        )}

        <button
          style={{
            ...boton,
            background: "#142b40",
            padding: 18,
            fontSize: 17,
          }}
          disabled={!calles.length}
          onClick={comenzar}
        >
          Comenzar simulacro
        </button>

        <small style={{ textAlign: "center" }}>
          Cada esfuerzo cuenta. Confía en ti.
        </small>

      </div>
    );
  }

  if (fase === "examen") {
    const actual = preguntas[indice];

    return (
      <div style={{ display: "grid", gap: 18 }}>

        <h2>Simulacro de examen</h2>

        <div
          style={{
            ...panel,
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 15,
          }}
        >
          <strong>
            Pregunta {indice + 1} de {preguntas.length}
          </strong>

          <strong>
            Contestadas: {contestadas}/{preguntas.length}
          </strong>

          <strong
            style={{
              color:
                duracion > 0 && tiempo <= 60
                  ? "#d65353"
                  : "#b4955d",
              fontSize: 20,
            }}
          >
            {duracion === 0
              ? "Tiempo: "
              : "Restante: "}
            {formatoTiempo(tiempo)}
          </strong>
        </div>

        <div
          style={{
            background: "#e5e7eb",
            height: 8,
            borderRadius: 10,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: "#b4955d",
              height: "100%",
              width:
                (contestadas / preguntas.length) *
                100 + "%",
              transition: "width 0.3s",
            }}
          />
        </div>

        <div
          style={{
            background: "#142b40",
            color: "#ffffff",
            padding: 22,
            borderRadius: 14,
            textAlign: "center",
          }}
        >
          <h2 style={{ color: "#ffffff" }}>
            ¿Cómo se llama la calle señalada?
          </h2>

          <p style={{ color: "#e5c997" }}>
            Escribe su nombre exacto.
          </p>
        </div>

        <MapContainer
          center={[35.2923, -2.9381]}
          zoom={15}
          maxZoom={21}
          preferCanvas={true}
          style={{
            height: 550,
            width: "100%",
            borderRadius: 14,
            background: "#eee9df",
            border: "2px solid #b4955d",
            boxSizing: "border-box",
            zIndex: 1,
          }}
        >
          <MapaBase />

          <AjustarMapa calle={actual} />

          <Polyline
            positions={actual.trazados}
            pathOptions={{
              color: "#142b40",
              weight: 12,
              opacity: 1,
              interactive: false,
            }}
          />

          <Polyline
            positions={actual.trazados}
            pathOptions={{
              color: "#b4955d",
              weight: 7,
              opacity: 1,
              interactive: false,
            }}
          />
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

        <div style={panel}>
          <label
            htmlFor="respuesta-examen"
            style={{
              display: "block",
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            Tu respuesta
          </label>

          <input
            id="respuesta-examen"
            type="text"
            value={respuestas[indice] || ""}
            placeholder="Escribe el nombre de la calle..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => {
              const valor = e.target.value;

              setRespuestas((anteriores) => ({
                ...anteriores,
                [indice]: valor,
              }));
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                indice < preguntas.length - 1
              ) {
                setIndice((n) => n + 1);
              }
            }}
            style={{
              width: "100%",
              padding: 15,
              fontSize: 18,
              border: "2px solid #b4955d",
              borderRadius: 10,
              boxSizing: "border-box",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <button
            disabled={indice === 0}
            onClick={() => setIndice((n) => n - 1)}
            style={{
              ...boton,
              opacity: indice === 0 ? 0.4 : 1,
            }}
          >
            ← Anterior
          </button>

          {indice < preguntas.length - 1 ? (
            <button
              onClick={() => setIndice((n) => n + 1)}
              style={{
                ...boton,
                background: "#142b40",
              }}
            >
              Siguiente →
            </button>
          ) : (
            <button
              onClick={finalizar}
              style={{
                ...boton,
                background: "#26945b",
              }}
            >
              Finalizar examen
            </button>
          )}
        </div>

        <div style={panel}>
          <h3>Preguntas del examen</h3>

          <p style={{ color: "#718096" }}>
            Puedes volver a cualquier pregunta
            antes de finalizar.
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            {preguntas.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndice(i)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 8,
                  border:
                    i === indice
                      ? "3px solid #b4955d"
                      : "1px solid #cccccc",
                  background:
                    i === indice
                      ? "#142b40"
                      : (respuestas[i] || "").trim()
                      ? "#b4955d"
                      : "#ffffff",
                  color:
                    i === indice ||
                    (respuestas[i] || "").trim()
                      ? "#ffffff"
                      : "#142b40",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>

          <p style={{ fontSize: 13 }}>
            Dorado: contestada · Blanco: pendiente
            · Azul: pregunta actual
          </p>
        </div>

        <button
          onClick={finalizar}
          style={{
            ...boton,
            background: "#26945b",
          }}
        >
          Entregar examen
        </button>

        <button
          onClick={abandonar}
          style={{
            ...boton,
            background: "#ffffff",
            color: "#d65353",
            border: "1px solid #d65353",
          }}
        >
          Abandonar examen
        </button>

      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>

      <h2>Resultado del simulacro</h2>

      <div
        style={{
          background: "#142b40",
          color: "#ffffff",
          borderRadius: 18,
          padding: 30,
          textAlign: "center",
        }}
      >
        <p style={{ color: "#e5c997" }}>
          TU NOTA FINAL
        </p>

        <div
          style={{
            fontSize: 65,
            fontWeight: 800,
            color: "#e5c997",
          }}
        >
          {nota.toFixed(2)}
        </div>

        <p>Sobre 10 puntos</p>

        <h3 style={{ color: "#ffffff" }}>
          {nota >= 9
            ? "¡Excelente trabajo!"
            : nota >= 7
            ? "¡Vas por muy buen camino!"
            : nota >= 5
            ? "¡Sigue trabajando así!"
            : "Cada error es una oportunidad para aprender."}
        </h3>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(110px, 1fr))",
          gap: 12,
          textAlign: "center",
        }}
      >
        {[
          {
            titulo: "Preguntas",
            valor: preguntas.length,
            color: "#142b40",
          },
          {
            titulo: "Aciertos",
            valor: aciertos,
            color: "#26945b",
          },
          {
            titulo: "Errores",
            valor: fallos,
            color: "#d65353",
          },
          {
            titulo: "En blanco",
            valor: blancas,
            color: "#b4955d",
          },
          {
            titulo: "Tiempo",
            valor: formatoTiempo(tiempoEmpleado),
            color: "#142b40",
          },
        ].map((dato) => (
          <div key={dato.titulo} style={panel}>
            <small>{dato.titulo}</small>

            <h2 style={{ color: dato.color }}>
              {dato.valor}
            </h2>
          </div>
        ))}
      </div>

      <h3>Corrección del examen</h3>

      <p>
        Pulsa sobre Ver en el mapa para repasar
        la ubicación de cada calle.
      </p>

      {preguntas.map((calle, i) => {
        const respuesta = respuestas[i] || "";

        const correcta = esCorrecta(
          respuesta,
          calle.nombre
        );

        const vacia = !respuesta.trim();

        return (
          <div
            key={i}
            style={{
              padding: 18,
              borderRadius: 12,
              border:
                "1px solid " +
                (correcta
                  ? "#26945b"
                  : vacia
                  ? "#b4955d"
                  : "#d65353"),
              background:
                correcta
                  ? "#e5f5eb"
                  : vacia
                  ? "#f5eddc"
                  : "#fceaea",
            }}
          >
            <strong
              style={{
                color:
                  correcta
                    ? "#26945b"
                    : vacia
                    ? "#806433"
                    : "#d65353",
              }}
            >
              Pregunta {i + 1} —{" "}
              {correcta
                ? "Correcta"
                : vacia
                ? "Sin contestar"
                : "Incorrecta"}
            </strong>

            <p>
              Tu respuesta:{" "}
              <strong>
                {respuesta || "Sin respuesta"}
              </strong>
            </p>

            <p>
              Nombre correcto:{" "}
              <strong style={{ color: "#26945b" }}>
                {calle.nombre}
              </strong>
            </p>

            <button
              style={{
                ...boton,
                background: "#142b40",
              }}
              onClick={() =>
                setRevision(
                  revision === i ? null : i
                )
              }
            >
              {revision === i
                ? "Ocultar mapa"
                : "Ver en el mapa"}
            </button>

            {revision === i && (
              <div style={{ marginTop: 15 }}>
                <MapContainer
                  key={"revision-" + i}
                  center={[35.2923, -2.9381]}
                  zoom={16}
                  maxZoom={21}
                  preferCanvas={true}
                  style={{
                    height: 400,
                    width: "100%",
                    borderRadius: 12,
                    background: "#eee9df",
                    zIndex: 1,
                  }}
                >
                  <MapaBase />

                  <AjustarMapa calle={calle} />

                  <Polyline
                    positions={calle.trazados}
                    pathOptions={{
                      color: "#142b40",
                      weight: 12,
                      interactive: false,
                    }}
                  />

                  <Polyline
                    positions={calle.trazados}
                    pathOptions={{
                      color: "#26945b",
                      weight: 8,
                      interactive: false,
                    }}
                  />
                </MapContainer>
              </div>
            )}
          </div>
        );
      })}

      <div
        style={{
          background: "#142b40",
          color: "#e5c997",
          padding: 25,
          borderRadius: 14,
          textAlign: "center",
        }}
      >
        <h3>Un sueño, una meta, una plaza.</h3>

        <p>
          Nunca olvides por qué empezaste.
          Cada pequeño esfuerzo te acerca a tu sueño.
        </p>

        <p
          style={{
            fontFamily: "cursive",
            fontSize: 22,
          }}
        >
          Carol Glez.
        </p>
      </div>

      <button
        style={{
          ...boton,
          background: "#142b40",
          padding: 16,
        }}
        onClick={() => {
          setRevision(null);
          setFase("configuracion");
        }}
      >
        Realizar otro simulacro
      </button>

      <small style={{ textAlign: "center" }}>
        {guardado
          ? "Resultado guardado en este dispositivo."
          : "No se ha podido guardar el resultado."}
      </small>

    </div>
  );
}
