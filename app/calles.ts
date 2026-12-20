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


// Planos de la academia, IGN / CartoCiudad y © OpenStreetMap contributors (ODbL).
// OSM 1012474555, 301779429, 301794729, 1183393443, 31770961, 1028665880.
// Una referencia puntual tiene una sola coordenada y se representa con un círculo.
// Se mantiene separada de los juegos generales que necesitan una línea.
export const referenciasZona: Record<string,string> = {
  "Túnel Virgen de la Victoria": "Referencia de acceso desde el puente del Hornabeque hacia la plaza de Armas. No se ha verificado el trazado subterráneo.",
  "Rampa de la Florentina": "Se muestra la Cuesta de la Florentina de OpenStreetMap. Su equivalencia con toda la rampa del temario sigue pendiente.",
  "Callejón Río de Oro": "Acceso desde Primero de Mayo junto a Doctor Juan Ríos García. Tramo orientativo.",
  "Acceso Río Nalón": "Cruce de Río Nalón con Río Adaja junto a la plaza de los Ríos. Punto de acceso del plano de la academia.",
  "Calle República de Surinam": "Arranque peatonal en Méjico, entre las prolongaciones de Perú y Bolivia. No se conoce el recorrido completo.",
  "Calle Alférez Roldán González": "El listado dice Roldán Pérez. El plano de Batería Jota y el IGN indican Roldán González. Se aceptan ambas respuestas.",
  "Calle Doctor Don Rafael Carroquino Cañas": "Entre Hermanos de La Salle Senén y Mauricio e Ibáñez Marín. El trazado conecta con el tramo de Ibáñez Marín en el cruce con Francisco Pizarro.",
  "Plaza Maestro Alfonso García Zafra": "El acuerdo BOME-A-2025-684 la sitúa frente a la puerta del CEIP Juan Caro Romero, en Pedro de Mendoza con Venezuela. Se marca el acceso al colegio, no el perímetro de la plaza.",
  "Puente de Setolazar": "El puente ferroviario original se desmontó en 1971. Se muestra una pasarela actual como orientación. No está confirmada la equivalencia con el nombre del temario.",
  "Plaza de los Abogados del Turno de Oficio": "La Abogacía sitúa la plaza junto a su colegio de Melilla. El marcador indica la dirección del colegio en Querol, 44.",
  "Isleta de las Flores": "Contorno en el encuentro de Azucena, Huerta Cabo y paseo de las Rosas.",
  "Plaza Madre Adelina": "Paseo interior en Pedro Navarro, entre Carlos V y Marqués de Montemar.",
  "Glorieta General Fernandez Capalleja": "Anillo de la carretera de Alfonso XIII junto a la avenida de las Tres Mujeres.",
  "Plaza Pedro Aguilar Manzanares": "El proyecto municipal identifica Periodista Francisco Roldán Pérez como límite al sur y al oeste. El punto es orientativo y no delimita la plaza.",
  "Paseo de Ronda": "El listado estaba cortado como «Ronda de».",
  "Pasaje de las Victorias": "En el listado figuraba «Plaza Pasaje de la». Corresponde al pasaje junto a la plaza de las Victorias.",
  "Escaleras de acceso al barrio de la Victoria": "Escalinata que conecta las calles Mesones y Napoleón con el paseo de Ronda."
};

export const puntosZona: Record<string,[number,number]> = {
  "Túnel Virgen de la Victoria": [
    35.2941191,
    -2.9356616
  ],
  "Acceso Río Nalón": [
    35.297997,
    -2.942467
  ],
  "Calle República de Surinam": [
    35.2990031,
    -2.9499724
  ],
  "Plaza Maestro Alfonso García Zafra": [
    35.2966137,
    -2.9510873
  ],
  "Plaza de los Abogados del Turno de Oficio": [
    35.2895563,
    -2.9430094
  ],
  "Plaza Pedro Aguilar Manzanares": [
    35.27976,
    -2.94759
  ]
};

