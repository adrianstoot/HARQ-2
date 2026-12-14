type Point = [number, number, number];
export interface Landmark {
  name: string;
  type: string;
  description: string;
  at: Point;    // Metres from the centre of the pavement
  eye: Point;
  fov: number;
  inside?: boolean;
  inCut?: boolean;
  photo?: string;
  marker?: Point;
  width?: number;
}

function chapelCanvas(deg:number,j:-1|1,photo:string,name:string,artist:string,description:string):Landmark {
  const a=deg*Math.PI/180;
  const point=(r:number,h:number,x:number):Point=>[r*Math.sin(a)-x*Math.cos(a),h,r*Math.cos(a)+x*Math.sin(a)];
  return {name,type:'Capilla · '+artist,description,photo,inside:true,
    at:point(24.425,deg===315?4.56:4.45,j*2.793),eye:point(19.25,4.2,j*2.93),
    fov:photo==='lorenzo'?53:photo==='thomas'?45:38};
}

function shrine(deg:number,photo:string,name:string,type:string,description:string,statue=false):Landmark {
  const a=deg*Math.PI/180;
  const point=(r:number,h:number):Point=>[r*Math.sin(a),h,r*Math.cos(a)];
  return {name,type:'Edículo · '+type,description,photo,inside:true,
    at:point(statue?20.61:21.07,statue?4.42:4.744),eye:point(15.65,4.25),fov:photo==='coronation'?34:49};
}

