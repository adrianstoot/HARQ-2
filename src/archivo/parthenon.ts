import type {Site,Pose,Stop} from './sites';
import {PARTHENON_ELEMENTS,PARTHENON_LAYER_ORDER,PARTHENON_LAYER_LABELS} from '@/data/parthenon';

const orbit:Pose=[[-94,5,34],[-14,8.5,4],29];
const interior:Pose=[[19,3.94,0],[2.2,7.9,0],54];
const treasury:Pose=[[-19.8,3.94,0],[-12,8,0],68];
const focus:[string,string,Pose,boolean?][]=[
 ['peristyleColumns','Peristilo dórico',[[46,4,29],[30.07,6.6,14.42],42]],
 ['doricEntablature','Triglifos y metopas',[[18,10,23],[16,14,15],31]],
 ['pedimentsSculpture','Frontón oriental',[[59,16,0],[34.5,17,0],47]],
 ['krepisStylobate','Gradas y estilóbato',[[39,2,12],[35,1,7],38]],
 ['opticalRefinements','Curvatura y éntasis',[[-39,2,18],[0,2,15.4],25]],
 ['panathenaicFrieze','Friso de las Panateneas',[[31,10.2,2],[27.95,13.8,0],58]],
 ['cellaNaosUColonnade','Doble orden de la naos',[[17,4,-2],[6,8,5.65],56],true],
 ['athenaParthenos','Atenea Pártenos',interior,true],
 ['westTreasuryIonic','Tesoro occidental',treasury,true],
 ['pronaosOpisthodomos','Pronaos y opistodomos',[[32,4,0],[27.1,7,1.92],68]],
 ['timberRoofTruss','Armadura de madera',[[16,7,1],[9,15.3,0],61],true],
 ['marbleRoofTiles','Tejas de mármol',[[-16,32,23],[-11,17,8],39]]
];
const stops=focus.map(([id,name,pose,inside=false]):Stop=>{
 const d=PARTHENON_ELEMENTS[id];
 return {id,name,pose,inside,type:d.subtitle.es,description:id==='pedimentsSculpture'?'El relieve se encaja entre la cornisa horizontal y las dos cornisas inclinadas. En el modelo, la base mide 31,79 m y la altura central 3,92 m. La composición escultórica es una interpretación.':d.whatIsIt.es+' '+d.dimensions.es,material:d.material.es,function:d.structuralRole.es,photo:'assets/partenon/'+id+'.jpg'};
});
const zeus:Pose=[[18.8,5.5,0],[2.2,8.2,0],49];
stops.push({id:'zeus',name:'Zeus en el trono',type:'Variante artística',inside:true,pose:zeus,
 description:'Estudio de un Zeus sedente adaptado a la naos. La estatua histórica del Partenón era Atenea Pártenos.',
 material:'Acabado de oro sobre un relieve volumétrico. Figura de 10,75 m y pedestal de 0,75 m.',
 function:'Comparar la escala de una figura entronizada con el doble orden de la sala.',photo:'assets/partenon/zeus.jpg'});
export const partenon:Site={
 id:'partenon',name:'Partenón',title:'Partenón de Atenas',location:'Acrópolis de Atenas, Grecia · 447–432 a. C.',latitude:37.97,
 poses:{orbit,zeus,interior,treasury,classical:orbit,ruin:[[72,34,58],[4,6,0],36],facade:[[72,4,0],[33,9,0],37],
  corner:[[43,5,23],[32,11,12],48],section:[[0,12,81],[0,9,0],35],plan2d:[[0,103,.01],[0,0,0],30],
  elevation:[[99,10,.01],[0,10,0],23],layers:[[85,48,61],[5,15,0],40],
  peristyle:[[29,3.3,12.45],[-19,5.8,12.45],65],pronaos:[[31,3.3,0],[21,6,0],64]},
 outside:{orbit:'Policromía',zeus:'Zeus · recreación',facade:'Frente oriental',corner:'Esquina dórica',classical:'Mármol sin pigmento',ruin:'Ruina interpretada',section:'Sección longitudinal',plan2d:'Planta',elevation:'Alzado este'},
 inside:{zeus:'Zeus · recreación',interior:'Naos de Atenea',treasury:'Cámara occidental',peristyle:'Paseo por el peristilo',pronaos:'Acceso oriental'},
 stops,layers:PARTHENON_LAYER_ORDER.map(k=>[k,PARTHENON_LAYER_LABELS[k].short.es,k!=='opticalOverlay']),
 facts:['Ictino y Calícrates · Atenas','El templo dedicado a Atenea combina un perímetro dórico de 46 columnas con un friso jónico continuo. Fidias dirigió el programa escultórico.','El estilóbato del modelo mide 69,50 × 30,88 m. La posición de las figuras, el color, la cubierta y el interior son hipótesis de reconstrucción.'],
 analysis:['Ocho columnas en cada frente y diecisiete en los flancos. Una pared transversal separa dos salas con entradas opuestas.','Desde el este, la puerta enmarca la estatua de Atenea. Dos niveles de columnas rodean la nave en U. En la sala occidental, cuatro columnas jónicas sostienen la cubierta.','Retira las tejas en Capas para descubrir la armadura. Activa las correcciones ópticas y observa la curvatura del estilóbato desde una esquina.'],
 story:[
 ['447 a. C.','El proyecto de Pericles','Comienza la construcción del nuevo templo en la Acrópolis. Los bloques de mármol llegan desde el monte Pentélico.',3],
 ['438 a. C.','La imagen de Atenea','Se dedica la monumental estatua de oro y marfil realizada por Fidias.',7],
 ['432 a. C.','Los frontones','El programa escultórico culmina con el nacimiento de Atenea al este y su disputa con Poseidón al oeste.',2],
 ['Siglos V–XV','Nuevos usos','La conversión en iglesia altera los accesos y la organización del espacio interior. Más tarde el templo pasa a ser mezquita.',6],
 ['1687','La explosión','Durante el asedio veneciano una explosión destruye la parte central del edificio.',0],
 ['Desde 1975','Conservación','La investigación de los fragmentos permite devolver bloques a su posición e identificar las correcciones geométricas.',4]],
 source:'Servicio de Restauración de la Acrópolis',link:'https://www.ysma.gr/en/monuments/parthenon/'
};
