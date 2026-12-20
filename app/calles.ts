export type Calle = {
  nombre: string;
  trazados: [number, number][][];
};

const callesIGNRevision7: Calle[] = [
  {
    nombre: "Pasadizo Miguel Ángel Blanco",
    trazados: [
      [
        [35.2926839, -2.9378907],
        [35.2928295, -2.9377506],
        [35.2931235, -2.9374679]
      ]
    ]
  },
  {
    nombre: "Calle Diego Jaén Botella “padre Jaén”",
    trazados: [
      [[35.2850545,-2.9450233],[35.2850697,-2.9449671],[35.2852404,-2.9444802]],
      [[35.284906,-2.9455444],[35.2850545,-2.9450233]],
      [[35.2846642,-2.9463887],[35.284906,-2.9455444]],
      [[35.2844563,-2.947123],[35.2846642,-2.9463887]],
      [[35.2841604,-2.9481415],[35.2841828,-2.948063],[35.2844563,-2.947123]],
      [[35.2852404,-2.9444802],[35.2853686,-2.9441148],[35.2855064,-2.9438403],[35.2855916,-2.9438083]]
    ]
  },
  {
    nombre: "Calle Enfermera María Cabas Huertas",
    trazados: [
      [[35.2821591,-2.9482021],[35.2824781,-2.948082]],
      [[35.2814631,-2.9484338],[35.281846,-2.9482994]],
      [[35.2827317,-2.9479882],[35.2824781,-2.948082]]
    ]
  },
  {
    nombre: "Calle Regimiento de la Corona",
    trazados: [
      [[35.2720571,-2.9373713],[35.2715257,-2.9399197]],
      [[35.2724994,-2.9369945],[35.2721798,-2.9367832]],
      [[35.2721798,-2.9367832],[35.2720571,-2.9373713]]
    ]
  },
  {
    nombre: "Túnel de la Florentina",
    trazados: [
      [
        [35.2928651,-2.9328985],
        [35.2928436,-2.9328432],
        [35.2928173,-2.9327559],
        [35.2928292,-2.9326745],
        [35.2928674,-2.932622]
      ],
      [
        [35.2928674,-2.932622],
        [35.292896,-2.9326919],
        [35.2928842,-2.9328315],
        [35.2928651,-2.9328985]
      ]
    ]
  },
  {
    nombre: "Puente del General Marina",
    trazados: [
      [
        [35.2871002,-2.9416182],
        [35.2867248,-2.941868]
      ]
    ]
  },
  {
    nombre: "Carretera Tiro Nacional",
    trazados: [
      [[35.2979378,-2.9480729],[35.2980443,-2.9481864],[35.2981324,-2.9482626],[35.2982256,-2.9483292],[35.2983232,-2.9483856],[35.2984244,-2.9484315],[35.29851,-2.9484601],[35.2990445,-2.9486087],[35.2994266,-2.9487013]],
      [[35.2997405,-2.9488017],[35.2999427,-2.948893],[35.3009292,-2.9494808],[35.3010823,-2.9495877]],
      [[35.3016177,-2.9499993],[35.3017414,-2.9501053],[35.3018802,-2.9502353],[35.3019844,-2.9503414]],
      [[35.3035761,-2.9523226],[35.3035781,-2.9524456]],
      [[35.3019844,-2.9503414],[35.3024311,-2.9507835],[35.3029162,-2.9513186]],
      [[35.3035781,-2.9524456],[35.3035542,-2.9526303],[35.3035187,-2.9527627],[35.303487,-2.9528462],[35.3034495,-2.9529261],[35.3034126,-2.9529909]],
      [[35.3032743,-2.9529928],[35.3033052,-2.9529692],[35.303343,-2.9529605],[35.3033811,-2.9529682],[35.3034126,-2.9529909]],
      [[35.3034126,-2.9529909],[35.3034331,-2.9530283],[35.3034503,-2.9530897]],
      [[35.3033203,-2.9532156],[35.3031732,-2.9533091]],
      [[35.3031732,-2.9533091],[35.3032432,-2.9531281]],
      [[35.3035335,-2.9531864],[35.3034324,-2.9531616]],
      [[35.3034503,-2.9530897],[35.3035335,-2.9531864]],
      [[35.3032402,-2.9530658],[35.303153,-2.9529613]],
      [[35.303153,-2.9529613],[35.3032743,-2.9529928]],
      [[35.3034324,-2.9531616],[35.3034133,-2.9531892],[35.303386,-2.9532087],[35.3033537,-2.9532178],[35.3033203,-2.9532156]],
      [[35.3034503,-2.9530897],[35.3034458,-2.9531268],[35.3034324,-2.9531616]],
      [[35.3033203,-2.9532156],[35.3032747,-2.9531854],[35.3032551,-2.9531588],[35.3032432,-2.9531281]],
      [[35.3032432,-2.9531281],[35.3032384,-2.9530908],[35.3032402,-2.9530658]],
      [[35.3032402,-2.9530658],[35.3032495,-2.9530321],[35.3032743,-2.9529928]],
      [[35.2994266,-2.9487013],[35.2995472,-2.9486256],[35.2995951,-2.9486056]],
      [[35.2995951,-2.9486056],[35.2996391,-2.9486358],[35.2996648,-2.9486634],[35.2996896,-2.9486986],[35.2997405,-2.9488017]],
      [[35.2994266,-2.9487013],[35.2996222,-2.9487562],[35.2997405,-2.9488017]],
      [[35.3029162,-2.9513186],[35.3033714,-2.951838]],
      [[35.3010823,-2.9495877],[35.3013763,-2.9497929],[35.3016177,-2.9499993]],
      [[35.3036171,-2.9521416],[35.3035606,-2.9521773],[35.3034803,-2.9521951]],
      [[35.3034803,-2.9521951],[35.3034297,-2.9521713],[35.3034029,-2.9521119],[35.3034059,-2.9520464]],
      [[35.3034059,-2.9520464],[35.3034297,-2.9519691],[35.3034595,-2.9519274]],
      [[35.3034595,-2.9519274],[35.3035041,-2.9519245],[35.3035784,-2.9519512]],
      [[35.3035784,-2.9519512],[35.3036171,-2.9519869],[35.3036379,-2.9520405],[35.3036171,-2.9521416]],
      [[35.3034059,-2.9520464],[35.3033791,-2.9519483],[35.3033714,-2.951838]],
      [[35.3033714,-2.951838],[35.3034327,-2.9518947],[35.3034595,-2.9519274]],
      [[35.3036171,-2.9521416],[35.3035933,-2.9522279],[35.3035761,-2.9523226]],
      [[35.3035761,-2.9523226],[35.3035338,-2.9522546],[35.3034803,-2.9521951]]
    ]
  }
];

