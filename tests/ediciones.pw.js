async (page) => {
  const ctx = await page
    .context()
    .browser()
    .newContext({viewport: {width: 1340, height: 754}});
  const p = await ctx.newPage();
  const errors = [];
  p.setDefaultTimeout(9500);
  p.on('pageerror', (err) => errors.push(err.message));
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const $ = (s) => p.locator(s);
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('harq.ediciones.demo.v1')));
  const seed = async (data) => {
    await p.evaluate(w=>localStorage.setItem('harq.ediciones.demo.v1', JSON.stringify(w)),data);
    await p.reload();
    await $('.editionNav').waitFor();
  };
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  const go = (name) => p.getByRole('button', {name, exact: true}).click();
  const confirm = () => $('.folio .sunny').click();
  const close = () => $('.folio .close').click();
  try {
    await p.goto('http://localhost:5179/');
    await go('Entrar');
    await $('.signature').click();
    await $('.profileSheet').waitFor();
    await go('Cerrar');
    check(await $('.folioHead').count()===0,'archive menu');
    await go('Buscar en el archivo');
    await $('.pop-search input').fill('NFT');
    check(await $('.pop-search .tokenList button').count()===0,'NFT shortcut in archive search');
    await close();
    await go('Volver a la portada');
    await go('NFT');
    await $('.sockets').first().waitFor();
    check((await $('.sockets .cardArt').count())===6,'duplicate sleeves');
    check(await $('.current .socket').count()===12 && await $('.current .empty .houseMark').count()===6,'twelve positions');
    check(await $('.bookmarks button').count()===10,'all eras');
    check(await $('.current .sockets').evaluateAll(grids=>grids.every(g=>{
      const slots=[...g.querySelectorAll('.socket')].map(e=>e.getBoundingClientRect());
      return slots.length===6 && slots.every((s,i)=>Math.abs(s.width-slots[0].width)<.5
        && Math.abs(s.height-slots[0].height)<.5 && Math.abs(s.x-slots[i%3].x)<.1 && Math.abs(s.y-slots[i<3?0:3].y)<.1);
    })),'3 by 2, same print format');
    await go('Ver Farnsworth House Común · Ejemplar 5');
    await go('Ver ficha en inglés');
    await go('Ampliar carta');
    await p.keyboard.press('Escape');
    await $('.pop-card:not(.magnified)').waitFor();
    await close();
    check(await $('.bookActions, .folioHead [aria-label="Comparar"]').count()===0,'removed controls');
    await $('.bookmarks button').nth(2).click();
    check(await $('.current .empty').count()===12,'empty era');
    await $('.bookmarks button').nth(1).click();
    check(await $('.sockets .cardArt').count()===2,'era filter');
    await $('.albumIndex nav button').first().click();
    await $('.walletBtn').click();
    await confirm();
    check((await state()).connected, 'connection');
    await close();
    await go('Tienda de sobres');
    await $('.store').waitFor();
    check((await $('.price b').allTextContents()).join('|')==='2,99 USD|4,99 USD|7,99 USD','store prices');
    await go('Añadir sobre Raro');
    check(await $('.price b').nth(1).textContent()==='9,98 USD','quantity');
    await $('.shopGrid article').nth(1).locator('.sale .metal').click();
    check((await $('.funding').innerText()).includes('9,98 USD'),'confirmation');
    await confirm();
    await $('.pop-open').waitFor();
    let w = await state();
    check(w.balance === 1761908 && w.sealed[1] === 2, 'payment');
    await confirm();
    await $('.unseal').waitFor();
    await $('.finished').waitFor();
    w = await state();
    check(w.owned.length === 7 && w.sealed[1] === 1 && [0,1,2,3].includes(w.reveal.id), 'one prize');
    await go('Ver colección');
    await $('.albumView .arrival').waitFor();
    check((await $('.sockets button[aria-label^=Ver]').count()) > 0, 'book empty');
    await go('Tienda de sobres');
    await $('.locker').click();
    await $('.packetList button').first().click();
    await confirm();
    await $('.unseal').waitFor();
    await p.reload();
    await $('.finished').waitFor();
    w = await state();
    check(w.sealed[0] === 0 && w.owned.length === 8, 'reload');
    await go('Mis sobres');
    await $('.packetList button').nth(1).click();
    await confirm();
    await $('.skip').click();
    await go('Ver colección');
    await go('Tienda de sobres');
    const paid=await state();
    await seed({...paid,balance:10000});
    for (let i = 0; i < 9; i++) await go('Añadir sobre Legendario');
    await $('.shopGrid article').last().locator('.sale .metal').click();
    check((await $('.folio .sunny').isDisabled()) && (await state()).balance === 10000, 'overdraft');
    await close();
    await seed(paid);
    await go('Mercado');
    await p.getByLabel('Buscar en el mercado').fill('Itzá');
    check((await $('.offers article').count()) === 1, 'search');
    await $('.filters select').nth(0).selectOption('7');
    await $('.noResults').waitFor();
    await go('Compra directa');
    await $('.filters select').nth(1).selectOption('0');
    await $('.filters select').nth(2).selectOption('-1');
    check((await $('.offers .seeCard').first().getAttribute('aria-label')).includes('Villa Savoye'),'price order');
    await $('.check').click();await $('.noResults').waitFor();
    await go('Compra directa');
    const buy=async()=>{await $('.offers .ask .metal').nth(1).click();await confirm();await $('.pop-slip .receipt.buy').waitFor()};
    await buy();
    check(await $('.receipt .cardArt').evaluate(el=>getComputedStyle(el).animationName==='gain'),'no animation');
    await close();await buy();await go('Ver colección');await $('.albumView .arrival').waitFor();
    w=await state();
    check(w.owned.length===11 && w.balance===1461908 && w.owned[10].serial!==w.owned[9].serial,'buy duplicate');
    check(await $('.current .empty').count()===1,'eleven filled positions');
    await $('.arrival').click();await go('Vender');await $('.instant button').click();
    await $('.receipt.sell').waitFor();
    w=await state();check(w.owned.length===10&&w.balance===1590908&&!w.owned.some(c=>c.serial===11),'instant sale');
    await close();await p.reload();await go('Mercado');await go('Mis cartas');
    await $('.pagination button').nth(3).click();await $('.offers .ask .metal').last().click();
    await $('.amount input').fill('0,02');await confirm();await go('Retirar anuncio');
    await $('.tokenList button').last().click();await confirm();await go('Aceptar oferta');await $('.receipt.sell').waitFor();
    w = await state();
    check(w.owned.length === 9 && w.balance === 1719908, 'sell');
    await close();
    await go('Subastas');
    await $('.offers .ask .metal').nth(1).click();
    await confirm();await close();
    w = await state();
    check(w.bids.length === 1 && w.balance === 1629908, 'bid');
    await go('Intercambios');
    await $('.offers .ask .metal').first().click();
    await $('.order select').selectOption({index: 1});
    await confirm();
    await $('.receipt.trade').waitFor();
    await close();
    w = await state();
    check(w.owned.length === 9 && w.swapped.length === 1 && w.balance === 1629908, 'trade');
    await go('Mis cartas');
    await p.waitForFunction(
      () => JSON.parse(localStorage.getItem('harq.ediciones.demo.v1')).won.length === 1,
      null,
      {timeout: 35000},
    );
    w = await state();
    check(w.owned.length === 10 && w.bids.length === 0 && w.balance === 1629908, 'settlement');
    await $('.walletBtn').click();
    await go('Reiniciar demo');
    await go('Confirmar reinicio');
    w = await state();
    check(w.balance === 1800000 && w.owned.length === 6 && w.sealed[0] === 1, 'reset');
    await go('Colección NFT');
    const many=Array.from({length:14},(_,i)=>({serial:i+1,id:i%4}));
    await seed({...w,owned:many,next:15});
    await $('.turn.next').click();
    await $('.outgoing').waitFor({state:'detached'});
    check(await $('.current .empty').count()===10,'last two cards');
    await $('.turn.back').click();
    await $('.outgoing').waitFor({state:'detached'});
    check(await $('.current .socket .portrait').count()===12,'full spread');
    check(errors.length === 0, errors.join(', '));
    return 'PASS · portada, álbum, cartera, sobres, premio único, recarga de página, mercado, compra, retirada, venta, subasta, intercambio y reinicio';
  } finally {
    await ctx.close();
  }
}