const tramosZona: Calle[] = [
  {nombre:"Rampa de la Florentina",trazados:[[[35.2927364,-2.9336732],[35.2925296,-2.9332877]],[[35.2925296,-2.9332877],[35.2924863,-2.9331901],[35.2924714,-2.9331136],[35.2924649,-2.9330354],[35.2924669,-2.9329568],[35.2924774,-2.9328792],[35.2924962,-2.932804],[35.292523,-2.9327326],[35.2925573,-2.9326661],[35.2925908,-2.9326084],[35.2926365,-2.9325527],[35.2926892,-2.9325077],[35.2927463,-2.9324718],[35.2930551,-2.9323346],[35.2930828,-2.9323157],[35.2931086,-2.9322932],[35.2931323,-2.9322675],[35.2931603,-2.9322471],[35.2931916,-2.9322378],[35.2932236,-2.9322425],[35.2932522,-2.9322604],[35.293274,-2.9322895],[35.2932861,-2.932326],[35.2932866,-2.9323696],[35.2932733,-2.9324101],[35.2932484,-2.9324413],[35.2932157,-2.9324584],[35.2931801,-2.9324588],[35.293152,-2.9324538],[35.2931236,-2.9324562],[35.2930958,-2.932464],[35.2929255,-2.9325434],[35.2929013,-2.932562],[35.292885,-2.9325906],[35.2928792,-2.9326247]]]},
  {nombre:"Callejón Río de Oro",trazados:[[[35.2906606,-2.9470676],[35.2905127,-2.9469037],[35.2904896,-2.9468415],[35.2904766,-2.9467775],[35.2904704,-2.9467223],[35.2904635,-2.9466597],[35.2904584,-2.9466107],[35.2904499,-2.9465521],[35.2904234,-2.9464797],[35.2904022,-2.9464377],[35.2903819,-2.9463907]]]},
  {nombre:"Calle Doctor Don Rafael Carroquino Cañas",trazados:[[[35.2945609,-2.9478383],[35.2943296,-2.9484434],[35.2940433,-2.9491925],[35.2939698,-2.9493849],[35.2937946,-2.9498435],[35.2936839,-2.9501237]]]},
  {nombre:"Puente de Setolazar",trazados:[[[35.2860597,-2.9396423],[35.2863795,-2.9394833]]]},
  {nombre:"Isleta de las Flores",trazados:[[[35.2733582,-2.9396998],[35.273197,-2.939718]],[[35.2729073,-2.9397488],[35.272702,-2.9397706]],[[35.273197,-2.939718],[35.2729073,-2.9397488]],[[35.2732732,-2.9401803],[35.2732475,-2.9401055],[35.2732356,-2.9400787],[35.2732124,-2.9400484],[35.2731819,-2.9400268],[35.273125,-2.9399927],[35.2728858,-2.9398532],[35.272702,-2.9397706]],[[35.2733582,-2.9396998],[35.2732732,-2.9401803]]]},
  {nombre:"Plaza Madre Adelina",trazados:[[[35.2838281,-2.9404181],[35.2838456,-2.9403381],[35.2839715,-2.9403716],[35.2839819,-2.9403621],[35.283989,-2.9403488],[35.283992,-2.9403338],[35.2839906,-2.9403185],[35.2839852,-2.9403046],[35.2839288,-2.940265],[35.2839204,-2.940245],[35.2839165,-2.9402231],[35.2839173,-2.9402006],[35.2839248,-2.9401744],[35.2839387,-2.9401524],[35.2839498,-2.9401501],[35.28396,-2.9401443],[35.2839717,-2.9401306],[35.2839782,-2.9401125],[35.2839786,-2.9400927],[35.2839772,-2.9400726],[35.2839814,-2.9400531],[35.2839937,-2.940033],[35.2840118,-2.9400211],[35.2840323,-2.9400196],[35.2841089,-2.9400343],[35.2841279,-2.9399095]]]},
  {nombre:"Glorieta General Fernandez Capalleja",trazados:[[[35.2820901,-2.9511686],[35.2820918,-2.951181],[35.2820924,-2.9511936],[35.2820919,-2.9512061],[35.2820903,-2.9512185],[35.2820876,-2.9512308],[35.2820838,-2.9512427],[35.2820791,-2.9512543],[35.2820733,-2.9512654],[35.2820666,-2.951276],[35.282059,-2.951286],[35.2820505,-2.9512952],[35.2820413,-2.9513037],[35.2820313,-2.9513113]],[[35.2819376,-2.95107],[35.2819451,-2.9510664],[35.2819528,-2.9510635],[35.2819608,-2.9510612],[35.2819689,-2.9510597],[35.2819771,-2.9510588],[35.2819854,-2.9510587],[35.2819937,-2.9510592],[35.2820018,-2.9510605],[35.2820099,-2.9510625],[35.2820177,-2.9510652],[35.2820253,-2.9510685],[35.2820325,-2.9510725],[35.2820394,-2.9510771],[35.2820459,-2.9510822],[35.2820519,-2.9510879],[35.2820574,-2.9510941],[35.2820623,-2.9511007]],[[35.2819305,-2.9513099],[35.2819177,-2.9512998],[35.2819094,-2.9512911],[35.2819018,-2.9512818],[35.281895,-2.9512719],[35.281889,-2.9512615],[35.2818839,-2.9512506],[35.2818797,-2.9512393],[35.2818765,-2.9512277],[35.2818743,-2.9512159],[35.281873,-2.951204],[35.2818728,-2.951192],[35.2818729,-2.9511799]],[[35.2818729,-2.9511799],[35.281874,-2.9511679],[35.2818762,-2.951156],[35.2818794,-2.9511444],[35.2818836,-2.9511331],[35.2818888,-2.9511222],[35.2818949,-2.9511118],[35.2819019,-2.951102],[35.2819097,-2.9510929],[35.2819183,-2.9510844],[35.2819277,-2.9510768],[35.2819376,-2.95107]],[[35.2820313,-2.9513113],[35.2820242,-2.9513153],[35.2820167,-2.9513187],[35.282009,-2.9513214],[35.2820011,-2.9513234],[35.281993,-2.9513247],[35.2819848,-2.9513254],[35.2819766,-2.9513252],[35.2819685,-2.9513244],[35.2819605,-2.9513229],[35.2819526,-2.9513206],[35.2819449,-2.9513177],[35.2819376,-2.9513141],[35.2819305,-2.9513099]],[[35.2820623,-2.9511007],[35.2820693,-2.9511109],[35.2820754,-2.9511217],[35.2820806,-2.9511329],[35.2820848,-2.9511445],[35.282088,-2.9511565],[35.2820901,-2.9511686]]]}
];

