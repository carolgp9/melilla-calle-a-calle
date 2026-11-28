
"use client";

import { useEffect, useState } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";

import type {
  FeatureCollection,
  Feature,
} from "geojson";

let mapaGuardado: FeatureCollection | null = null;

function estilo(feature?: Feature): L.PathOptions {
  const capa = feature?.properties?.capa || "";
  const clase = feature?.properties?.clase || "";

  if (capa === "buildings_a") {
    return {
      color: "#c5bdb1",
      weight: 0.6,
      fillColor: "#d8d0c4",
      fillOpacity: 0.95,
      interactive: false,
    };
  }

  if (capa === "water_a") {
    return {
      color: "#a6ccd9",
      weight: 0.5,
      fillColor: "#a6d2e3",
      fillOpacity: 1,
      interactive: false,
    };
  }

  if (capa === "natural_a") {
    return {
      color: "#ddd5b9",
      weight: 0.5,
      fillColor:
        clase === "beach"
          ? "#f5e5b7"
          : "#c8dcb8",
      fillOpacity: 0.9,
      interactive: false,
    };
  }

  if (capa === "landuse_a") {
    let color = "#e5e0d8";

    if (
      [
        "park",
        "grass",
        "forest",
        "recreation_ground",
        "meadow",
        "garden",
        "scrub",
      ].includes(clase)
    ) {
      color = "#c5deb5";
    }

    if (
      [
        "industrial",
        "commercial",
        "retail",
      ].includes(clase)
    ) {
      color = "#e2dce4";
    }

    if (clase === "residential") {
      color = "#eee9df";
    }

    if (clase === "cemetery") {
      color = "#d1ddc6";
    }

    return {
      color,
      weight: 0.5,
      fillColor: color,
      fillOpacity: 0.85,
      interactive: false,
    };
  }

  if (capa === "pois_a") {
    return {
      color: "#d2cbbf",
      weight: 0.5,
      fillColor:
        [
          "pitch",
          "sports_centre",
          "playground",
          "park",
        ].includes(clase)
          ? "#b8d5b0"
          : "#e5dfd4",
      fillOpacity: 0.7,
      interactive: false,
    };
  }

  if (capa === "roads") {
    let color = "#ffffff";
    let grosor = 3;

    if (
      [
        "primary",
        "primary_link",
        "trunk",
        "trunk_link",
        "motorway",
        "motorway_link",
      ].includes(clase)
    ) {
      color = "#f4ce79";
      grosor = 7;
    } else if (
      [
        "secondary",
        "secondary_link",
      ].includes(clase)
    ) {
      color = "#f9e3a2";
      grosor = 6;
    } else if (
      [
        "tertiary",
        "tertiary_link",
      ].includes(clase)
    ) {
      color = "#fff2cc";
      grosor = 5;
    } else if (
      [
        "residential",
        "living_street",
        "unclassified",
      ].includes(clase)
    ) {
      color = "#ffffff";
      grosor = 4;
    } else if (
      [
        "footway",
        "path",
        "steps",
        "pedestrian",
        "cycleway",
      ].includes(clase)
    ) {
      color = "#c8bca9";
      grosor = 1.3;
    }

    return {
      color,
      weight: grosor,
      opacity: 1,
      lineCap: "round",
      lineJoin: "round",
      interactive: false,
    };
  }

  return {
    color: "#d3cec4",
    weight: 1,
    fillColor: "#e5e0d7",
    fillOpacity: 0.7,
    interactive: false,
  };
}

export default function MapaBase() {
  const mapa = useMap();

  const [datos, setDatos] =
    useState<FeatureCollection | null>(
      mapaGuardado
    );

  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;

    if (!mapa.getPane("cartografiaBase")) {
      const pane = mapa.createPane(
        "cartografiaBase"
      );

      pane.style.zIndex = "250";
      pane.style.pointerEvents = "none";
    }

    if (mapaGuardado) {
      setDatos(mapaGuardado);
    } else {
      fetch("/mapa-melilla.geojson")
        .then((respuesta) => {
          if (!respuesta.ok) {
            throw new Error(
              "No se pudo cargar el mapa"
            );
          }

          return respuesta.json();
        })
        .then((geojson: FeatureCollection) => {
          if (
            geojson.type !== "FeatureCollection"
          ) {
            throw new Error("Mapa no válido");
          }

          mapaGuardado = geojson;

          if (activo) {
            setDatos(geojson);
          }
        })
        .catch(() => {
          if (activo) {
            setError(true);
          }
        });
    }

    return () => {
      activo = false;
    };
  }, [mapa]);

  useEffect(() => {
    const atribucion =
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · Geofabrik · ODbL';

    mapa.attributionControl?.addAttribution(
      atribucion
    );

    return () => {
      mapa.attributionControl?.removeAttribution(
        atribucion
      );
    };
  }, [mapa]);

  useEffect(() => {
    if (!error) return;

    const aviso = new L.Control({
      position: "topright",
    });

    aviso.onAdd = () => {
      const div = L.DomUtil.create("div");

      div.style.background = "white";
      div.style.padding = "10px";
      div.style.color = "#b84444";
      div.textContent =
        "No se pudo cargar el mapa base.";

      return div;
    };

    aviso.addTo(mapa);

    return () => {
      aviso.remove();
    };
  }, [error, mapa]);

  if (!datos) return null;

  const superficies: FeatureCollection = {
    type: "FeatureCollection",
    features: datos.features.filter(
      (f) =>
        f.properties?.capa !== "roads" &&
        f.properties?.capa !== "buildings_a"
    ),
  };

  const edificios: FeatureCollection = {
    type: "FeatureCollection",
    features: datos.features.filter(
      (f) =>
        f.properties?.capa === "buildings_a"
    ),
  };

  const carreteras: FeatureCollection = {
    type: "FeatureCollection",
    features: datos.features.filter(
      (f) =>
        f.properties?.capa === "roads"
    ),
  };

  return (
    <>
      <GeoJSON
        data={superficies}
        style={estilo}
        pane="cartografiaBase"
        interactive={false}
      />

      <GeoJSON
        data={edificios}
        style={estilo}
        pane="cartografiaBase"
        interactive={false}
      />

      <GeoJSON
        data={carreteras}
        pane="cartografiaBase"
        interactive={false}
        style={(feature) => {
          const base = estilo(feature);

          return {
            ...base,
            color: "#c7c1b6",
            weight: (base.weight || 3) + 1.5,
          };
        }}
      />

      <GeoJSON
        data={carreteras}
        style={estilo}
        pane="cartografiaBase"
        interactive={false}
      />
    </>
  );
}
