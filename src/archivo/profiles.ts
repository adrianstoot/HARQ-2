import type {Work} from './catalogo';

// The authorship of a design and its patronage are different catalogue fields.
type Credit = {
  role: string;
  names: string[];
  photos?: number[];
  note: string;
  short?: string;
};
const credits: Record<string, Credit> = {
  partenon: {role:'Arquitectos', names:['Ictino','Calícrates'], note:'Los dos arquitectos trabajaron en el templo de la Acrópolis de Atenas en el siglo V a. C. Fidias dirigió la decoración escultórica. La imagen de Ictino es una recreación.'},
  erecteion: {role:'Atribución incierta', names:['Mnesicles'], note:'La atribución del Erecteón a Mnesicles sigue abierta.'},
  ronchamp:{role:'Arquitecto',names:['Le Corbusier'],photos:[9],note:'En la colina de Bourlémont, Le Corbusier reunió pintura, escultura y arquitectura. Diseñó la puerta esmaltada y los vidrios de color como parte de la experiencia de la luz.'},
  panteon: {
    role:'Posible autor', names:['Apolodoro de Damasco'], photos:[0],
    note:'Arquitecto e ingeniero del Foro de Trajano. Se ha propuesto su intervención en el Panteón de época de Adriano, pero la autoría sigue sin confirmarse. La identificación del busto también es hipotética.',
  },
  'santa-sofia': {role:'Arquitectos', names:['Antemio de Tralles','Isidoro de Mileto'], short:'Antemio e Isidoro', photos:[17], note:'La escultura representa a Isidoro de Mileto. Ambos autores proyectaron la iglesia de Justiniano.'},
  'santa-maria-fiore': {role:'Arquitecto de la cúpula', names:['Filippo Brunelleschi'], photos:[14], note:'Brunelleschi (1377–1446) resolvió el cierre del gran octógono de la catedral florentina con dos cáscaras y una red de nervios.'},
  tempietto: {role:'Arquitecto', names:['Donato Bramante'], photos:[1], note:'Bramante (1444–1514) llevó al Renacimiento romano su estudio de los templos antiguos. También proyectó la nueva basílica de San Pedro.'},
  capitolio: {role:'Arquitecto', names:['Miguel Ángel Buonarroti'], photos:[2], note:'Miguel Ángel (1475–1564) trabajó en la Biblioteca Laurenciana de Florencia y en San Pedro de Roma. En el Capitolio compuso las fachadas y el espacio público como una unidad.'},
  'villa-rotonda': {role:'Arquitecto', names:['Andrea Palladio'], photos:[15], note:'Palladio (1508–1580), autor de la Basílica de Vicenza, exploró la simetría en sus villas. Vincenzo Scamozzi completó la Rotonda tras su muerte.'},
  'san-carlo': {role:'Arquitecto', names:['Francesco Borromini'], photos:[16], note:'Borromini (1599–1667) trazó la planta de San Carlo a partir de triángulos y círculos. La fachada ondulada corresponde a sus últimos años.'},
  versalles: {role:'Arquitectura y jardines', names:['Louis Le Vau','Jules Hardouin-Mansart','André Le Nôtre'], photos:[3,4,24], short:'Le Vau, Mansart y Le Nôtre', note:'Le Vau y Hardouin-Mansart trabajaron en el palacio. Le Nôtre trazó los jardines.'},
  'crystal-palace': {role:'Arquitecto', names:['Joseph Paxton'], photos:[5], note:'Para la Gran Exposición de Londres de 1851, Paxton concibió el pabellón como una sucesión de módulos de hierro y vidrio.'},
  narkomfin: {role:'Arquitectos', names:['Moiséi Guinzburg','Ignati Milinis'], photos:[6], short:'Guinzburg y Milinis', note:'El retrato muestra a Moiséi Guinzburg, coautor del edificio junto con Ignati Milinis.'},
  'pabellon-barcelona': {role:'Arquitectura y diseño', names:['Ludwig Mies van der Rohe','Lilly Reich'], photos:[11,13], short:'Mies van der Rohe y Reich', note:'Mies y Reich colaboraron en la representación alemana de la exposición de 1929. El pabellón actual es una reconstrucción de 1986.'},
  'casa-cascada': {role:'Arquitecto', names:['Frank Lloyd Wright'], photos:[10], note:'Wright (1867–1959) exploró la relación entre paisaje y vivienda a través de la arquitectura orgánica. Entre sus obras figuran la casa Robie y el museo Guggenheim de Nueva York.'},
  'villa-savoye': {role:'Arquitectos', names:['Le Corbusier','Pierre Jeanneret'], photos:[9,21], short:'Le Corbusier y Jeanneret', note:'En Poissy, Le Corbusier y Pierre Jeanneret llevaron a una casa de fin de semana los cinco puntos de la arquitectura moderna, desde los pilotis hasta la cubierta jardín.'},
  'villa-mairea': {role:'Arquitectos', names:['Alvar Aalto','Aino Aalto'], photos:[7,12], short:'Alvar y Aino Aalto', note:'Los Aalto combinaron la planta en L de la casa con materiales del paisaje finlandés. Las distintas texturas de los soportes hacen que cada uno se perciba de manera diferente.'},
  'guggenheim-bilbao': {role:'Arquitecto', names:['Frank Gehry'], photos:[8], note:'Gehry utilizó el programa de diseño aeronáutico CATIA para definir la geometría curva del museo de Bilbao y trasladarla a la construcción.'},
};

