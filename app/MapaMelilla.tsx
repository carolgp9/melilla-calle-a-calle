
"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function MapaMelilla() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [35.2905, -2.9381],
      zoom: 14,
      minZoom: 12,
      maxZoom: 19,
      zoomControl: true,
    });

    L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }
    ).addTo(map);

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(timer);
      map.remove();
    };
  }, []);

  return (
    <section>
      <div style={{ marginBottom: 20 }}>
        <h2>Explorar Melilla</h2>

        <p style={{ color: "#718096" }}>
          Recorre nuestra ciudad, descubre sus calles
          y familiarízate con cada rincón de Melilla.
        </p>
      </div>

      <div
        ref={containerRef}
        className="map-container"
        style={{
          border: "2px solid #c6a46c",
          zIndex: 1,
        }}
      />

      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          padding: 18,
          marginTop: 18,
          border: "1px solid #e4e9ef",
        }}
      >
        <strong>Consejo de estudio</strong>

        <p style={{ color: "#718096", lineHeight: 1.6 }}>
          Amplía el mapa y estudia las calles por zonas.
          Intenta memorizar sus nombres, cruces y
          conexiones con las calles principales.
        </p>
      </div>
    </section>
  );
}