export async function cargarCalles(): Promise<Calle[]> {
  const response = await fetch(
    "/callejero-melilla.json"
  );

  if (!response.ok) {
    throw new Error(
      "No se pudo cargar el callejero."
    );
  }

  const datos: Calle[] = await response.json();

  if (!Array.isArray(datos) || !datos.length) {
    throw new Error(
      "El callejero no contiene datos."
    );
  }

  const callesOriginales = datos.filter(
    (calle) =>
      calle.nombre &&
      !/^\d+$/.test(calle.nombre.trim()) &&
      calle.trazados?.length > 0
  );

  // CartoCiudad (Melilla). Conservar los nombres de la academia
  // sin repetir el mismo trazado como otra pregunta.
  const cambios = new Map([
    ["Calle del Cementerio", "Plaza del Cementerio"],
    ["Paseo Playa de la Hipica", "Paseo Francisco Saro Gandarillas"],
  ]);
  for (const calle of callesOriginales) {
    const nombre = cambios.get(calle.nombre);
    if (nombre && !callesOriginales.some(c => c.nombre === nombre)) {
      calle.nombre = nombre;
    }
  }

  // Los portales de Ángel Castro quedan entre Reyes Católicos y
  // Cardenal Cisneros. Lope de Vega continúa al otro lado del cruce.
  const lope = callesOriginales.find(c => c.nombre === "Calle Lope de Vega");
  const tramo = lope?.trazados.find(t =>
    t.length === 2 &&
    t.some(([lat, lon]) => lat === 35.2944393 && lon === -2.9423888) &&
    t.some(([lat, lon]) => lat === 35.2947177 && lon === -2.9429328)
  );
  if (lope && tramo && lope.trazados.length > 1) {
    lope.trazados = lope.trazados.filter(t => t !== tramo);
    if (!callesOriginales.some(c => c.nombre === "Calle Ángel Castro Maestro")) {
      callesOriginales.push({ nombre: "Calle Ángel Castro Maestro", trazados: [tramo] });
    }
  }

  // © OpenStreetMap contributors, way 38489603 (ODbL).
  if (!callesOriginales.some(c => c.nombre === "Puente Camellos")) {
    callesOriginales.push({
      nombre: "Puente Camellos",
      trazados: [[[35.2903064, -2.9466353], [35.2902764, -2.946894], [35.2902348, -2.9473172]]],
    });
  }

  // CartoCiudad: portales 1 y 2 de la plaza. Pasos peatonales interiores,
  // no el perímetro. © OpenStreetMap contributors 583461744 y 583461745.
  if (!callesOriginales.some(c => c.nombre === "Plaza Clara Campoamor Rodriguez")) {
    callesOriginales.push({
      nombre: "Plaza Clara Campoamor Rodriguez",
      trazados: [
        [[35.2819515,-2.9485511],[35.2818909,-2.9482853],[35.2818322,-2.9480333]],
        [[35.2818909,-2.9482853],[35.2821558,-2.9482005]],
      ],
    });
  }

  const callesNuevas = callesIGNRevision7.filter(
    (nueva) =>
      !callesOriginales.some(
        (existente) =>
          existente.nombre === nueva.nombre
      )
  );

  return [
    ...callesOriginales,
    ...callesNuevas
  ];
}

export function normalizarNombre(nombre: string) {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,'’]/g, "")
    .replace(
      /^(calle|avenida|avda|av|plaza|paseo|c\/)\s*/i,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}
