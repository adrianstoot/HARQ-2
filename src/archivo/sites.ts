import {partenon} from './parthenon';
import {photoFor,sitePhotos} from './sitePhotos';
import {COLOSSEUM_ELEMENTS,COLOSSEUM_LAYER_ORDER,COLOSSEUM_LAYER_LABELS} from '@/data/colosseum';

export type SiteId='ronchamp'|'coliseo'|'partenon';
export type XYZ=[number,number,number];
export type Pose=[XYZ,XYZ,number];
export interface Stop {id:string; name:string; type:string; description:string; photo:string; pose:Pose; inside:boolean; material:string; function:string}
export interface Site {
  id:SiteId; name:string; title:string; location:string; latitude:number;
  poses:Record<string,Pose>; outside:Record<string,string>; inside:Record<string,string>;
  stops:Stop[]; layers:[string,string,boolean][]; facts:string[]; story:[string,string,string,number][];
  analysis:string[]; link:string; source:string;
}
function chapel(id:string,name:string,type:string,description:string,material:string,role:string,pose:Pose,inside=false):Stop{
  return {id,name,type,description,material,function:role,pose,inside,photo:'assets/ronchamp/'+id+'.jpg'};
}
function flavian(id:string,name:string,description:string,pose:Pose,inside=false):Stop{
  const d=COLOSSEUM_ELEMENTS[id];
  return {id,name,type:d.subtitle.es,description,pose,inside,photo:'assets/coliseo/'+id+'.jpg',material:d.material.es,function:d.structuralRole.es};
}
function detail(site:SiteId,id:string,name:string,type:string,description:string,material:string,role:string,pose:Pose,inside=false):Stop{
  const image=sitePhotos[site].find(([key])=>key===photoFor[id])!;
  return {id,name,type,description,material,function:role,pose,inside,photo:'assets/'+image[3]};
}
const ronchamp:Site={
  id:'ronchamp',name:'Ronchamp',title:'Notre-Dame du Haut',location:'Ronchamp, Francia · 1950–1955',latitude:47.7,
  poses:{
    orbit:[[42,22,57],[4,8,-3],35],facade:[[5,7,60],[5,7,-2],32],
    elevation:[[68,8,-4],[7,8,-4],31],section:[[5,6,56],[5,6,-5],32],
    plan2d:[[5,50,-3.96],[5,0,-4],39],layers:[[43,32,63],[4,12,-4],39],
    interior:[[-5.79,2.1,-5.7],[13,3.8,-4.7],67],south:[[-1.89,2.1,10.5],[-2,3.2,0],64],
    windows:[[12.22,1.56,-6.45],[6,2.5,2],66],east:[[30.4,2.09,-1.66],[14,4,-5],67],
    west:[[-20.8,2.1,-3.75],[-13.35,3.43,-5.7],61],northGate:[[6,2.1,-32],[7,4.9,-12],57],
    red:[[6.56,2,-13],[3.6,1.34,-12.9],69],chapel:[[-4.59,2.1,-11.8],[-1.95,1.47,-11.85],69],
    meadow:[[33.25,2.09,22.99],[6,8,-5],59]
  },
  outside:{orbit:'Perspectiva',facade:'Fachada sur',elevation:'Alzado este',section:'Sección',plan2d:'Planta'},
  inside:{interior:'Nave',south:'Puerta sur',windows:'Vidrieras',east:'Altar exterior',west:'Cisterna',northGate:'Acceso norte',red:'Capilla roja',chapel:'Capilla norte',meadow:'Pradera'},
  stops:[
    chapel('shell','La cubierta','Hormigón visto','El borde se levanta hacia el altar exterior. Desde el interior, una línea de luz separa el techo del muro.','Hormigón armado con huella de encofrado.','Dos láminas de 6 cm, separadas unos 2,26 m, envuelven siete vigas unidas por nervios. Las cargas llegan a los soportes integrados en los muros.',[[34,19,24],[13,10,1],36]),
    chapel('towers','Torres de luz','Capillas laterales','Las tres torres orientan sus aberturas en distintas direcciones. La luz rebota en las paredes curvas antes de llegar al altar.','Hormigón y revoco pintado.','La curvatura protege las capillas y distribuye luz indirecta.',[[-34,15,7],[-8,10,-3],49]),
    chapel('walls','El muro sur','Fachada meridional','La base se ensancha y los huecos cambian de profundidad. Al acercarse se descubre que cada ventana tiene un derrame distinto.','Revoco blanco rugoso, hormigón y fábrica de piedra.','El espesor permite orientar los rayos de luz y encuadrar vistas del paisaje.',[[12,4,19],[7,3.5,1.8],42]),
    chapel('door','Puerta giratoria','Umbral','El gran panel gira sobre un eje vertical. Sus dos caras esmaltadas forman una pintura que cambia al atravesarla.','Acero esmaltado y herrajes metálicos.','La hoja divide el umbral en dos pasos cuando gira.',[[-1.8,2.1,9],[-2.76,2,1.96],41]),
    chapel('glass','Vidrios de color','Nave · sur','Desde la penumbra, las pequeñas piezas de vidrio pintado proyectan acentos de color sobre los derrames blancos.','Vidrio pintado, grisalla y vidrio de color.','Las aberturas filtran la luz y dirigen la mirada hacia puntos aislados del exterior.',[[11,1.66,-5.5],[6,3,2],61],true),
    chapel('furniture','Bancos de la nave','Mobiliario litúrgico','Los bancos de Joseph Savina se agrupan a un lado. El espacio libre conduce hacia el presbiterio.','Madera y hormigón visto.','La posición asimétrica de los bancos deja libre el paso de los peregrinos.',[[-4,2.15,-7],[6,1,-3],54],true),
    chapel('floor','Suelo y altar','Eje de la nave','El suelo acompaña la pendiente de la colina y desciende hacia el altar. La cubierta se curva en sentido contrario.','Pavimento de cemento y altar de piedra.','El desnivel orienta la asamblea hacia la luz del muro oriental.',[[3,1.94,-5],[13,.65,-5],54],true),
    chapel('eastAltar','Santuario exterior','Peregrinación','El muro oriental se abre a la pradera. El gran vuelo de la cubierta protege el altar de las celebraciones al aire libre.','Hormigón armado y piedra.','El alero prolonga el espacio litúrgico hacia la colina.',[[31,2.5,-1],[17,4,-5],61]),
    chapel('cistern','La cisterna','Fachada oeste','El agua de la cubierta se concentra en la doble gárgola. Abajo, dos pirámides y un cilindro de remate oblicuo ocupan la pila.','Hormigón visto.','Recibe el agua de lluvia al pie de la fachada curva.',[[-24.4,2.4,-5.14],[-12.9,3.58,-5.63],39]),
    chapel('north','La escalera norte','Entrada secundaria','La escalera exterior se divide en dos tramos con un rellano intermedio. Las dos torres curvas enmarcan el acceso inferior.','Hormigón, acero y revoco blanco.','Permite distinguir el acceso de la nave del de las dependencias altas.',[[11,4.7,-34],[10,5.25,-14],37]),
    chapel('redChapel','La capilla roja','Luz y pigmento','El color del revoco modifica la luz que desciende por la torre. Una cruz delgada destaca sobre el fondo rojo.','Pintura roja sobre revoco y piedra.','Acota un lugar de recogimiento junto al acceso norte.',[[6.56,2,-13],[3.6,1.34,-12.9],69],true),
    chapel('sideAltar','La capilla norte','Altar lateral','La mesa de piedra se eleva sobre un peldaño. Los muros curvos ocultan la fuente de luz desde el umbral.','Piedra, hormigón y revoco blanco.','La luz cenital orienta la mirada hacia la mesa.',[[-4.59,2.1,-11.8],[-1.95,1.47,-11.85],69],true),
    detail('ronchamp','prow','La arista sur','Encuentro de fachadas','Sigue el borde blanco desde el suelo hasta la cubierta. Su perfil afilado contrasta con el espesor que revelan las ventanas.','Revoco blanco.','Marca el giro hacia el santuario exterior.',[[25,5,16],[15,4,2],44]),
    detail('ronchamp','drain','Doble gárgola','Evacuación de agua','Desde el oeste se ve cómo el borde bajo de la cubierta se prolonga en dos canales. El agua cae libremente a la cisterna.','Hormigón visto.','Concentra la escorrentía de la cubierta.',[[-22,6,-3],[-12,5.6,-5.7],35]),
    detail('ronchamp','louvers','Lamas de luz','Torres del norte','Las láminas verticales fragmentan la abertura de la torre. La luz alcanza la capilla después de reflejarse en el interior curvo.','Hormigón y revoco.','Modulan la entrada de luz.',[[15,12,-27],[6,9,-14.5],40]),
    detail('ronchamp','innerDoor','Esmalte interior','Puerta sur','Mira hacia atrás desde la nave. El reverso de la puerta introduce un plano de color junto al muro blanco.','Acero esmaltado.','Señala la salida hacia la explanada.',[[-4,2,-5],[-2.76,2,1.96],47],true),
    detail('ronchamp','lightSlot','Rendija de luz','Encuentro con el techo','Sobre las ventanas, una línea luminosa interrumpe el encuentro del muro con el techo. Desde aquí la cubierta parece flotar.','Hormigón y vidrio.','Deja pasar luz rasante.',[[1,1.9,-6],[8,8.35,1],62],true),
    detail('ronchamp','soffit','El gran alero','Santuario oriental','Desde la pradera se distingue la cara inferior del vuelo. Su sombra delimita el lugar de reunión al aire libre.','Hormigón visto.','Protege el altar exterior.',[[32,4,-10],[18,9,-10],57])
  ],
  layers:[['shell','Cubierta',true],['towers','Torres de luz',true],['walls','Muros',true],['glass','Vidrieras',true],['door','Puerta sur',true],['furniture','Mobiliario y detalles',true],['floor','Pavimentos y umbrales',true]],
  facts:['Le Corbusier · Colina de Bourlémont','Una nave, tres capillas y un santuario al aire libre comparten la misma cubierta. El proyecto incorpora piedra recuperada de la capilla anterior.','Las cotas corresponden al modelo. La cara superior de la cubierta, la cisterna, la escalera norte y los pavimentos se han reconstruido a partir de la malla, fotografías y planos. La iluminación combina el mapa de luz original con una variación solar orientativa.'],
  analysis:['Sigue el espesor variable del muro sur y los recintos curvos de las capillas. El corte horizontal del modelo pasa a 1,52 m.','En el corte A–A′, observa cómo la cubierta asciende mientras el suelo desciende hacia el presbiterio. La sección muestra la doble lámina. La posición de las siete vigas es esquemática.','En Capas, oculta la cubierta para leer los huecos desde el interior.'],
  story:[['1944','La colina','La guerra destruye la capilla anterior. El lugar mantiene su tradición de peregrinación.',7],['1950','El encargo','Le Corbusier visita el lugar y estudia los horizontes que rodean la colina.',1],['1955','Apertura','El 25 de junio se inaugura y bendice la capilla. El altar exterior acoge las grandes reuniones.',7],['2005','Consagración','La consagración tiene lugar cincuenta años después de la inauguración.',6]],
  source:'Fondation Le Corbusier',link:'https://www.fondationlecorbusier.fr/oeuvre-architecture/realisations-chapelle-notre-dame-du-haut-ronchamp-france-1950-1955/'
};
const coliseo:Site={
  id:'coliseo',name:'Coliseo',title:'Anfiteatro Flavio',location:'Roma, Italia · Siglo I d. C.',latitude:41.89,
  poses:{
    orbit:[[-168,111,205],[0,20,0],36],facade:[[0,22,268],[0,22,0],34],elevation:[[268,23,0],[0,23,0],34],
    section:[[0,22,-267],[0,18,0],34],plan2d:[[0,343,.1],[0,0,0],36],layers:[[171,164,-238],[0,32,0],41],
    ruin:[[161,128,-194],[0,18,0],37],cutaway:[[148,138,-196],[0,17,0],37],
    interior:[[0,1.68,0],[16,13,39],70],entrance:[[-19,1.78,115],[0,17,73],66],
    stands:[[-32.15,21.1,-43.96],[5,7,10],68],gallery:[[0,2.55,74],[21,3.8,72],67],
    underground:[[-18,-4.3,0],[14,-3.7,0],67]
  },
  outside:{orbit:'Perspectiva',facade:'Fachada norte',elevation:'Alzado este',section:'Sección',plan2d:'Planta',ruin:'Ruina interpretada',cutaway:'Cuadrante abierto'},
  inside:{interior:'Arena',entrance:'Accesos',stands:'Graderío',gallery:'Galería anular',underground:'Hipogeo'},
  stops:[
    flavian('tuscanOrder','Arcadas de acceso','Los pilares del primer nivel reciben los arcos. Las semicolumnas toscanas marcan el ritmo de los accesos numerados.',[[-14,2,106],[0,6,78],40]),
    flavian('ionicOrder','Orden jónico','Las volutas del segundo nivel se distinguen sobre el entablamento que recorre el perímetro.',[[-42,16,96],[-26,16,75],35]),
    flavian('corinthianOrder','Orden corintio','Las hojas de acanto rematan el tercer nivel porticado. Compara el capitel con los de las plantas inferiores.',[[16,28,95],[11,29,77],35]),
    flavian('atticWall','El ático','Sobre las arcadas aparece un muro continuo con pilastras, huecos y ménsulas para los mástiles.',[[-70,45,91],[-49,41,66],37]),
    flavian('velarium','Velario','Los mástiles y las cuerdas sostienen una cubierta textil que filtra la luz sobre las gradas. Su forma es una hipótesis.',[[64,85,96],[28,46,49],48]),
    flavian('arenaFloor','Arena','La arena cubría una plataforma de madera desmontable. Bajo ella funcionaban corredores y elevadores.',[[0,28,25],[0,0,0],64],true),
    flavian('caveaSeating','La cávea','El graderío se divide en sectores y anillos. La pendiente permite ver la pista por encima de las filas inferiores.',[[0,4,-7],[39,21,42],58],true),
    flavian('vomitoria','Vomitorios','Las bocas de las galerías distribuyen a los espectadores entre los distintos sectores del graderío.',[[9,8,7],[0,25.9,58.2],43],true),
    flavian('porticusSumma','Pórtico superior','Una galería de columnas corona el último anillo de asientos y protege la circulación perimetral.',[[5,31,34],[1,40,67],42],true),
    flavian('hypogeum','Hipogeo','En el subsuelo, muros paralelos y anillos de servicio organizaban los desplazamientos bajo la pista.',[[27,39,-24],[0,-4,0],58],true),
    flavian('hypogeumLifts','Elevadores','Los bastidores de madera indican cómo se podrían haber conectado las galerías inferiores con las trampillas del escenario.',[[-16,-4,0],[-4,-3,1],65],true),
    flavian('annularVaults','Bóvedas anulares','Los corredores concéntricos se cruzan con pasos radiales. Sus bóvedas sostienen las plataformas de circulación.',[[0,2,74],[16,4,72],64],true),
    flavian('valadierButtress','Conservación','Los contrafuertes de ladrillo estabilizan los extremos del anillo exterior que se conserva en pie.',[[158,54,30],[84,23,30],48]),
    flavian('podiumImperialBox','Palco y podio','El podio separa la arena del graderío. El palco, situado en el eje menor, ofrece una vista frontal de la pista. La cubierta, las telas y el mobiliario son interpretaciones.',[[9,4,5],[0,6.4,26],39],true),
    detail('coliseo','westBays','Curva occidental','Perímetro','Observa cómo cambia la profundidad aparente de las arcadas al acercarse al extremo de la elipse.','Travertino.','Ordena las entradas del extremo occidental.',[[-132,10,26],[-92,6,15],40]),
    detail('coliseo','eastRhythm','Eje mayor','Fachada oriental','En el extremo oriental, los pilares de las plantas superiores se alinean con los de la entrada. Sigue una de esas verticales hasta el ático.','Travertino.','Transmite las cargas entre plantas.',[[149,24,16],[93,19,4],48]),
    detail('coliseo','cornice','Cornisa superior','Coronación','La cornisa dibuja el contorno del anfiteatro. Su sombra separa el remate de las pequeñas ventanas del ático.','Piedra labrada.','Remata el muro perimetral.',[[-112,57,-60],[-81,47,-39],37]),
    detail('coliseo','arenaEdge','Borde de la pista','Límite de la arena','A ras de la arena se aprecia la altura del muro que separa la pista de los primeros asientos.','Piedra y revestimiento.','Separa la pista de la zona de espectadores.',[[14,1.7,10],[25,2,22],59],true),
    detail('coliseo','galleryPass','Paso perimetral','Circulación','Mira en sentido contrario a las bóvedas anulares. La curva oculta poco a poco los siguientes tramos del recorrido.','Piedra y hormigón romano.','Conecta los accesos del anillo.',[[3,2.55,74],[-12,2.6,73],65],true),
    detail('coliseo','hypogeumAxis','Corredor central','Bajo la arena','Desde el eje longitudinal se entiende la relación entre el paso central y las galerías transversales bajo la pista.','Fábrica de piedra y ladrillo.','Distribuye el tránsito de servicio.',[[-24,-4.3,0],[22,-4.2,0],64],true)
  ],
  layers:COLOSSEUM_LAYER_ORDER.map(k=>[k,COLOSSEUM_LAYER_LABELS[k].short.es,!['velarium','foundation','buttresses','analyticOval'].includes(k)]),
  facts:['Roma · Valle del Coliseo','El anfiteatro combina arcos, galerías concéntricas y muros radiales para sostener el graderío. La arena del modelo mide 85 × 53 m dentro de un óvalo de 188 × 156 m.','Reconstrucción interpretativa. La vista de ruina simplifica las pérdidas de fábrica. La forma del palco, el velario y los mecanismos del hipogeo son hipótesis gráficas.'],
  analysis:['La planta corta el modelo a 2,45 m de altura. Sus ejes exteriores miden 188 y 156 m. El anillo de espectadores tiene unos 51,5 m de profundidad en ambos ejes.','Las bóvedas enlazan los muros radiales. El empuje de las gradas se transmite al anillo de cimentación.','El corte descubre seis metros de espacio bajo la arena. Activa el cuadrante abierto para seguir el trazado de los corredores.'],
  story:[['70–79','Proyecto flavio','Vespasiano inicia el anfiteatro en el lugar del lago de la Domus Aurea.',0],['80','Inauguración','Tito inaugura el edificio con una serie de espectáculos.',5],['81–96','El subsuelo','Durante el gobierno de Domiciano se consolida la organización del hipogeo.',9],['Edad Media','Reutilización','Terremotos, ocupaciones y extracción de materiales transforman los anillos del anfiteatro.',11],['Siglo XIX','Consolidación','Las intervenciones de Stern y Valadier permiten reconocer los límites de la fachada conservada.',12]],
  source:'Parco archeologico del Colosseo',link:'https://colosseo.it/en/area/the-colosseum/'
};
export const sites={ronchamp,coliseo,partenon};