export function creditFor(work:Work): Credit {
  return credits[work.id] ?? {role:'Contexto histórico', names:[], note:work.architect.es};
}

export const captions: Record<string,string> = {
  partenon:'Ocho columnas en la fachada y una ligera curvatura en la base afinan la perspectiva del templo.',
  erecteion:'Seis cariátides sostienen la cubierta del pórtico sur de la Acrópolis.',
  ronchamp:'Una rendija de luz separa la cubierta de los muros blancos.',
  panteon:'Una esfera de 43,3 metros de diámetro cabe exactamente bajo la cúpula.',
  coliseo:'Bajo la arena del anfiteatro, una red de galerías ocultaba la maquinaria de los espectáculos.',
  domus:'Desde la entrada, la vista atraviesa el atrio y se abre al jardín porticado.',
  teatro:'Las bóvedas radiales sostienen el graderío frente a dos órdenes de columnas corintias.',
  termas:'Tres grandes bóvedas de arista cubrían la sala de baños fríos.',
  majencio:'Las grandes bóvedas de las termas romanas pasan aquí a la arquitectura civil.',
  'santa-sofia':'Cuarenta ventanas en la base de la cúpula hacen que parezca suspendida en la luz.',
  'mezquita-cordoba':'Dos niveles de arcos elevan el techo sobre un bosque de columnas.',
  'notre-dame':'Los arbotantes conducen el empuje de las bóvedas hacia el exterior de la nave.',
  alhambra:'Los patios y las láminas de agua ordenan la vida de los palacios nazaríes.',
  'santa-maria-fiore':'El aparejo en espina de pez permitió levantar la cúpula sin una cimbra completa.',
  tempietto:'Un anillo de columnas dóricas rodea el pequeño santuario de planta circular.',
  capitolio:'El trazado trapezoidal de la plaza corrige la perspectiva entre los palacios.',
  'villa-rotonda':'Cuatro pórticos idénticos abren el salón central al paisaje de Vicenza.',
  'san-carlo':'Cruces, hexágonos y octógonos se hacen más pequeños hacia la linterna de la cúpula.',
  versalles:'Un mismo eje enlaza la ciudad, el palacio y los jardines de Luis XIV.',
  'crystal-palace':'Una retícula de piezas prefabricadas permitió montar el edificio en pocos meses.',
  narkomfin:'Galerías compartidas conectan viviendas a dos alturas en un ensayo de vida colectiva.',
  'pabellon-barcelona':'Los pilares liberan los muros y permiten que el recorrido fluya entre planos de piedra y vidrio.',
  'casa-cascada':'Las terrazas de hormigón vuelan sobre el agua desde la roca de la ribera.',
  'villa-savoye':'Una rampa enlaza la planta libre con la cubierta ajardinada.',
  'villa-mairea':'La madera y el ratán de los pilares prolongan el bosque dentro de la casa.',
  'guggenheim-bilbao':'Unas 33.000 láminas de titanio recogen los reflejos de la ría.',
};
