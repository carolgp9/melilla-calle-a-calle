
"use client";

import { useEffect, useRef, useState } from "react";
import { cargarCalles } from "../calles";
import { callesDistritos } from "../callesDistritos";

type Punto = [number, number];

type Calle = {
  nombre: string;
  trazados: Punto[][];
};

type Pendiente = {
  barrio: string;
  calle: string;
};

function normalizar(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,;:]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function diagnosticoCalles() {
  const mapa = await cargarCalles();

  const disponibles = new Set(
    mapa
      .filter(c =>
        c.trazados.some(t =>
          t.length >= 2 &&
          t.every(p =>
            Number.isFinite(p[0]) &&
            Number.isFinite(p[1])
          )
        )
      )
      .map(c => normalizar(c.nombre))
  );

  const pendientes: Pendiente[] = [];

  for (const [barrio, calles] of Object.entries(callesDistritos)) {
    for (const calle of calles) {
      const nombres = [
        calle.nombre,
        ...calle.nombresMapa
      ];

      if (!nombres.some(n => disponibles.has(normalizar(n)))) {
        pendientes.push({
          barrio,
          calle: calle.nombre
        });
      }
    }
  }

  return { pendientes };
}

export default function Localizador() {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<any>(null);
  const capa = useRef<any>(null);
  const leaflet = useRef<any>(null);

  const [original, setOriginal] = useState<Calle[]>([]);
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [guardadas, setGuardadas] = useState<Calle[]>([]);
  const [seleccion, setSeleccion] = useState("");
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [mensaje, setMensaje] = useState("");
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    fetch("/callejero-melilla.json")
      .then(r => {
        if (!r.ok) {
          throw new Error("Error de carga");
        }
        return r.json();
      })
      .then(setOriginal)
      .catch(() =>
        setMensaje("No se pudo cargar el callejero")
      );

    diagnosticoCalles()
      .then(d => {
        setPendientes(d.pendientes);
        setCargando(false);
      })
      .catch(() => {
        setMensaje("Error en el diagnóstico");
      });

    try {
      const datos = localStorage.getItem(
        "melilla-trazados-pendientes"
      );

      if (datos) {
        setGuardadas(JSON.parse(datos));
      }
    } catch {
      setMensaje("No se pudo recuperar el progreso");
    }

    const css = document.createElement("link");

    css.rel = "stylesheet";
    css.href =
      "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

    document.head.appendChild(css);

    let activo = true;

    const iniciar = () => {
      if (
        !activo ||
        !contenedor.current ||
        mapa.current
      ) {
        return;
      }

      const L = (window as any).L;

      if (!L) return;

      leaflet.current = L;

      mapa.current = L.map(contenedor.current)
        .setView([35.2905, -2.9435], 15);

      L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }
      ).addTo(mapa.current);

      capa.current = L.layerGroup()
        .addTo(mapa.current);

      mapa.current.on("click", (e: any) => {
        setPuntos(prev => [
          ...prev,
          [e.latlng.lat, e.latlng.lng]
        ]);
      });

      setListo(true);
    };

    const script = document.createElement("script");

    script.src =
      "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

    script.onload = iniciar;

    script.onerror = () =>
      setMensaje("No se pudo cargar el mapa");

    if ((window as any).L) {
      iniciar();
    } else {
      document.head.appendChild(script);
    }

    return () => {
      activo = false;
      mapa.current?.remove();
      mapa.current = null;
      capa.current = null;
      css.remove();
      script.remove();
    };
  }, []);

  useEffect(() => {
    if (
      !listo ||
      !capa.current ||
      !leaflet.current
    ) {
      return;
    }

    const L = leaflet.current;

    capa.current.clearLayers();

    if (puntos.length > 1) {
      L.polyline(puntos, {
        color: "#dc2626",
        weight: 6
      }).addTo(capa.current);
    }

    puntos.forEach(p => {
      L.circleMarker(p, {
        radius: 5,
        color: "#dc2626",
        fillOpacity: 1
      }).addTo(capa.current);
    });
  }, [puntos, listo]);

  const restantes = pendientes.filter(
    p => !guardadas.some(
      g => g.nombre === p.calle
    )
  );

  function guardar() {
    if (!seleccion || puntos.length < 2) {
      setMensaje(
        "Selecciona una calle y marca al menos dos puntos."
      );
      return;
    }

    const nuevas: Calle[] = [
      ...guardadas.filter(
        g => g.nombre !== seleccion
      ),
      {
        nombre: seleccion,
        trazados: [puntos]
      }
    ];

    try {
      localStorage.setItem(
        "melilla-trazados-pendientes",
        JSON.stringify(nuevas)
      );

      setGuardadas(nuevas);
      setMensaje("Calle guardada: " + seleccion);
      setSeleccion("");
      setPuntos([]);
    } catch {
      setMensaje("No se pudo guardar la calle");
    }
  }

  function descargar() {
    if (!original.length) {
      setMensaje(
        "El callejero original todavía no está cargado."
      );
      return;
    }

    const resultado = [
      ...original,
      ...guardadas.filter(
        g => !original.some(
          o => normalizar(o.nombre) === normalizar(g.nombre)
        )
      )
    ];

    const blob = new Blob(
      [JSON.stringify(resultado)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = "callejero-melilla.json";

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );

    setMensaje("Archivo JSON descargado correctamente");
  }

  function eliminar(nombre: string) {
    const nuevas = guardadas.filter(
      g => g.nombre !== nombre
    );

    try {
      localStorage.setItem(
        "melilla-trazados-pendientes",
        JSON.stringify(nuevas)
      );

      setGuardadas(nuevas);
      setMensaje("Calle eliminada: " + nombre);
    } catch {
      setMensaje("No se pudo eliminar la calle");
    }
  }

  const boton = {
    padding: "12px 18px",
    borderRadius: 10,
    border: "none",
    cursor: "pointer",
    fontWeight: 600
  } as const;

  return (
    <main style={{
      maxWidth: 1200,
      margin: "auto",
      padding: 20,
      fontFamily: "Arial, sans-serif"
    }}>

      <h1>📍 Localizador de calles pendientes</h1>

      <p>Melilla, calle a calle · Administración</p>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        padding: 20,
        background: "#eef2ff",
        color: "#172554",
        borderRadius: 16,
        marginBottom: 20
      }}>

        <strong>
          Total: {cargando ? "..." : pendientes.length}
        </strong>

        <strong style={{ color: "#15803d" }}>
          Guardadas: {pendientes.length - restantes.length}
        </strong>

        <strong style={{ color: "#dc2626" }}>
          Pendientes: {cargando ? "..." : restantes.length}
        </strong>

      </div>

      {!cargando && restantes.length === 0 && (
        <div style={{
          padding: 15,
          background: "#dcfce7",
          color: "#166534",
          borderRadius: 12,
          marginBottom: 15
        }}>
          🎉 ¡No quedan calles pendientes de dibujar!
          Descarga el JSON y actualiza el callejero.
        </div>
      )}

      <select
        value={seleccion}
        onChange={e => {
          setSeleccion(e.target.value);
          setPuntos([]);
          setMensaje("");
        }}
        style={{
          width: "100%",
          padding: 14,
          marginBottom: 15,
          color: "#111827",
          background: "#ffffff",
          borderRadius: 10,
          border: "1px solid #ccc"
        }}
      >

        <option value="">
          Selecciona una calle pendiente
        </option>

        {restantes.map((p, i) => (
          <option
            key={i}
            value={p.calle}
          >
            Barrio {p.barrio} — {p.calle}
          </option>
        ))}

      </select>

      {seleccion && (
        <h3 style={{ color: "#2563eb" }}>
          Localizando: {seleccion}
        </h3>
      )}

      <p>
        Selecciona una calle y pulsa sobre el mapa
        siguiendo su recorrido real.
      </p>

      <div
        ref={contenedor}
        style={{
          height: "65vh",
          minHeight: 350,
          width: "100%",
          borderRadius: 16,
          overflow: "hidden",
          background: "#e5e7eb",
          zIndex: 0
        }}
      />

      <p>
        Puntos marcados: <strong>{puntos.length}</strong>
      </p>

      <div style={{
        display: "flex",
        gap: 10,
        flexWrap: "wrap",
        marginTop: 15
      }}>

        <button
          style={{
            ...boton,
            background: "#e5e7eb",
            color: "#111827"
          }}
          onClick={() =>
            setPuntos(p => p.slice(0, -1))
          }
        >
          ↩ Deshacer último punto
        </button>

        <button
          style={{
            ...boton,
            background: "#fee2e2",
            color: "#991b1b"
          }}
          onClick={() => setPuntos([])}
        >
          Limpiar trazado
        </button>

        <button
          onClick={guardar}
          disabled={!seleccion || puntos.length < 2}
          style={{
            ...boton,
            background: "#15803d",
            color: "white",
            opacity:
              !seleccion || puntos.length < 2
                ? 0.5
                : 1
          }}
        >
          ✓ Guardar calle
        </button>

        <button
          onClick={descargar}
          disabled={!original.length}
          style={{
            ...boton,
            background: "#2563eb",
            color: "white"
          }}
        >
          ⬇ Descargar JSON completo
        </button>

      </div>

      {mensaje && (
        <p
          role="status"
          style={{
            padding: 15,
            background: "#f1f5f9",
            color: "#172554",
            borderRadius: 10,
            marginTop: 15
          }}
        >
          {mensaje}
        </p>
      )}

      <h2>Calles incorporadas ({guardadas.length})</h2>

      {guardadas.length === 0 && (
        <p>Todavía no has guardado ninguna calle.</p>
      )}

      {guardadas.map(g => (
        <div
          key={g.nombre}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            padding: 12,
            borderBottom: "1px solid #ccc"
          }}
        >

          <span>✓ {g.nombre}</span>

          <button
            style={{
              ...boton,
              background: "#fee2e2",
              color: "#991b1b"
            }}
            onClick={() => eliminar(g.nombre)}
          >
            Eliminar
          </button>

        </div>
      ))}

    </main>
  );
}
