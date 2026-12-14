async page=>{
  const ctx=await page.context().browser().newContext({viewport:{width:1660,height:810}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(7500);
  p.on("pageerror",e=>errors.push(e.message));
  p.on("response",r=>{if(r.status()>=400) errors.push(r.url())});
  const go=name=>p.getByRole('button',{name,exact:true}).click();
  const $=s=>p.locator(s);
  const check=(v,m)=>{if(!v) throw new Error(m)};
  const shot=async n=>{await p.waitForTimeout(650);await p.screenshot({path:'output/playwright/'+n+'.png'})};
  try{
    await p.goto('http://localhost:5179/#archivo');
    await $('.isModel img').waitFor();
    await p.evaluate(()=>document.fonts.ready);
    await shot('archivo-HARQ');
    check(await $('.epochs button').count()===8,'Épocas');
    check(await p.getByRole('button',{name:'Arquitectos',exact:true}).count()===0,'Clasificador independiente');
    await $('.signature').click();
    check(await $('.profileSheet').getByText('Apolodoro de Damasco').isVisible(),'Perfil');
    await shot('autor-HARQ');
    await p.keyboard.press('Escape');
    await go('Roma');
    await shot('epocas-HARQ');
    await go('Renacimiento');
    check(await $('.workList button').count()===4,'Cambiar de época');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    await p.getByRole('heading',{name:'Tempietto'}).waitFor();
    await shot('plano-HARQ');
    await go('Índice');
    check(await $('.workList button').count()===25,'Índice');
    await $('.workList button').nth(18).click();
    await $('.signature').click();
    await shot('paxton-HARQ');
    await go('Cerrar');
    await go('Buscar en el archivo');
    await p.getByRole('searchbox').fill('apolodoro');
    await p.keyboard.press('Enter');
    await $('.isModel').waitFor();
    await p.setViewportSize({width:390,height:844});
    await shot('movil-HARQ');
    await go('Obra anterior');
    await p.keyboard.press('ArrowRight');
    await $('.isModel').waitFor();
    await p.emulateMedia({reducedMotion:'reduce'});
    for (let i=0;i<25;i++){
      await $('.signature').click();
      await $('.profileSheet').waitFor();
      await p.evaluate(async()=>Promise.all(Array.from(document.querySelectorAll('.profileSheet img,.modelArt img'),img=>img.decode())));
      const inFrame=await p.evaluate(()=>{
        const d=document.querySelector('.profileSheet');
        return d.scrollWidth<=d.clientWidth+1;
      });
      if(!inFrame)errors.push('Desbordamiento en el perfil de '+await $('h1').textContent());
      await p.keyboard.press('Escape');
      await p.keyboard.press('ArrowRight');
    }
    await $('.isModel').waitFor();
    await go('Fuste de granito');
    await go('Ver detalle en 3D');
    await p.waitForURL('**/#panteon/punto/0');
    await $('canvas[data-studio-ready=true]').waitFor({timeout:60000});
    check(errors.length===0,errors.join(', '));
    return 'PASS · 25 fichas, autoría, índice, épocas, teclado, búsqueda, acceso al 3D y móvil';
  }finally{await ctx.close()}
}
