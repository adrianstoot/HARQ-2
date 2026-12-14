import {useEffect, useState} from 'react';
import {ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Clock, Plus, Search} from 'lucide-react';
import {normalize} from '../archivo/catalogo';
import {CardArt, Ornament} from './Art';
import {auctionIds, cards, eth, eras, rarities, startingBid, trades, usd, useVault} from './vault';
import type {Show} from './Studio';

export const modes = ['Compra directa', 'Subastas', 'Intercambios', 'Mis cartas'];
const owners = [
  '7b…91A',
  '9E…62D',
  '2C…44F',
  '44…77E',
  '5F…8BD',
  '3D…19A',
  '88…D1B',
  '1C…22B',
  'F1…6B0',
  'AD…70B',
];
export function Market({mode, change, show}: {mode: number; change: (i: number) => void; show: Show}) {
  const wallet = useVault();
  const [query, search] = useState(''),
    [era, setEra] = useState(-1),
    [rarity, setRarity] = useState(-1);
  const [order, orderBy] = useState(0),
    [missing, onlyMissing] = useState(false),
    [page, setPage] = useState(0);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (mode !== 1 || wallet.bids.length === 0) return;
    const t = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(t);
  }, [mode, wallet.bids.length]);
  useEffect(() => setPage(0), [mode, query, era, rarity, order, missing]);
  function clear() {
    search('');
    setEra(-1);
    setRarity(-1);
    orderBy(0);
    onlyMissing(false);
    setPage(0);
  }
  const own = (id: number) => wallet.owned.find((c) => c.id === id);
  const ids =
    mode === 1
      ? auctionIds.filter((id) => !wallet.won.includes(id))
      : mode === 2
        ? trades.filter((id) => !wallet.swapped.includes(id))
        : cards.map((_, i) => i);
  const offers = (mode === 3 ? wallet.owned : ids.map((id) => ({id, serial: 0})))
    .map(({id, serial}) => {
      const t = mode === 3 ? wallet.owned.find((c) => c.serial === serial) : undefined;
      return {t, id, price: mode === 1 ? startingBid(id) : (t?.ask ?? cards[id].price), card: cards[id]};
    })
    .filter(
      ({card: c, id}) =>
        (era < 0 || c.era === era) &&
        (rarity < 0 || c.rarity === rarity) &&
        (mode === 3 || !missing || !own(id)) &&
        normalize([c.name, c.place, c.number, rarities[c.rarity]].join(' ')).includes(
          normalize(query.trim()),
        ),
    );
  if (order) offers.sort((a, b) => (a.price - b.price) * order);
  const pages = Math.ceil(offers.length / 4),
    active = Math.max(0, Math.min(pages - 1, page));
  const current = offers.slice(active * 4, active * 4 + 4);
  return (
    <section className="exchange">
      <Ornament/>
      <h1>{mode===3 ? 'Mis cartas' : 'Mercado NFT'}</h1>
      <div className="marketTabs">
        {modes.map((m, i) => (
          <button
            key={m} aria-label={m} title={m}
            className={i===3 ? 'metal inventoryKey' : 'metal'}
            aria-pressed={i === mode}
            onClick={() => {
              clear();
              change(i);
            }}
          >
            {i===3?<svg viewBox="0 0 28 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
              <path d="M7 6 1 8l5 14 4-1M21 6l6 2-5 14-4-1"/>
              <rect x="8" y="2" width="12" height="17" rx="1.4"/>
              <path d="m14 6 2.8 4.5L14 15l-2.8-4.5Z" fill="currentColor" stroke="none"/>
            </svg>:m}
          </button>
        ))}
        <button className="metal" onClick={() => show({type: 'inventory'})}>
          <Plus />
          Poner en venta
        </button>
      </div>
      <div className="filters">
        <label>
          <Search />
          <input
            placeholder="Buscar…"
            aria-label="Buscar en el mercado"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select aria-label="Época" value={era} onChange={(e) => setEra(+e.target.value)}>
          <option value="-1">Época</option>
          {eras.map((e, i) => cards.some(c=>c.era===i) && (
            <option value={i} key={e}>
              {e}
            </option>
          ))}
        </select>
        <select aria-label="Rareza" value={rarity} onChange={(e) => setRarity(+e.target.value)}>
          <option value="-1">Rareza</option>
          {rarities.map((e, i) => cards.some(c=>c.rarity===i) && (
            <option value={i} key={e}>
              {e}
            </option>
          ))}
        </select>
        <select aria-label="Precio" value={order} onChange={(e) => orderBy(+e.target.value)}>
          <option value="0">Precio</option>
          <option value="1">Menor precio</option>
          <option value="-1">Mayor precio</option>
        </select>
        {mode !== 3 && (
          <label className="check">
            <input type="checkbox" checked={missing} onChange={(e) => onlyMissing(e.target.checked)} />
            <Check />
            Solo faltantes
          </label>
        )}
      </div>
      {mode === 1 && (
        <p className="note">
          Al pujar, se reserva el saldo. La subasta de prueba termina a los 30 segundos y recibes la carta.
        </p>
      )}
      {mode === 2 && (
        <p className="note">
          Elige una propuesta y entrega una de tus cartas a cambio. Ambas cambian de propietario al confirmar.
        </p>
      )}
      <div key={mode+'-'+active} className="offers">
        {current.map(({card, t, id, price}) => {
          const bid = wallet.bids.find((b) => b.id === id);
          const caption = t
            ? t.ask
              ? 'Gestionar'
              : 'Vender'
            : mode === 1
              ? bid
                ? 'Pujando'
                : 'Pujar'
              : mode === 2
                ? 'Cambiar'
                : 'Comprar';
          return (
            <article className={t ? 'mine' : ''} key={t ? 'serial' + t.serial : 'design' + id}>
              <button
                className="seeCard"
                aria-label={'Ver ' + card.name + ' ' + rarities[card.rarity]}
                onClick={() => show({type: 'card', id, serial: t?.serial})}
              >
                <CardArt sleeve id={id} />
                
              </button>
              <h3>{card.name}</h3><small>{rarities[card.rarity]} · {t ? "Ejemplar "+t.serial : "#"+card.number}</small><div className="ask">
                {t ? (
                  <span className="badge">
                    {t.ask ? eth(t.ask) : mode === 3 ? 'N.º ' + t.serial : 'Tuya'}
                  </span>
                ) : (
                  <div>
                    {mode === 1 && bid ? (
                      <b>
                        <Clock />
                        {Math.max(0, Math.ceil((bid.ends - now) / 1000))} s
                      </b>
                    ) : mode === 2 ? (
                      <b>1 por 1</b>
                    ) : (
                      <>
                        <b>{eth(price)}</b> <small>({usd(price)})</small>
                      </>
                    )}
                    <small>0x{owners[id % 10]}</small>
                  </div>
                )}
                <button
                  disabled={mode === 1 && !!bid}
                  className="metal"
                  onClick={() =>
                    t
                      ? show({type: 'list', serial: t.serial})
                      : show({type: mode === 1 ? 'bid' : mode === 2 ? 'trade' : 'buy', id})
                  }
                >
                  {caption}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!offers.length && (
        <div className="noResults">
          <p>No hay cartas en esta selección.</p>
          <button
            className="metal"
            onClick={() => {
              clear();
              change(0);
            }}
          >
            Ver todas las ofertas <ArrowUpRight />
          </button>
        </div>
      )}
      {pages > 1 && (
        <nav className="pagination" aria-label="Páginas del mercado">
          <button aria-label="Página anterior" disabled={!active} onClick={() => setPage(active - 1)}>
            <ChevronLeft />
          </button>
          {Array.from({length: pages}, (_, i) => (
            <button key={i} aria-current={i === active} onClick={() => setPage(i)}>
              {i + 1}
            </button>
          ))}
          <button
            aria-label="Página siguiente"
            disabled={active === pages - 1}
            onClick={() => setPage(active + 1)}
          >
            <ChevronRight />
          </button>
          <small>{offers.length} ejemplares</small>
        </nav>
      )}
      {pages <= 1 && <button className="metal locker" onClick={()=>{clear();change(mode===3?0:3)}}>
        {mode===3?'Volver al mercado':'Mis cartas ('+wallet.owned.length+')'} <ArrowRight/>
      </button>}
    </section>
  );
}
