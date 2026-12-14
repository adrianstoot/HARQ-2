import {useEffect, useRef, useState, type ReactNode} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Columns2,
  Expand,
  Landmark, Mail, Store as StoreIcon,
  Search,
  Wallet,
  X,
  BookOpen,
} from 'lucide-react';
import Archive from '../archivo/Archive';
import {creditFor} from '../archivo/profiles';
import {masters} from './Architects';
import {Album} from './Album';
import {Market} from './Market';
import {Store, Reveal} from './Store';
import {CardArt, Film, Pin, Glint, Signature} from './Art';
import {
  walletId,
  cards,
  commit,
  eras,
  eth, usd,
  packs,
  quote,
  rarities,
  startingBid,
  unit,
  useVault,
  type Action,
} from './vault';
import {normalize, works} from '../archivo/catalogo';
import './studio.css';
import './opening.css';
import './transfer.css';
import './album.css';
import './showroom.css';

type Popup =
 | {type:'slip'; kind:'sell'|'buy'|'bid'|'trade'; id:number; value:number; serial?:number}
  | {type: 'wallet' | 'inventory' | 'locker' | 'reset' | 'search'}
  | {type: 'author' | 'buy' | 'bid' | 'trade' | 'card' | 'open'; id: number; serial?: number}
  | {type: 'pack'; id: number; qty: number}
  | {type: 'list'; serial: number};
