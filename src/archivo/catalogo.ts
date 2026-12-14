import {WORKS} from '@/data/catalog';

export const periods = ['Grecia clásica','Roma','Edad Media','Renacimiento','Barroco','Era industrial','Mov. moderno','Contemporánea'];
const names:Record<string,string> = {
  ronchamp:'Ronchamp',partenon:'Partenón', panteon:'Panteón', coliseo:'Coliseo', domus:'Domus romana', teatro:'Teatro de Mérida',
  termas:'Termas de Caracalla', majencio:'Basílica de Majencio','santa-sofia':'Santa Sofía',
  'santa-maria-fiore':'Santa Maria del Fiore',tempietto:'Tempietto',capitolio:'Plaza del Capitolio',
  'villa-rotonda':'Villa Rotonda','san-carlo':'San Carlo',versalles:'Versalles',
  'pabellon-barcelona':'Pabellón de Barcelona','casa-cascada':'Casa de la Cascada','guggenheim-bilbao':'Guggenheim Bilbao',
};
const periodsById=['grecia','roma','edad-media','renacimiento','barroco','industrial-vanguardias','movimiento-moderno','contemporanea'];
const cities=['Atenas','Atenas','Roma','Roma','Pompeya','Mérida','Roma','Roma','Estambul','Córdoba','París','Granada','Florencia','Roma','Roma','Vicenza','Roma','Versalles','Londres','Moscú','Barcelona','Pensilvania','Poissy','Noormarkku','Ronchamp','Bilbao'];
export const works=WORKS.map((w,i)=>({
  ...w, titleShort:names[w.id]||w.title.es, city:cities[i],
  period:periodsById.indexOf(w.eraId), date:w.id==='panteon'?'c. 118–125 d. C.':w.dateLabel.es,
})).sort((a,b)=>a.yearSort-b.yearSort);
export type Work=typeof works[number];
export const initial=works.findIndex(w=>w.id==='panteon');
export const num=(i:number)=>String(i).padStart(2,'0');
export const year=(i:number)=>i<0?(-i)+' a. C.':i<1000?i+' d. C.':String(i);
export const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
