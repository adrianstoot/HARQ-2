import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {ArrowUpRight, ArrowRight, Minus, Plus} from 'lucide-react';
import {Film, Glint, Ornament} from './Art';
import {Meter} from './Album';
import {packs, cards, eth, usd, rarities, colors, useVault, type Token} from './vault';
import type {Show} from './Studio';

export function Store({show}: {show: Show}) {
  const [qty, set] = useState([1, 1, 1]);
  const vault = useVault();
  const count = vault.sealed.reduce((a, b) => a + b, 0);
  function adjust(i: number, n: number) {
    set((q) => q.map((v, j) => (i === j ? Math.max(1, Math.min(v + n, vault.stock[i], 10)) : v)));
  }
  return (
    <section className="store">
      <Ornament />
      <h1>Tienda de sobres NFT</h1>
      <h2>Colección de cartas de arquitectura histórica &amp; moderna</h2>
      <p>Un NFT por sobre · Cuatro diseños disponibles · Saldo de prueba</p>
      <div className="shopGrid">
        {packs.map((pack, i) => (
          <article key={pack.name}>
            {i === 1 && <b className="popular">Más popular</b>}
            <h3>Sobre {pack.name}</h3>
            <button
              className="boxArt"
              aria-label={'Ver sobre ' + pack.name}
              onClick={() => show({type: 'pack', id: i, qty: qty[i]})}
            >
              <i className="plinth" />
              {i === 1 && <span className="packAura" aria-hidden="true">
                {Array.from({length: 66}, (_, j) => <i key={j} style={{
                  left: (j * 47 % 101) + '%', bottom: (j * 17 % 36) + '%',
                  animationDelay: -(j * .83) + 's', animationDuration: (4 + j % 6) + 's',
                  '--drift': (Math.sin(j)*2) + 'em'
                } as CSSProperties}/>)}
              </span>}
              <Film id={i}/>
            </button>
            <strong>1 carta por sobre</strong>
            <small>
              {pack.odds
                .map((n, j) => (n > 0 ? n + '% ' + ['Común', 'Coleccionista'][j] : ''))
                .filter(Boolean)
                .join(' · ')}
            </small>
            <div className="stock">
              <Meter count={vault.stock[i]} total={pack.limit} />
              {vault.stock[i]} / {pack.limit} disponibles
            </div>
            <div className="price">
              <b>{usd(pack.price * qty[i])}</b> / {eth(pack.price * qty[i])}
            </div>
            <div className="sale">
              <div className="counter">
                <button
                  disabled={qty[i] <= 1}
                  aria-label={'Quitar sobre ' + pack.name}
                  onClick={() => adjust(i, -1)}
                >
                  <Minus />
                </button>
                {qty[i]}
                <button
                  disabled={qty[i] >= Math.min(10, vault.stock[i])}
                  aria-label={'Añadir sobre ' + pack.name}
                  onClick={() => adjust(i, 1)}
                >
                  <Plus />
                </button>
              </div>
              <button
                className={'metal ' + (i === 1 ? 'sunny' : '')}
                disabled={vault.stock[i] < qty[i]}
                onClick={() => show({type: 'pack', id: i, qty: qty[i]})}
              >
                {vault.stock[i] === 0 ? 'Agotado' : qty[i] > 1 ? 'Comprar sobres' : 'Comprar sobre'}
                {i === 1 ? <ArrowRight /> : <ArrowUpRight />}
              </button>
            </div>
          </article>
        ))}
      </div>
      <button className="metal locker" onClick={() => show({type: 'locker'})}>
        Mis sobres ({count}){count > 0 ? ' · Abrir sobre' : ''}
        <ArrowRight />
      </button>
    </section>
  );
}

export function Reveal({token, pack, done}: {token: Token; pack: number; done: (album: boolean) => void}) {
  const [end, setEnd] = useState(pack < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root = useRef<HTMLDialogElement>(null);
  const card = cards[token.id];
  useEffect(() => {
    const dialog = root.current!;
    dialog.showModal();
    const t = setTimeout(() => setEnd(true), 4400);
    return () => {
      clearTimeout(t);
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={root}
      aria-label="Apertura del sobre"
      className={'unseal ' + (end ? 'finished' : '')}
      style={{'--rarity': colors[card.rarity]} as CSSProperties}
      onCancel={(e) => {
        e.preventDefault();
        end ? done(false) : setEnd(true);
      }}
    >
      <div className="rays" />
      {Array.from({length: 62}, (_, i) => {
        const a = i * 2.39996,
          d = 17 + ((i * 17) % 44);
        return (
          <i
            key={i}
            className="mote"
            style={
              {
                '--x': Math.cos(a) * d + 'vmin',
                '--y': Math.sin(a) * d + 'vmin',
                '--delay': (i % 11) * 0.047 + 's',
                '--spin': (i % 2 ? 1 : -1) * d * 10 + 'deg',
              } as CSSProperties
            }
          />
        );
      })}
      <div className="theatre">
        <div className="prize">
          <div className="reverse">
            <Ornament />
            <strong>HARQ</strong>
            <small>Archivo histórico</small>
          </div>
          <div className="obverse">
            <Glint id={token.id} />
          </div>
        </div>
        {!end && (
          <div className="wrapper">
            <div className="rip topRip">
              <Film id={pack} />
            </div>
            <div className="rip bottomRip">
              <Film id={pack} />
            </div>
            <i className="spark" />
            <span className="seam" aria-hidden="true">
              {Array.from({length:34},(_,i)=><i key={i} style={{
                left: (i * 3) + '%', animationDelay: (1.02+i*.015) + 's',
                '--drift': (Math.sin(i)*3)+'em','--rise': -(2+i*19%9)+'em'
              } as CSSProperties}/>)}
            </span>
          </div>
        )}
      </div>
      <div className="winText" aria-live="polite">
        <small>
          {rarities[card.rarity]} · #{card.number} · Ejemplar {token.serial}
        </small>
        <h2>{card.name}</h2>
        <p>Se ha añadido 1 NFT a tu colección.</p>
        <div>
          <button className="metal" disabled={!end} onClick={() => done(false)}>
            Mis sobres
          </button>
          <button className="metal sunny" disabled={!end} onClick={() => done(true)}>
            Ver colección <ArrowRight />
          </button>
        </div>
      </div>
      {!end && (
        <button className="skip" onClick={() => setEnd(true)}>
          Saltar animación <ArrowRight />
        </button>
      )}
    </dialog>
  );
}