export type Show = (popup: Popup | null) => void;
const navigation = [
  ['archivo', 'Obras'],
  ['nft', 'Colección NFT'],
  ['sobres', 'Tienda de sobres'],
  ['mercado', 'Mercado'],
];
const date = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function Overlay({
  editions,
  p,
  show,
  apply,
  visit,
  select,
}: {
  editions: boolean;
  p: Popup;
  show: Show;
  apply: (action: Action, after?: Popup, message?: string) => void;
  visit: (path: string) => void;
  select: (id: string) => void;
}) {
  const wallet = useVault();
  const dialog = useRef<HTMLDialogElement>(null);
  const [sum, setSum] = useState(
    p.type === 'list'
      ? String(cards[wallet.owned.find((t) => t.serial === p.serial)?.id ?? 0].price / unit)
      : p.type === 'bid'
        ? String(startingBid(p.id) / unit)
        : '',
  );
  const [zoom, zoomTo] = useState(false);
  const [flip, setFlip] = useState(false),
    [search, setSearch] = useState(''),
    [choice, choose] = useState(0);
  const [error, warn] = useState('');
  const amount = Number(sum.trim().replace(',', '.')) * unit;
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const close = () => show(null);
  const back = () => show({type: 'wallet'});
  const write = (a: Action, after?: Popup, msg?: string) => {
    try {
      if (!wallet.connected && a.kind !== 'reset' && a.kind !== 'connect') commit({kind: 'connect'});
      apply(a, after, msg);
    } catch (e) {
      warn((e as Error).message);
    }
  };
  const button = (name: string, action: () => void, disabled = false) => (
    <button className="metal sunny" disabled={disabled} onClick={action}>
      {name}
      <ArrowRight />
    </button>
  );
  const funding = (cost: number) => (
    <div className="funding">
      <span>
        Saldo de prueba <b>{eth(wallet.balance)}</b>
      </span>
      <span>
        Total <b>{p.type==="pack" && usd(cost)+" · "}{eth(cost)}</b>
      </span>
      {cost > wallet.balance ? (
        <button className="metal" onClick={() => write({kind: 'refill'}, p, 'Saldo añadido')}>
          Saldo insuficiente · Añadir 0,10 ETH
        </button>
      ) : (
        <span>
          Saldo restante <b>{eth(wallet.balance - cost)}</b>
        </span>
      )}
      {!wallet.connected && <small>Al confirmar, se conectará tu cartera de prueba.</small>}
    </div>
  );
  const priceField = (label: string) => (
    <label className="amount">
      {label}
      <input
        inputMode="decimal"
        value={sum}
        onChange={(e) => {
          setSum(e.target.value);
          warn('');
        }}
      />{' '}
      ETH
    </label>
  );
  const valid =
    Number.isFinite(amount) &&
    Math.abs(amount - Math.round(amount)) < 1e-6 &&
    amount >= unit / 10000 &&
    amount <= 10 * unit;
  function body(): ReactNode {
    switch (p.type) {
      case 'slip': return <div className={'receipt '+p.kind} role="status">
        <div className="stamp"><CardArt id={p.id}/><b><Check/></b></div>
        <h2>{{buy:'Compra completada',sell:'Venta completada',trade:'Intercambio completado',bid:'Puja registrada'}[p.kind]}</h2>
        <p>{cards[p.id].name} · {p.serial?'Ejemplar '+p.serial:'Saldo reservado · 30 s'}</p>
        <div className="total"><b className={p.value<0?'debit':''}>{p.value ? (p.value<0?'−':'+')+eth(Math.abs(p.value)):'1 por 1'}</b><span>Saldo · {eth(wallet.balance)}</span></div>
        {p.kind==='sell'||p.kind==='bid'?button('Ver movimientos',back):button('Ver colección',()=>visit('nft'))}
        <button className="quiet" onClick={close}>Continuar</button>
      </div>
      case 'wallet':
        return (
          <>
            <h2>Cartera de prueba</h2>
            <p>
              {walletId} · {wallet.connected ? 'Conectada' : 'Desconectada'} · Solo en este dispositivo
            </p>
            <div className="funds">
              <img src="assets/ediciones/caja.png" alt="Estuche de la colección" />
              <div>
                <small>Saldo simulado</small>
                <strong>{eth(wallet.balance)}</strong>
                {wallet.connected ? (
                  <button className="metal" onClick={() => write({kind: 'refill'}, p, 'Recarga completada')}>
                    Añadir 0,10 ETH
                  </button>
                ) : (
                  button('Conectar wallet', () => write({kind: 'connect'}, p, 'Cartera conectada'))
                )}
              </div>
            </div>
            <div className="rowActions">
              <button className="metal" onClick={() => show({type: 'locker'})}>
                Mis sobres ({wallet.sealed.reduce((a, b) => a + b, 0)})
              </button>
              <button className="metal" onClick={() => show({type: 'inventory'})}>
                Mis cartas ({wallet.owned.length})
              </button>
            </div>
            <h3>Movimientos</h3>
            <div className="ledger">
              {wallet.log.map((e, i) => (
                <div key={i}>
                  <span>
                    {e.label}
                    <small>{date.format(e.at)}</small>
                  </span>
                  <b>{e.value ? (e.value > 0 ? '+' : '') + eth(e.value) : '—'}</b>
                </div>
              ))}
            </div>
            <div className="rowActions">
              {wallet.connected && (
                <button onClick={() => write({kind: 'disconnect'}, undefined, 'Cartera desconectada')}>
                  Desconectar
                </button>
              )}
              <button onClick={() => show({type: 'reset'})}>Reiniciar demo</button>
            </div>
          </>
        );
      case 'reset':
        return (
          <>
            <h2>Reiniciar la prueba</h2>
            <p>
              Se eliminan las operaciones y cartas de esta partida local. Volverás a tener 0,18 ETH, seis
              ejemplares y un sobre de regalo.
            </p>
            <div className="rowActions">
              <button className="metal" onClick={back}>
                Cancelar
              </button>
              {button('Confirmar reinicio', () => write({kind: 'reset'}, undefined, 'Demo reiniciada'))}
            </div>
          </>
        );
      case 'locker':
        return (
          <>
            <h2>Mis sobres</h2>
            <p>Selecciona un sobre para descubrir una carta. Cada apertura entrega un solo ejemplar.</p>
            <div className="packetList">
              {packs.map((pack, i) => (
                <button key={i} disabled={!wallet.sealed[i]} onClick={() => show({type: 'open', id: i})}>
                  <Film id={i} />
                  <b>
                    {pack.name} × {wallet.sealed[i]}
                  </b>
                  <span>{wallet.sealed[i] ? 'Abrir sobre' : 'Sin sobres'}</span>
                </button>
              ))}
            </div>
            {button('Ir a la tienda', () => visit('sobres'))}
          </>
        );
      case 'pack':
      case 'open': {
        const pack = packs[p.id],
          buy = p.type === 'pack',
          qty = buy ? p.qty : 1;
        return (
          <>
            <h2>
              {buy ? 'Comprar' : 'Abrir'} sobre {pack.name.toLowerCase()}
            </h2>
            <div className="order">
              <div className="packPreview">
                <Film id={p.id} />
              </div>
              <div>
                <h3>
                  {qty > 1 ? qty + ' sobres' : 'Un sobre'} · {qty} NFT
                </h3>
                <p>
                  {pack.odds
                    .map((n, j) => (n ? n + '% ' + ['común', 'coleccionista'][j] : ''))
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {buy ? (
                  funding(pack.price * qty)
                ) : (
                  <p>
                    Tienes {wallet.sealed[p.id]} sin abrir. Puedes recibir cartas repetidas, cada una con su
                    propio número de ejemplar.
                  </p>
                )}
                {buy
                  ? button(
                      'Confirmar compra',
                      () =>
                        write({kind: 'pack', id: p.id, qty}, {type: 'open', id: p.id}, 'Compra completada'),
                      pack.price * qty > wallet.balance,
                    )
                  : button('Abrir sobre', () => write({kind: 'open', id: p.id}), !wallet.sealed[p.id])}
                {!buy && (
                  <button className="quiet" onClick={close}>
                    Guardar para después
                  </button>
                )}
              </div>
            </div>
          </>
        );
      }
      case 'inventory':
        return (
          <>
            <h2>Mis cartas</h2>
            <p>Elige un ejemplar para ponerlo en venta o revisar su anuncio.</p>
            <div className="tokenList">
              {wallet.owned.map((t) => (
                <button key={t.serial} onClick={() => show({type: 'list', serial: t.serial})}>
                  <CardArt id={t.id} />
                  <span>
                    {cards[t.id].name}
                    <small>
                      {rarities[cards[t.id].rarity]} · Ejemplar {t.serial}
                    </small>
                  </span>
                  <b>{t.ask ? eth(t.ask) : 'Vender'}</b>
                  <ArrowUpRight />
                </button>
              ))}
            </div>
            {!wallet.owned.length && button('Ver mercado', () => visit('mercado'))}
          </>
        );
      case 'list': {
        const t = wallet.owned.find((t) => t.serial === p.serial);
        if (!t) return <p>Este ejemplar ya no está en la cartera.</p>;
        const card = cards[t.id],
          offer = Math.min(t.ask ?? Infinity, quote(t.id));
        return (
          <>
            <h2>{t.ask ? 'Anuncio activo' : 'Poner en venta'}</h2>
            <div className="order">
              <Glint id={t.id} />
              <div>
                <h3>{card.name}</h3>
                <p>
                  {rarities[card.rarity]} · Ejemplar {t.serial}
                </p>
                {t.ask ? (
                  <>
                    <p>Precio publicado · {eth(t.ask)}</p>
                    <p>
                      Un coleccionista simulado ofrece <b>{eth(offer)}</b>. Al aceptar, se transfiere este
                      ejemplar y se abona el saldo.
                    </p>
                    {button('Aceptar oferta', () =>
                      write({kind: 'sell', serial: t.serial}, {type: 'wallet'}, 'Vendido · +' + eth(offer)),
                    )}
                    <button
                      className="quiet"
                      onClick={() =>
                        write({kind: 'withdraw', serial: t.serial}, {type: 'inventory'}, 'Anuncio retirado')
                      }
                    >
                      Retirar anuncio
                    </button>
                  </>
                ) : (
                  <>
                    <div className="instant">
                      <small>Venta directa · Recibirás {eth(offer)}</small>
                      <button className="metal" onClick={()=>write({kind:'sell',serial:t.serial})}>Vender ahora · {eth(offer)}</button>
                    </div>
                    {priceField('Precio de venta')}
                    <small>De 0,0001 a 10 ETH · Hasta siete decimales</small>
                    {button(
                      'Publicar anuncio',
                      () =>
                        write(
                          {kind: 'list', serial: t.serial, amount: Math.round(amount)},
                          p,
                          'Anuncio publicado',
                        ),
                      !valid,
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        );
      }
      case 'card':
      case 'buy':
      case 'bid':
      case 'trade': {
        const id = p.id,
          card = cards[id],
          t = wallet.owned.find((t) => t.serial === p.serial && t.id === id);
        const available = wallet.owned.filter((t) => !t.ask && t.id !== id);
        return (
          <>
            <h2>
              {
                {
                  card: 'Ficha de colección',
                  buy: 'Compra directa',
                  bid: 'Pujar en subasta',
                  trade: 'Intercambiar',
                }[p.type]
              }
            </h2>
            <div className="order">
              <div>
                <button
                  className="inspectCard"
                  aria-label={zoom ? 'Reducir carta' : 'Ampliar carta'}
                  aria-expanded={zoom}
                  onClick={() => zoomTo(!zoom)}
                >
                  {flip ? <CardArt id={id} reverse /> : <Glint id={id} />}
                  <Expand />
                </button>
                {(id === 1) && (
                  <button className="quiet" onClick={() => setFlip(!flip)}>
                    {flip ? 'Volver al anverso' : 'Ver ficha en inglés'}
                  </button>
                )}
              </div>
              <div>
                <h3>{card.name}</h3>
                <p>{card.place}</p>
                <p>
                  {eras[card.era]} · {rarities[card.rarity]} · #{card.number}
                </p>
                {p.type === 'card' && (
                  <>
                    <p>
                      Serie de prueba · Disponible en sobres
                    </p>
                    {t ? (
                      <>
                        <p>
                          Ejemplar {t.serial} · {wallet.owned.filter((a) => a.id === id).length} en tu
                          colección
                        </p>
                        {button(t.ask ? 'Gestionar venta' : 'Vender', () =>
                          show({type: 'list', serial: t.serial}),
                        )}
                      </>
                    ) : (
                      button('Comprar · ' + eth(card.price), () => show({type: 'buy', id}))
                    )}
                    {card.work && (
                      <button
                        className="quiet"
                        onClick={() => (card.work === 'panteon' ? visit('panteon') : select(card.work!))}
                      >
                        <BookOpen />
                        Abrir obra
                      </button>
                    )}
                  </>
                )}
                {p.type === 'buy' && (
                  <>
                    {funding(card.price)}
                    {button(
                      'Confirmar compra',
                      () => write({kind: 'buy', id}, {type: 'card', id}, 'Carta añadida al álbum'),
                      wallet.balance < card.price,
                    )}
                  </>
                )}
                {p.type === 'bid' && (
                  <>
                    {priceField('Tu puja')}
                    <p>
                      Mínimo {eth(startingBid(id))}. El saldo se reserva durante 30 segundos. En esta demo la
                      puja gana al cerrar.
                    </p>
                    {valid && funding(Math.round(amount))}
                    {button(
                      'Confirmar puja',
                      () =>
                        write({kind: 'bid', id, amount: Math.round(amount)}, undefined, 'Puja registrada'),
                      !valid || amount < startingBid(id) || wallet.balance < amount,
                    )}
                  </>
                )}
                {p.type === 'trade' && (
                  <>
                    <label>
                      Entregas
                      <select
                        aria-label="Carta para intercambiar"
                        value={choice}
                        onChange={(e) => choose(+e.target.value)}
                      >
                        <option value="0">Elegir carta</option>
                        {available.map((t) => (
                          <option key={t.serial} value={t.serial}>
                            {cards[t.id].name} · {rarities[cards[t.id].rarity]} · N.º {t.serial}
                          </option>
                        ))}
                      </select>
                    </label>
                    {!available.length && <p>No tienes ejemplares libres para este intercambio.</p>}
                    <p>Recibes {card.name}. El saldo se mantiene.</p>
                    {button(
                      'Confirmar intercambio',
                      () =>
                        write(
                          {kind: 'trade', id, serial: choice},
                          {type: 'card', id},
                          'Intercambio completado',
                        ),
                      !choice,
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        );
      }
      case 'author': {
        const a = masters[p.id];
        return (
          <div className="authorBio">
            <Pin index={p.id} />
            <h2>{a[0]}</h2>
            <p>
              {a[1]} · {a[2]}
            </p>
            <h3>{a[4]}</h3>
          </div>
        );
      }
      case 'search': {
        const profiles = works.flatMap(w=>creditFor(w).names.map(name=>({
          name, kind:'Arquitectura · '+w.titleShort, go:()=>select(w.id)
        })));
        const items = [
          ...(editions ? navigation : [['comparar','Comparar obras']]).map(([path, name]) => ({name, kind: 'Sección', go: () => visit(path)})),
          ...works.map((w) => ({name: w.titleShort, kind: 'Obra', go: () => select(w.id)})),
          ...profiles,
          ...masters.flatMap(([name], id) => profiles.some(p=>p.name===name) ? [] :
            [{name, kind: 'Arquitecto', go: () => show({type: 'author', id})}]),
          ...(editions ? cards : []).map((c, id) => ({
            name: c.name + ' · ' + rarities[c.rarity],
            kind: 'NFT',
            go: () => show({type: 'card', id}),
          })),
        ].filter((i) => normalize(i.name + ' ' + i.kind).includes(normalize(search.trim())));
        return (
          <>
            <h2>Buscar en HARQ</h2>
            <input
              autoFocus
              type="search"
              aria-label="Buscar en HARQ"
              placeholder={editions?'Obra, arquitecto o carta':'Obra o arquitecto'}
              value={search}
              onKeyDown={(e) => {
                if (e.key === 'Enter') items[0]?.go();
              }}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="tokenList">
              {items.map((i, j) => (
                <button key={j} onClick={i.go}>
                  <span>{i.name}</span>
                  <small>{i.kind}</small>
                  <ArrowUpRight />
                </button>
              ))}
            </div>
            {!items.length && <p>Sin resultados</p>}
          </>
        );
      }
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        if (zoom) {
          e.preventDefault();
          zoomTo(false);
        } else close();
      }}
      className={'folio pop-' + p.type + (zoom ? ' magnified' : '')}
      aria-label="HARQ · Detalle"
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <button className="close" aria-label="Cerrar" onClick={close}>
          <X />
        </button>
        <span className="folioLabel">
          HARQ &nbsp; / &nbsp;{' '}
          {p.type === 'author'
            ? 'Arquitectos'
            : p.type === 'search'
              ? 'Archivo histórico'
              : 'NFT · Simulación local'}
        </span>
        {body()}
        {error && <p role="alert">{error}</p>}
      </div>
    </dialog>
  );
}

export default function Studio({
  route,
  open,
  choose,
  index,
}: {
  route: string;
  open: (path: string) => void;
  choose: (i: number) => void;
  index: number;
}) {
  const vault = useVault();
  const [revision,resetView]=useState(0);
  const [popup, show] = useState<Popup | null>(null),
    [mode, change] = useState(0);
  const [message, tell] = useState(''),
    [pack, packId] = useState(-1);
  const [arrival, mark] = useState<number>();
  function visit(path: string) {
    show(null);
    if(path==="archivo"&&route===path)resetView(n=>n+1);
    open(path);
  }
  function select(id: string) {
    const idx = works.findIndex((w) => w.id === id);
    if (idx >= 0) {
      choose(idx);
      visit('archivo');
    }
  }
  useEffect(() => {
    show(null);
    change(0);
  }, [route]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => tell(''), 2500);
    return () => clearTimeout(t);
  }, [message]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (popup || vault.reveal || document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement) return;
      if (e.key === '/') {
        e.preventDefault();
        show({type: 'search'});
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [route, popup, vault.reveal]);
  useEffect(() => {
    if (!vault.bids.length) return;
    const t = setTimeout(
      () => {
        try {
          const next = commit({kind: 'settle'});
          const prize = next.owned[next.owned.length - 1];
          if (prize && next.won.length > vault.won.length) {
            mark(prize.serial);

            tell('Subasta ganada · Carta añadida a la colección');
          }
        } catch (e) {
          tell((e as Error).message);
        }
      },
      Math.max(0, Math.min(...vault.bids.map((b) => b.ends)) - Date.now()) + 15,
    );
    return () => clearTimeout(t);
  }, [vault.bids, vault.won.length]);
  function apply(action: Action, after?: Popup, msg?: string) {
    const sold=action.kind==='sell'?vault.owned.find(t=>t.serial===action.serial):null;
    const next = commit(action);
    if (action.kind === 'reset') {
      mark(undefined);

    }
    if (action.kind === 'open' && next.reveal) {
      packId(action.id);

    }
    if (action.kind === 'buy' || action.kind === 'trade') {

      mark(next.next - 1);
    }
    if(action.kind==='sell'&&sold){
      show({type:'slip',kind:'sell',id:sold.id,value:next.log[0].value,serial:sold.serial});
      return;
    }
    if(action.kind==='buy'||action.kind==='trade'||action.kind==='bid'){
      show({type:'slip',kind:action.kind,id:action.id,value:next.log[0].value,serial:action.kind==='bid'?undefined:next.next-1});
      return;
    }
    show(after ?? null);
    tell(msg ?? '');
  }
  const market = route === 'mercado';
  const album = route === 'nft';
  const editions = market || album || route==='sobres';
  const page = market ? (
      <Market show={show} mode={mode} change={change} />
    ) : route === 'sobres' ? (
      <Store show={show} />
    ) : route === 'nft' ? (
      <Album
        key={vault.reveal ? 'opening' : arrival}
        show={show}
        market={()=>visit('mercado')}
        arrival={vault.reveal ? undefined : arrival}
      />
    ) : (
      <Archive index={index} choose={choose} open={open} search={()=>show({type:'search'})} />
    );
  return (
    <div className={'studio page-' + route}>
      {editions && <header className="editionNav">
        <nav aria-label="Secciones de HARQ">
          <button aria-label="Volver a la portada" title="Inicio" onClick={()=>visit('inicio')}><Signature/></button>
          {navigation.map(([path,name],i)=>{
            const Icon = [Landmark,BookOpen,Mail,StoreIcon][i];
            return <button key={path} aria-current={route===path?'page':undefined} title={name}
              aria-label={name} onClick={()=>visit(path)}><Icon/><span>{name}</span></button>
          })}
        </nav>
        <div>
          <button className="walletBtn" title="Cartera de prueba" aria-label={'Cartera · '+eth(vault.balance)} onClick={()=>show({type:'wallet'})}>
            <Wallet/><span>{vault.connected?eth(vault.balance):'Cartera'} · Demo</span>
          </button>
          <button aria-label="Comparar" title="Comparar obras" onClick={()=>visit('comparar')}><Columns2/></button>
          <button aria-label="Buscar" title="Buscar" onClick={()=>show({type:'search'})}><Search/></button>
        </div>
      </header>}
      <div className="folioMain" key={route+revision}>
        {page}
      </div>
      {popup && (!editions || !vault.reveal) && (
        <Overlay
          editions={editions}
          key={popup.type + ('id' in popup ? popup.id : '')}
          p={popup}
          apply={apply}
          show={show}
          visit={visit}
          select={select}
        />
      )}
      {editions && vault.reveal && (
        <Reveal
          token={vault.reveal}
          pack={pack}
          done={(album) => {
            mark(vault.reveal?.serial);
            commit({kind: 'dismiss'});
            packId(-1);
            if (album) visit('nft');
            else show({type: 'locker'});
          }}
        />
      )}
      {message && !popup && !vault.reveal && (
        <div className="notify" role="status">
          <Check />
          {message}
        </div>
      )}
    </div>
  );
}
