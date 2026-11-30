
"use client";

import { useEffect, useState } from "react";
import { diagnosticoCalles } from "../diagnosticoCalles";

export default function DiagnosticoPage() {
  const [datos, setDatos] = useState<
    Awaited<ReturnType<typeof diagnosticoCalles>> | null
  >(null);

  const [error, setError] = useState("");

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
        onClick={() => navigator.clipboard.writeText(informe)}
        style={{
          padding: 15,
          background: "#142b40",
          color: "white",
          borderRadius: 10,
          cursor: "pointer"
        }}
      >
        Copiar informe completo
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
