import { Vector3, MathUtils } from 'three';

export function solarPosition(hour:number, latitude=41.8986) {
  const phi=MathUtils.degToRad(latitude), d=MathUtils.degToRad(23.44);
  const a=MathUtils.degToRad(15*(hour-12));
  const {sin,cos,asin}=Math;
  const dir=new Vector3(cos(d)*sin(a),sin(phi)*sin(d)+cos(phi)*cos(d)*cos(a),
    cos(phi)*sin(d)-sin(phi)*cos(d)*cos(a));
  return {dir,elevation:asin(dir.y)};
}

// Durations are playback seconds. The position in each operation is reversible.
export const construction = [
 {title:'Cimiento anular',detail:'El anillo de hormigón reparte la carga del tambor en el terreno. Se completa el apoyo del cuerpo de entrada y del pórtico.',seconds:5},
 {title:'Machones y exedras',detail:'Los paramentos de ladrillo contienen el núcleo de hormigón. Se dejan libres siete exedras y el vano del acceso entre los ocho machones.',seconds:7},
 {title:'Grúa de rueda y arcos',detail:'El torno recoge la cuerda y el aparejo eleva la carga. Los arcos desvían el peso hacia los machones. La grúa se inspira en el relieve de los Haterios.',seconds:10},
 {title:'Torres de apeo',detail:'Los durmientes reciben los pies derechos. Las diagonales y los tirantes enlazan las torres por niveles hasta el arranque de la cúpula, a 21,65 m.',seconds:7},
 {title:'Cimbra radial',detail:'Las torres reciben cerchas de madera. Sus cordones curvos definen la cara interior de la bóveda y dejan libre el eje del óculo.',seconds:7},
 {title:'Tablas y casetones',detail:'Sobre el entablado se fijan moldes escalonados. Cinco filas de 28 moldes dejan los huecos de los casetones cuando se retira la madera.',seconds:9},
 {title:'Arranque de la cúpula',detail:'Se coloca el hormigón en tongadas anulares sobre los moldes. El grueso de los riñones enlaza la bóveda con el tambor de ladrillo.',seconds:10},
 {title:'Áridos ligeros y óculo',detail:'Al ascender, el espesor disminuye y se usan toba y escorias volcánicas más ligeras. El anillo de coronación delimita la abertura de 8,90 m.',seconds:11},
 {title:'Fraguado y descimbrado',detail:'Una vez endurecida la bóveda, se descarga la cimbra. Se retiran moldes, costillas y torres en orden inverso. Se ve el relieve de los casetones.',seconds:10},
 {title:'Pórtico corintio',detail:'Montaje de las basas, los fustes monolíticos y los capiteles. El entablamento y el frontón descansan sobre las columnas.',seconds:7},
 {title:'Cubierta del pronaos',detail:'Las cerchas reciben las correas y los rastreles antes de colocar las tejas. Se muestra la solución posterior de madera de la cubierta actual.',seconds:6},
 {title:'Acabados y transformaciones',detail:'El pavimento y los revestimientos de mármol completan la rotonda. La sección final incluye las capillas, tumbas y el altar de épocas posteriores.',seconds:6}
];
export const buildDuration=construction.reduce((sum,c)=>sum+c.seconds,0);
export const starts=construction.map((_,i)=>construction.slice(0,i).reduce((sum,c)=>sum+c.seconds,0));
export function positionAt(seconds:number){
 const step=starts.reduce((step,t,i)=>seconds>=t?i:step,0);
 return {step,fraction:MathUtils.clamp((seconds-starts[step])/construction[step].seconds,0,1)};
}
