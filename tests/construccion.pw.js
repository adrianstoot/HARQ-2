async page=>{
 const ctx=await page.context().browser().newContext({viewport:{width:1340,height:754}});
 const p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(11000);p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.status()>=400) errors.push(r.url())});
 p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,200))});
 const go=n=>p.getByRole("button",{name:n,exact:true}).click(),$=s=>p.locator(s),wait=ms=>p.waitForTimeout(ms),
 shot=async n=>{await wait(1560);await p.screenshot({path:"output/playwright/"+n+".png"})},
 size=(width,height)=>p.setViewportSize({width,height}), assert=(ok,m)=>{if(!ok)throw new Error(m)};
 const canvas=$('canvas[data-studio-ready=true]');
 const stats=()=>canvas.evaluate(c=>({id:c.dataset.operation,p:c.dataset.progress,...JSON.parse(c.dataset.render)}));
 try {
  await p.goto("http://localhost:5179/#archivo");
  await $(".epochs button[aria-current=true]").waitFor();
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("ArrowLeft");
  await go("Fuste de granito");await go("Ver detalle en 3D");
  await canvas.waitFor({timeout:60000});await $(".caption").waitFor();await wait(1200);
  await go("Volver");await go("Construcción");
  await go("Pausar");const a=await stats();await wait(540);assert((await stats()).p===a.p,"Failed to pause");
  await $(".stage").nth(2).click();await shot("wheelNew");
  await go("Ver de cerca");await shot("craneNew");
  await $(".workClock select").selectOption("4");await go("Reanudar");
  await p.waitForFunction(()=>document.querySelector("canvas")?.dataset.operation==="3");await go("Pausar");
  const seek=async t=>{await p.getByLabel("Tiempo de construcción").fill(String(t));await wait(90)};
  await seek(43);await shot("formNew");await go("Ver de cerca");await shot("moldNew");
  await seek(60);await shot("concreteNew");const one=await stats();await seek(53);await wait(600);await seek(60);await wait(1400);const two=await stats();
  assert(one.p===two.p&&one.id===two.id&&one.triangles===two.triangles,"Scrub inconsistent "+JSON.stringify([one,two]));
  await size(390,844);await shot("workMobile");await size(1340,754);
  await seek(69);await shot("strikeNew");await seek(92);await go("Reanudar");await $("button:has-text('Repetir')").waitFor();
  await go("Repetir");await wait(270);assert((await stats()).id==="0","Failed to restart");await go("3D");
  await shot("orbitReturn");assert((await stats()).id===undefined,"work still visible");
  await go("Recorrer");await wait(2500);await p.keyboard.down("w");await wait(550);await p.keyboard.up("w");
  await shot("walkNew");await p.keyboard.press("Escape");await wait(1800);await go("Planos");await shot("sectionNew");
  await go("3D");await shot("endNew");assert(errors.length===0,errors.join(", "));
  return {ok:true,one,two,errors}
 } finally {await ctx.close()}
}
