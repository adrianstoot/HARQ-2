import {useSyncExternalStore} from 'react';

// Integer accounting with enough precision to quote packs to the cent in USD.
export const unit = 10_000_000;
const legacyTick = unit / 10_000;
const usdPerEth = 2620;
export const eth = (n: number) =>
  (n / unit).toLocaleString('es-ES', {maximumFractionDigits: 7, minimumFractionDigits: 2}) + ' ETH';
export const usd = (n: number) =>
  (n * usdPerEth / unit).toLocaleString('es-ES', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' USD';
export const eras = [
  'Antigüedad',
  'Grecia clásica',
  'Roma',
  'Edad Media',
  'Renacimiento',
  'Barroco',
  'Era industrial',
  'Mov. moderno',
  'Contemporánea',
];
export const rarities = ['Común', 'Rara', 'Épica', 'Legendaria', 'Coleccionista'];
export const colors = ['#68bb91', '#80acd1', '#bc8adc', '#e6b95d', '#dfcb96'];
export type Design = {
  name: string;
  place: string;
  era: number;
  rarity: number;
  price: number;
  number: string;
  work?: string;
  file: string;
};
export const cards: Design[] = [
  {name:'Panteón',place:'Roma, Italia',era:2,rarity:4,price:850000,number:'006',work:'panteon',file:'panteon.jpeg'},
  {name:'Farnsworth House',place:'Plano, Illinois · Mies van der Rohe',era:7,rarity:0,price:150000,number:'125',file:'farnsworth-es.png'},
  {name:'Chichén Itzá',place:'Yucatán, México',era:0,rarity:4,price:780000,number:'013',file:'itza.png'},
  {name:'Villa Savoye',place:'Poissy, Francia · Le Corbusier',era:7,rarity:0,price:180000,number:'112',work:'villa-savoye',file:'savoye.jpeg'},
];
export const packs = [
  {name: 'Común', cents: 299, stock: 428, limit: 1500, odds: [98, 2]},
  {name: 'Raro', cents: 499, stock: 184, limit: 750, odds: [75, 25]},
  {name: 'Legendario', cents: 799, stock: 38, limit: 250, odds: [40, 60]},
].map(pack => ({...pack, price: Math.round(pack.cents * unit / (100 * usdPerEth))}));
export const walletId = '0x4F…8B2';
export const storageKey = 'harq.ediciones.demo.v1';
export type Token = {serial: number; id: number; ask?: number};
type Bid = {id: number; amount: number; ends: number};
type State = {
  connected: boolean;
  balance: number;
  unit: number;
  owned: Token[];
  next: number;
  edition: 2;
  sealed: number[];
  stock: number[];
  bids: Bid[];
  won: number[];
  swapped: number[];
  log: {label: string; value: number; at: number}[];
  reveal: Token | null;
};
export type Action =
  | {kind: 'connect' | 'disconnect' | 'refill' | 'reset' | 'settle' | 'dismiss'}
  | {kind: 'buy' | 'open'; id: number}
  | {kind: 'pack'; id: number; qty: number}
  | {kind: 'bid'; id: number; amount: number}
  | {kind: 'list'; serial: number; amount: number}
  | {kind: 'withdraw' | 'sell'; serial: number}
  | {kind: 'trade'; serial: number; id: number};
export const auctionIds = [0, 1, 2, 3];
export const trades = [3, 2, 1, 0];
export const startingBid = (id: number) => Math.round(cards[id].price * 0.6);
export const quote = (id: number) => Math.round(cards[id].price * 0.86);
const fresh = (): State => ({
  connected: false,
  unit,
  balance: 1800 * legacyTick,
  next: 7,
  owned: [0, 2, 0, 2, 1, 3].map((id, i) => ({serial: i + 1, id})),
  edition: 2,
  sealed: [1, 0, 0],
  stock: packs.map((p) => p.stock),
  bids: [],
  won: [],
  swapped: [],
  reveal: null,
  log: [{label: 'Saldo inicial · 1 sobre de regalo', value: 1800 * legacyTick, at: Date.now()}],
});
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new Error(msg);
}
export function transact(before: State, a: Action, now = Date.now(), random = Math.random): State {
  if (a.kind === 'reset') return fresh();
  const s: State = structuredClone(before);
  function entry(label: string, value = 0) {
    check(
      Number.isSafeInteger(value) && s.balance + value >= 0,
      'Saldo insuficiente. Puedes añadir saldo de prueba en tu cartera.',
    );
    s.balance += value;
    s.log.unshift({label, value, at: now});
    s.log = s.log.slice(0, 100);
  }
  function give(id: number) {
    const t = {serial: s.next++, id};
    s.owned.push(t);
    return t;
  }
  function release(t: Token) {
    s.owned = s.owned.filter((c) => c.serial !== t.serial);
  }
  function token(serial: number) {
    const t = s.owned.find((c) => c.serial === serial);
    check(t, 'Esta carta ya no está disponible.');
    return t;
  }
  const amount = (n: number) =>
    check(Number.isSafeInteger(n) && n >= legacyTick && n <= 10 * unit, 'Elige un importe entre 0,0001 y 10 ETH.');
  if ('id' in a)
    check(
      Number.isInteger(a.id) && (a.kind === 'open' || a.kind === 'pack' ? packs : cards)[a.id],
      'La edición ya no está disponible.',
    );
  if (a.kind === 'connect') {
    s.connected = true;
    return s;
  }
  if (a.kind === 'disconnect') {
    s.connected = false;
    return s;
  }
  if (a.kind === 'dismiss') {
    s.reveal = null;
    return s;
  }
  if (a.kind === 'settle') {
    for (const b of s.bids)
      if (b.ends <= now && !s.won.includes(b.id)) {
        s.won.push(b.id);
        give(b.id);
        entry('Subasta ganada · ' + cards[b.id].name);
      }
    s.bids = s.bids.filter((b) => b.ends > now);
    return s;
  }
  check(s.connected, 'Conecta la cartera de prueba para continuar.');
  switch (a.kind) {
    case 'refill':
      entry('Recarga de prueba', unit / 10);
      break;
    case 'buy': {
      const copy=give(a.id);
      entry('Compra · ' + cards[a.id].name+' · N.º '+copy.serial, -cards[a.id].price);
      break;
    }
    case 'pack': {
      check(
        Number.isInteger(a.qty) && a.qty >= 1 && a.qty <= 10 && a.qty <= s.stock[a.id],
        'Cantidad no disponible.',
      );
      entry('Sobre ' + packs[a.id].name + ' × ' + a.qty + ' · ' + usd(a.qty * packs[a.id].price), -a.qty * packs[a.id].price);
      s.sealed[a.id] += a.qty;
      s.stock[a.id] -= a.qty;
      break;
    }
    case 'open': {
      check(s.sealed[a.id] > 0 && !s.reveal, 'Ese sobre ya se ha abierto.');
      const pool = random()*100 < packs[a.id].odds[0] ? [1,3] : [0,2];
      const id=pool[Math.floor(random()*pool.length)];
      s.sealed[a.id]--;
      s.reveal = give(id);
      entry('Sobre ' + packs[a.id].name + ' · ' + cards[id].name + ' · ' + rarities[cards[id].rarity]);
      break;
    }
    case 'list': {
      const t = token(a.serial);
      amount(a.amount);
      check(!t.ask, 'La carta ya está en venta.');
      t.ask = a.amount;
      entry('En venta · ' + cards[t.id].name + ' · ' + eth(t.ask));
      break;
    }
    case 'withdraw': {
      const t = token(a.serial);
      check(t.ask, 'El anuncio ya no está activo.');
      delete t.ask;
      entry('Anuncio retirado · ' + cards[t.id].name);
      break;
    }
    case 'sell': {
      const t = token(a.serial);
      entry('Venta · ' + cards[t.id].name+' · N.º '+t.serial, Math.min(t.ask ?? Infinity, quote(t.id)));
      release(t);
      break;
    }
    case 'bid': {
      amount(a.amount);
      check(
        auctionIds.includes(a.id) && !s.bids.some((b) => b.id === a.id) && !s.won.includes(a.id),
        'Esa subasta ya no admite pujas.',
      );
      check(a.amount >= startingBid(a.id), 'La puja no alcanza el mínimo.');
      entry('Puja reservada · ' + cards[a.id].name, -a.amount);
      s.bids.push({id: a.id, amount: a.amount, ends: now + 30000});
      break;
    }
    case 'trade': {
      const t = token(a.serial);
      check(
        !t.ask && t.id !== a.id && trades.includes(a.id) && !s.swapped.includes(a.id),
        'Intercambio no disponible.',
      );
      entry('Cambio · ' + cards[t.id].name + ' por ' + cards[a.id].name);
      release(t);
      give(a.id);
      s.swapped.push(a.id);
      break;
    }
  }
  return s;
}

