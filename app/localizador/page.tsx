
"use client";

import { useEffect, useRef, useState } from "react";
import { diagnosticoCalles } from "../diagnosticoCalles";

type Punto = [number, number];

type Calle = {
  nombre: string;
  trazados: Punto[][];
};

type Pendiente = {
  barrio: string;
  calle: string;
};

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

  useEffect(() => {
    fetch("/callejero-melilla.json")
      .then(r => {
        if (!r.ok) throw new Error("Error de carga");
        return r.json();
      })
      .then(setOriginal)
      .catch(() => setMensaje("No se pudo cargar el callejero"));

    diagnosticoCalles()
      .then(d => setPendientes(d.pendientes))
      .catch(() => setMensaje("Error en el diagnóstico"));

    try {
      const datos = localStorage.getItem("melilla-trazados-pendientes");
      if (datos) setGuardadas(JSON.parse(datos));
    } catch {
      setMensaje("No se pudo recuperar el progreso");
    }

    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(css);

    let activo = true;

    const iniciar = () => {
      if (!activo || !contenedor.current || mapa.current) return;

      const L = (window as any).L;
      if (!L) return;

      leaflet.current = L;

      mapa.current = L.map(contenedor.current)
        .setView([35.2905, -2.9435], 15);

      L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors"
        }
      ).addTo(mapa.current);

      capa.current = L.layerGroup().addTo(mapa.current);

      mapa.current.on("click", (e: any) => {
        setPuntos(prev => [
          ...prev,
          [e.latlng.lat, e.latlng.lng]
        ]);
      });

      setListo(true);
    };

    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = iniciar;
    script.onerror = () => setMensaje("No se pudo cargar el mapa");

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
    if (!listo || !capa.current || !leaflet.current) return;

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
    p => !guardadas.some(g => g.nombre === p.calle)
  );

  function guardar() {
    if (!seleccion || puntos.length < 2) {
      setMensaje("Selecciona una calle y marca al menos dos puntos.");
      return;
    }

    const nuevas = [
      ...guardadas.filter(g => g.nombre !== seleccion),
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
      setMensaje("No se pudo guardar. Revisa el almacenamiento.");
    }
  }

  function descargar() {
    if (!original.length) {
      setMensaje("El callejero original todavía no está cargado.");
      return;
    }

    const resultado = [
      ...original,
      ...guardadas.filter(
        g => !original.some(o => o.nombre === g.nombre)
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
    enlace.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main style={{
      maxWidth: 1200,
      margin: "auto",
      padding: 20,
      fontFamily: "Arial, sans-serif"
    }}>
      <h1>Localizador de calles pendientes</h1>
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
        <strong>Total: {pendientes.length}</strong>
        <strong>Guardadas: {pendientes.length - restantes.length}</strong>
        <strong>Pendientes: {restantes.length}</strong>
      </div>

      <select
        value={seleccion}
        onChange={e => {
          setSeleccion(e.target.value);
          setPuntos([]);
        }}
        style={{
          width: "100%",
          padding: 14,
          marginBottom: 15,
          color: "#111827",
          background: "#ffffff"
        }}
      >
        <option value="">Selecciona una calle pendiente</option>

        {restantes.map((p, i) => (
          <option key={i} value={p.calle}>
            Barrio {p.barrio} — {p.calle}
          </option>
        ))}
      </select>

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
          background: "#e5e7eb"
        }}
      />

      <p>Puntos marcados: {puntos.length}</p>

      <div style={{
        display: "flex",
        gap: 10,
        flexWrap: "wrap",
        marginTop: 15
      }}>
        <button onClick={() =>
          setPuntos(p => p.slice(0, -1))
        }>
          Deshacer último punto
        </button>

        <button onClick={() => setPuntos([])}>
          Limpiar trazado
        </button>

        <button
          onClick={guardar}
          style={{
            background: "#15803d",
            color: "white",
            padding: 12,
            borderRadius: 8
          }}
        >
          Guardar calle
        </button>

        <button
          onClick={descargar}
          style={{
            background: "#2563eb",
            color: "white",
            padding: 12,
            borderRadius: 8
          }}
        >
          Descargar JSON completo
        </button>
      </div>

      <p role="status">{mensaje}</p>

      <h2>Calles incorporadas</h2>

      {guardadas.map(g => (
        <div
          key={g.nombre}
          style={{
            padding: 10,
            borderBottom: "1px solid #ccc"
          }}
        >
          {g.nombre}

          <button
            style={{ marginLeft: 15 }}
            onClick={() => {
              const nuevas = guardadas.filter(
                c => c.nombre !== g.nombre
              );

              try {
                localStorage.setItem(
                  "melilla-trazados-pendientes",
                  JSON.stringify(nuevas)
                );
                setGuardadas(nuevas);
              } catch {
                setMensaje("No se pudo eliminar");
              }
            }}
          >
            Eliminar
          </button>
        </div>
      ))}
    </main>
  );
}