export const places: Landmark[] = [
  {
    name: 'Fuste de granito', type: 'Pronaos · Orden corintio',
    description: 'El fuste es un solo bloque de granito. Sigue su perfil desde la basa hasta el capitel y observa cómo se estrecha en la parte superior.',
    at: [-11.47, 6.72, 47.15], marker: [-11.47,4.7,47.78], eye: [-8.7, 3.5, 62], fov: 56, inCut: true
  },
  {
    name: 'Capitel corintio', type: 'Pronaos · Talla en mármol',
    description: 'Dos coronas de hojas de acanto rodean la cesta. Las volutas de las esquinas enlazan el fuste circular con el ábaco cuadrado.',
    marker:[-2.39,13.55,48.05], at: [-2.39, 13.22, 47.45], eye: [-.85, 12.36, 51.08], fov: 43, inCut: true
  },
  {
    name: 'Inscripción de Agripa', type: 'Pronaos · Friso',
    description: 'La inscripción recuerda que Marco Agripa hizo construir el templo durante su tercer consulado. El nombre alude al promotor del edificio anterior.',
    at: [0, 15.66, 47.88], eye: [-1, 13.85, 74], fov: 42, width: 1.66
  },
  {
    name: 'Frontón', type: 'Pronaos · Tímpano',
    description: 'La cornisa enmarca el campo triangular. Fíjate en las huellas de las fijaciones y en la sombra de las piezas que sobresalen de la cornisa.',
    at: [-5.25, 19.55, 47.68], eye: [-10.2, 17.5, 61], fov: 34
  },
  {
    name: 'Basa ática', type: 'Pronaos · Apoyo',
    description: 'Compara el perfil convexo de los toros con el entrante de la escocia. El plinto cuadrado reparte la carga sobre el pavimento.',
    at: [11.42, .44, 47.46], eye: [12.73, 1.22, 50.07], fov: 35
  },
  {
    name: 'Arcos de descarga', type: 'Tambor · Fábrica de ladrillo',
    description: 'Sigue las hiladas curvas de ladrillo sobre el tambor. Los arcos desvían las cargas hacia los machones a ambos lados de los vacíos interiores.',
    at: [27.87, 16.8, 0], eye: [51, 14.8, 3.5], fov: 43, inCut: true, marker: [27.81, 19.4, -1.6]
  },
  {
    name: 'Anillos de la cúpula', type: 'Cubierta · Trasdós',
    description: 'Los escalones rodean el arranque de la cúpula, donde la fábrica es más gruesa. Arriba, las juntas radiales de la cubierta convergen en el óculo.',
    at: [18.6, 36.3, -6.5], eye: [32.5, 49.8, 2.4], fov: 49, inCut: true
  },
  {
    name: 'Puertas de bronce', type: 'Umbral · Cuerpo de unión',
    description: 'Las dos hojas se abren hacia el interior. Sobre el dintel, la celosía deja pasar la luz del pórtico al vestíbulo.',
    at: [0, 5.2, 30.75], eye: [-.7, 2.4, 43.1], fov: 57
  },
  {
    name: 'Pavimento', type: 'Rotonda · Opus sectile', inside: true, inCut: true,
    description: 'Los marcos de piedra clara alternan discos y cuadrados de color. La luz del óculo se refleja de manera diferente en cada material.',
    marker: [-3.1,.02,-1.7], at: [1, .02, 2.7], eye: [2.4, 4.45, 7.3], fov: 62, photo: 'interior'
  },
  {
    name: 'Columna estriada', type: 'Rotonda · Exedra', inside: true, inCut: true,
    description: 'Las estrías del fuste dibujan líneas de luz y sombra. Compara esta columna con los fustes lisos de granito del pórtico.',
    at: [-13.85, 6.42, -16.16], eye: [-9.4, 6, -11.12], fov: 43
  },
  {
    name: 'Madonna del Sasso', type: 'Edículo · Tumba de Rafael', inside: true, inCut: true,
    description: 'La Virgen con el Niño se levanta sobre la tumba de Rafael. La enmarcan dos columnas oscuras y un frontón curvo.',
    at: [-18.99, 4.56, -7.86], eye: [-14.45, 3.18, -5.88], fov: 48, photo: 'madonna'
  },
  {
    name: 'Altar mayor', type: 'Cabecera · Ábside', inside: true, inCut: true,
    description: 'El ábside está alineado con el acceso. El icono de la Virgen preside la sillería del coro bajo una bóveda decorada con octógonos.',
    marker:[0,4.15,-21.4], at: [0, 6.45, -25.6], eye: [0, 3.54, -10.6], fov: 56, photo: 'hodegetria'
  },
  {
    name: 'Santa Ana', type: 'Rotonda · Escultura', inside: true,
    description: 'La figura se recorta sobre el fondo oscuro de la hornacina. Las columnas laterales forman una pequeña fachada dentro del orden mayor.',
    at: [19, 4.48, -7.87], eye: [14.37, 3.32, -5.91], fov: 48, photo: 'anne'
  },
  {
    name: 'Virgen de la Clemencia', type: 'Capilla · Fresco', inside: true,
    description: 'El fresco de la Virgen con el Niño ocupa el eje de la capilla. La reja separa este espacio del centro de la rotonda.',
    at: [17.12, 4.4, -17.12], eye: [13.26, 3.02, -13.26], fov: 46, photo: 'clemenza'
  },
  {
    name: 'La Anunciación', type: 'Capilla · Pintura mural', inside: true,
    description: 'El arco pintado prolonga la arquitectura de la capilla. Distingue la perspectiva de la escena del marco de mármol que la rodea.',
    at: [17.12, 4.4, 17.12], eye: [13.12, 3.02, 13.12], fov: 46, photo: 'annunciation'
  },
  {
    name: 'San José y el Niño', type: 'Capilla · Grupo escultórico', inside: true,
    description: 'El pedestal eleva al Niño junto a San José. Sigue la diagonal que une la mano alzada, los dos rostros y la vara florida.',
    at: [-16.66, 3.39, 16.66], eye: [-12.64, 2.66, 12.64], fov: 45, photo: 'joseph'
  },
  {
    name: 'Santa Inés', type: 'Rotonda · Escultura', inside: true,
    description: 'El plegado del manto recoge la luz lateral. Detrás de la figura, una sucesión de molduras da profundidad al edículo.',
    at: [-19, 4.48, 7.87], eye: [-14.36, 3.17, 5.92], fov: 48, photo: 'agnes'
  },
  {
    name: 'Ático', type: 'Rotonda · Segundo orden', inside: true,
    description: 'Entre la gran cornisa y el arranque de la cúpula se alternan vanos y paneles. Busca el tramo que muestra una disposición distinta.',
    at: [10.06, 17.2, -18.85], eye: [4, 12.65, -7.2], fov: 48
  },
  {
    name: 'Casetones', type: 'Cúpula · Intradós', inside: true, inCut: true,
    description: 'Cinco anillos de veintiocho casetones se reducen hacia el óculo. Los rebajes escalonados aligeran la bóveda y dibujan sombras concéntricas.',
    at: [-9.7, 32.6, -15.75], eye: [-4.6, 22.8, -5.2], fov: 42
  },
  {
    name: 'Óculo', type: 'Cúpula · Luz cenital', inside: true, inCut: true,
    description: 'Una abertura de unos 8,9 metros corona la cúpula. Desde abajo puedes distinguir el espesor de la fábrica en el borde y la última hilada de casetones.',
    at: [0, 43.5, 0], eye: [0, 26.4, 5.4], fov: 62, marker: [0, 43.1, -4.4]
  },
  {
    name: 'Busto de Rafael', type: 'Edículo · Retrato en bronce', inside: true,
    description: 'El busto de Giuseppe de Fabris ocupa una hornacina oval junto a la tumba. Fíjate en el contraste entre el bronce y el marco de mármol claro.',
    at: [-20.49, 4.548, -5.58], eye: [-18.47, 4.414, -5.03], fov: 44, photo: 'raphael'
  },
  {
    name: 'Crucifijo de madera', type: 'Capilla · Talla y ladrillo', inside: true,
    description: 'El crucifijo se recorta contra una hornacina. Las hiladas de ladrillo del arco contrastan con los revestimientos de mármol de la rotonda.',
    at: [-17.09,4.15,-17.09], eye: [-13.03,3.37,-13.03], fov: 51, photo: 'crucifix'
  },
  chapelCanvas(315,-1,'shepherds','Adoración de los pastores','Francesco Cozza',
    'A la izquierda de San José, la mirada de los pastores conduce hasta el Niño. Arriba, las nubes se abren sobre las ruinas.'),
  chapelCanvas(315,1,'magi','Adoración de los Magos','Francesco Cozza',
    'Al otro lado del altar, un rey se arrodilla y acerca su ofrenda. Compara los pliegues de los mantos con los de los pastores.'),
  chapelCanvas(45,-1,'lorenzo','San Lorenzo y Santa Inés','Clemente Maioli',
    'En el lienzo a la izquierda de la Anunciación, las figuras alzan los ojos hacia los ángeles que llevan las palmas del martirio.'),
  chapelCanvas(45,1,'thomas','La incredulidad de Santo Tomás','Pietro Paolo Bonzi',
    'La luz aísla el cuerpo de Cristo sobre el fondo oscuro. La mano de Tomás concentra la atención en la herida del costado.'),
  shrine(22.5,'nicholas','La Virgen y San Nicolás','Pintura',
    'En el edículo junto al acceso, la franja de luz sobre el manto azul separa la escena superior del grupo de figuras del primer plano.'),
  shrine(67.5,'coronation','Coronación de la Virgen','Fresco',
    'El desgaste deja a la vista las pérdidas de pigmento. El arco pintado aún enmarca las dos figuras de la escena.'),
  shrine(337.5,'assumption','Asunción de la Virgen','Andrea Camassei',
    'La composición asciende en diagonal desde los ángeles del primer plano hasta el brazo levantado de la Virgen.'),
  shrine(202.5,'anastasius','San Anastasio','Francesco Moderati',
    'La palma se levanta a un lado de la figura. El giro de la cabeza y el movimiento de la túnica rompen la simetría del nicho.',true),
  shrine(157.5,'rasio','San Rasio','Bernardino Cametti',
    'En el lado opuesto del ábside, un brazo sale del nicho mientras el otro sostiene la palma del martirio.',true),
  {
    name:'Mosaico del ábside',type:'Altar mayor · Semicúpula',inside:true,photo:'mosaic',
    at:[0,14.68,-23.6],eye:[0,8,-11.8],fov:34,
    description:'Cruces y octógonos se ajustan a la curvatura de la bóveda. En los fondos azules se distinguen estrellas rodeadas de hojas doradas.'
  },
  {
    name:'Tumba de Humberto I',type:'Capilla · Monumento funerario',inside:true,photo:'tomb',
    at:[-20.25,1.46,0],eye:[-14.4,1.98,0],fov:44,
    description:'El monumento a Humberto I y Margarita de Saboya se sitúa entre dos columnas. La urna oscura sobresale hacia la rotonda.'
  },
  {
    name:'El sueño de San José',type:'Paolo Benaglia · Bajorrelieve',inside:true,photo:'benaglia',
    at:[-13.275,4.52,19.144],eye:[-15.41,4.48,17.01],fov:79,
    description:'En el muro izquierdo, un ángel se inclina sobre José dormido. La diagonal de las alas dirige la mirada hacia la cabeza del santo.'
  },
  {
    name:'Descanso en la huida a Egipto',type:'Carlo Monaldi · Bajorrelieve',inside:true,photo:'monaldi',
    at:[-19.144,4.52,13.275],eye:[-17.01,4.48,15.41],fov:79,
    description:'Frente al sueño de José, una palmera cobija a la Sagrada Familia. El Niño sobresale en primer plano, sobre el regazo de María.'
  }
];