const initial = fresh();
function read(): State {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return initial;
    const data = JSON.parse(raw);
    if (
      ['owned', 'sealed', 'stock', 'log', 'bids', 'won', 'swapped'].every((k) =>
        Array.isArray(data?.[k]),
      ) &&
      Number.isSafeInteger(data.balance)
    )
    {
      // v1 used numeric IDs for the mock-up plates. Preserve the accounting and
      // serials, back up the original data before the next write.
      if(data.edition!==2){
        const legacy=[2,0,1,0,2,3,1,3,2,3,1,1,2,2,0,0,3];
        const adapt=(t:Token)=>({...t,id:legacy[t.id]??0});
        data.owned=data.owned.map(adapt);
        if(data.reveal)data.reveal=adapt(data.reveal);
        for(const b of data.bids)data.balance+=b.amount;
        if(data.bids.length)data.log.unshift({at:Date.now(),label:'Pujas antiguas devueltas',value:data.bids.reduce((sum:number,b:Bid)=>sum+b.amount,0)});
        data.bids=[]; data.won=[]; data.swapped=[]; data.edition=2;
      }
      // Convert v1/v2 wallets at read time. Commit persists the scale once.
      if(data.unit == null){
        data.balance *= legacyTick;
        for(const row of data.log) row.value *= legacyTick;
        for(const bid of data.bids) bid.amount *= legacyTick;
        for(const token of data.owned) if(token.ask) token.ask *= legacyTick;
        data.unit = unit;
      }
      if(data.owned.every((t:Token)=>cards[t.id]&&Number.isSafeInteger(t.serial))&&(!data.reveal||cards[data.reveal.id]))return data;
    }
  } catch {
    /* The catalogue stays accessible if browser storage is unavailable. */
  }
  return initial;
}
let snapshot = read();
const listeners = new Set<() => void>();
function publish(value: State) {
  snapshot = value;
  listeners.forEach((f) => f());
}
window.addEventListener('storage', (e) => {
  if (e.key === storageKey || !e.key) publish(read());
});
function subscribe(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}
export function useVault() {
  return useSyncExternalStore(subscribe, () => snapshot);
}
export function commit(a: Action) {
  const next = transact(read(), a);
  try {
    const raw=localStorage.getItem(storageKey);
    if(raw && JSON.parse(raw).unit!==unit && !localStorage.getItem(storageKey+'.backup')) localStorage.setItem(storageKey+'.backup',raw);
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    throw Error('No se pudo guardar la operación. Comprueba el almacenamiento local del navegador.');
  }
  publish(next);
  return next;
}
