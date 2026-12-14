"use client";

import { useEffect, useState } from "react";
import { cargarCalles } from "../calles";

export default function RevisionCalles() {
  const [informe, setInforme] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    cargarCalles().then((calles) => {
      const palabras = [
        "cementerio",
        "florentina",
        "victoria",
        "mantelete",
        "emperador",
        "miguel angel blanco",
        "rio de oro",
        "lope de vega",
        "angel castro",
        "nalon",
        "tiro nacional",
        "america",
        "surinam",
        "roldan perez",
        "carroquino",
        "ibanez marin",
        "salle",
        "garcia zafra",
        "pedro de mendoza",
        "venezuela",
        "camellos",
        "general marina",
        "setolazar",
        "abogados",
        "corona",
        "flores",
        "diaz otero",
        "belmonte",
        "adelina",
        "pedro navarro",
        "montemar",
        "hipica",
        "saro",
        "jaen",
        "madres",
        "vista hermosa",
        "vista hermano",
        "cabas",
        "campoamor",
        "aguilar manzanares",
        "ronda",
        "pasaje",
        "escaleras"
      ];

      const normalizar = (texto: string) =>
        texto.toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");

      const coincidencias = calles
        .filter(calle =>
          palabras.some(p =>
            normalizar(calle.nombre).includes(p)
          )
        )
        .map(calle => ({
          nombre: calle.nombre,
          trazados: calle.trazados
        }));

      setInforme(JSON.stringify({
        totalMapa: calles.length,
        coincidencias
      }, null, 2));
    }).catch(error => {
      setInforme(String(error));
    });
  }, []);

  return (
    <main style={{
      padding: 25,
      maxWidth: 1000,
      margin: "auto",
      background: "white",
      color: "#142b40"
    }}>
      <h1>Revisión de calles pendientes</h1>

      <button onClick={async () => {
        await navigator.clipboard.writeText(informe);
        setCopiado(true);
      }}>
        {copiado ? "¡Copiado!" : "Copiar informe"}
      </button>

      <pre style={{
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere"
      }}>
        {informe || "Analizando callejero..."}
      </pre>
    </main>
  );
}
