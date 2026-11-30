
"use client";

import { useEffect, useState } from "react";
import { cargarCalles } from "../calles";
import { callesDistritos } from "../callesDistritos";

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
      .filter(c => c.trazados.some(t =>
        t.length >= 2 &&
        t.every(p =>
          Number.isFinite(p[0]) &&
          Number.isFinite(p[1])
        )
      ))
      .map(c => normalizar(c.nombre))
  );

  const pendientes: {
    barrio: string;
    calle: string;
  }[] = [];

  let total = 0;
  let localizadas = 0;

  for (const [barrio, calles] of Object.entries(callesDistritos)) {
    for (const calle of calles) {
      total++;

      const nombres = [
        calle.nombre,
        ...calle.nombresMapa
      ];

      if (nombres.some(n => disponibles.has(normalizar(n)))) {
        localizadas++;
      } else {
        pendientes.push({
          barrio,
          calle: calle.nombre
        });
      }
    }
  }

  return {
    total,
    localizadas,
    sinLocalizar: pendientes.length,
    pendientes
  };
}

export default function DiagnosticoPage() {
  const [datos, setDatos] = useState<
    Awaited<ReturnType<typeof diagnosticoCalles>> | null
  >(null);

  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    diagnosticoCalles()
      .then(setDatos)
      .catch(() => setError("Error al cargar las calles"));
  }, []);

  if (error) return <p>{error}</p>;
  if (!datos) return <p>Analizando Melilla...</p>;

  const informe = JSON.stringify(datos, null, 2);

  return (
    <main style={{
      padding: 30,
      maxWidth: 1000,
      margin: "auto",
      background: "#ffffff",
      color: "#142b40"
    }}>
      <h1>Diagnóstico del callejero de Melilla</h1>

      <h2>Total: {datos.total}</h2>

      <h2 style={{ color: "green" }}>
        Localizadas: {datos.localizadas}
      </h2>

      <h2 style={{ color: "#b4955d" }}>
        Sin localizar: {datos.sinLocalizar}
      </h2>

      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(informe);
            setCopiado(true);
          } catch {
            setCopiado(false);
          }
        }}
        style={{
          padding: 15,
          background: "#142b40",
          color: "white",
          borderRadius: 10,
          cursor: "pointer"
        }}
      >
        {copiado ? "¡Informe copiado!" : "Copiar informe completo"}
      </button>

      <hr />

      {datos.pendientes.map((calle, i) => (
        <p key={i}>
          Distrito {calle.barrio} — {calle.calle}
        </p>
      ))}
    </main>
  );
}
