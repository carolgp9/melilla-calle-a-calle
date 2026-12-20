
"use client";

import { useEffect, useState } from "react";
import { fuentesZona, fueraDeExamen, cargarCallesZona, puntosZona, referenciasZona } from "../calles";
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
  const mapa = await cargarCallesZona();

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

  const puntos = new Map<string,string>();
  for (const via of mapa) {
    const punto = puntosZona[via.nombre];
    if (punto && via.trazados.some(t => t.length === 1 &&
        t[0].every(Number.isFinite) && t[0][0] === punto[0] && t[0][1] === punto[1])) {
      puntos.set(normalizar(via.nombre), via.nombre);
    }
  }
  const referencias: {barrio:string; calle:string; nota:string}[] = [];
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
        const nombre = nombres.map(n => puntos.get(normalizar(n))).find(Boolean);
        if (nombre) {
          referencias.push({barrio, calle:calle.nombre, nota:referenciasZona[nombre]});
          continue;
        }
        pendientes.push({
          barrio,
          calle: calle.nombre
        });
      }
    }
  }

  return {
    total,
    localizadas: localizadas + referencias.length,
    conTrazado: localizadas,
    excluidasPorPrecision: [...fueraDeExamen],
    fuentesZona,
    referencias,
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
        Con referencia en el mapa: {datos.localizadas}
      </h2>

      <h2 style={{ color: "#b4955d" }}>
        Sin referencia: {datos.sinLocalizar}
      </h2>

      <p>En Distritos y barrios hay {datos.conTrazado} entradas con trazado y {datos.referencias.length} con un punto de referencia. Los puntos no indican el recorrido completo.</p>
      <p>Este recuento comprueba la cobertura del mapa. La precisión de cada trazado requiere una verificación independiente.</p>
      <details><summary>Referencias excluidas de los simulacros por barrios y mixtos ({datos.excluidasPorPrecision.length})</summary>
        <ul>{datos.excluidasPorPrecision.map(n=><li key={n}>{n} · {referenciasZona[n]}</li>)}</ul>
      </details>
      <h3>Documentación consultada</h3>
      <ul>{Object.entries(datos.fuentesZona).map(([nombre,url])=><li key={nombre}><a style={{color:"#125b68"}} href={url} target="_blank" rel="noreferrer">{nombre}</a> · {referenciasZona[nombre]}</li>)}</ul>
      {datos.referencias.length > 0 && <section style={{marginBottom:20}}>
        <h3>Puntos de referencia</h3>
        {datos.referencias.map(r => <p key={r.barrio+r.calle}>
          <strong>{r.barrio} · {r.calle}</strong><br/>{r.nota}
        </p>)}
      </section>}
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