export async function cargarCallesZona():Promise<Calle[]> {
  const calles = await cargarCalles();
  const nombres = new Set(calles.map(c=>c.nombre));
  const puntos = Object.entries(puntosZona).map(([nombre,punto])=>({nombre,trazados:[[punto]]}));
  return [...calles, ...[...tramosZona,...puntos].filter(c=>!nombres.has(c.nombre))];
}

// El punto de Juan Caro corresponde al contacto de la vía OSM 305105631
// con el recinto escolar 305105025. No se infiere el contorno de la plaza.
export const fuentesZona: Record<string,string> = {
  "Plaza Maestro Alfonso García Zafra": "https://bomemelilla.es/bome/BOME-B-2025-6288/articulo/684",
  "Calle Doctor Don Rafael Carroquino Cañas": "https://bomemelilla.es/bome/BOME-B-2025-6298/articulo/794",
  "Plaza Pedro Aguilar Manzanares": "https://www.melilla.es/melillaportal/contratante/RecursosWeb/DOCUMENTOS/1/0_19326_1.pdf#page=4",
  "Plaza de los Abogados del Turno de Oficio": "https://www.abogacia.es/actualidad/noticias/la-ciudad-de-melilla-reconoce-a-los-letrados-del-turno-de-oficio-con-una-plaza-en-su-honor/",
  "Puente de Setolazar": "https://www.puertodemelilla.es/images/informacion/publicaciones/puente_metalico_compania_norte_africano_puente_zetolazar.pdf"
};
export const fueraDeExamen = new Set([
  ...Object.keys(puntosZona),
  "Callejón Río de Oro", "Rampa de la Florentina", "Puente de Setolazar"
]);
