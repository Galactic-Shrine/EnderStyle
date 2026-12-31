import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('media ratios, object fit, gallery and local images adapt to mobile',async()=>{const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url.replace('index.html','media.html'));const ratios=p.locator('[data-doc-preview="media-ratios"] .es-media');for(const [i,ratio] of [16/9,4/3,1].entries()){const e=ratios.nth(i),b=await e.boundingBox();assert.ok(Math.abs(b.width/b.height-ratio)<.03,`${i} ${b.width}/${b.height}`);assert.equal(await e.locator('img').evaluate(async el=>{await el.decode();return getComputedStyle(el).objectFit;}),i===0?'cover':'contain');}for(const width of [768,390,320]){await p.setViewportSize({width,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok((await p.locator('[data-doc-preview="media-gallery"]').boundingBox()).width<=width);}}finally{await p.close();}});
test('manual carousel has finite boundaries, polite status, keyboard and stable focus',async()=>{const p=await f.browser.newPage({viewport:{width:390,height:900}});try{await p.goto(f.url.replace('index.html','media.html'));const c=p.locator('#carousel-one'),slides=c.locator('[data-es-carousel-slide]'),prev=c.getByRole('button',{name:'Précédent'}),next=c.getByRole('button',{name:'Suivant'});assert.equal(await slides.filter({visible:true}).count(),1);assert.equal(await prev.getAttribute('aria-disabled'),'true');await next.click();assert.equal(await c.getByRole('status').textContent(),'2 sur 3 — Aube');assert.equal(await next.evaluate(e=>document.activeElement===e),true);await next.press('End');assert.equal(await next.getAttribute('aria-disabled'),'true');assert.equal(await c.getByRole('status').textContent(),'3 sur 3 — Horizon marin');await next.press('Home');assert.equal(await c.getByRole('status').textContent(),'1 sur 3 — Crépuscule');await c.getByRole('button',{name:'Afficher Aube'}).click();assert.equal(await c.getByRole('button',{name:'Afficher Aube'}).getAttribute('aria-current'),'true');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}});
test('loop carousel cycles independently, no autoplay, and disposable API restores markup',async()=>{const p=await f.browser.newPage({viewport:{width:1440,height:950},reducedMotion:'reduce'});try{await p.goto(f.url.replace('index.html','media.html'));const c=p.locator('#carousel-two');await c.getByRole('button',{name:'Précédent'}).click();assert.equal(await c.getByRole('status').textContent(),'3 sur 3 — Horizon marin');await c.getByRole('button',{name:'Suivant'}).click();assert.equal(await c.getByRole('status').textContent(),'1 sur 3 — Crépuscule');assert.equal(await p.locator('#carousel-one [aria-current=true]').textContent(),'1');assert.equal(await p.evaluate(()=>{const root=document.querySelector('#carousel-two');const a=EnderStyle.carousel.init(root);if(a!==EnderStyle.carousel.init(root))return false;a();return root.querySelectorAll('[data-es-carousel-slide]:not([hidden])').length===3&&root.querySelector('[data-es-carousel-controls]').hidden&&!root.hasAttribute('data-es-carousel-ready');}),true);}finally{await p.close();}});
test('no-JS carousel exposes every figure and hides inapplicable controls',async()=>{const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:900}});try{await p.goto(f.url.replace('index.html','media.html'));for(const id of ['carousel-one','carousel-two','carousel-three','carousel-sides','carousel-bottom','carousel-thumbs','carousel-dots','carousel-story','carousel-config']){const c=p.locator('#'+id);assert.equal(await c.locator('[data-es-carousel-slide]:visible').count(),3);assert.equal(await c.locator('[data-es-carousel-controls]').isVisible(),false);}assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}});

test('overlay carousel keeps every control inside the image in LTR and RTL',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950},reducedMotion:'reduce'});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  for(const width of [1440,768,390,320]){
   await p.setViewportSize({width,height:900});
   for(const direction of ['ltr','rtl']){
    for(const id of ['carousel-sides','carousel-bottom']){
     const c=p.locator('#'+id);await c.evaluate((el,dir)=>el.dir=dir,direction);await c.scrollIntoViewIfNeeded();
     const bounds=await c.evaluate(el=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,mid:(r.top+r.bottom)/2,center:(r.left+r.right)/2};};
      const controls=[...el.querySelectorAll('[data-es-carousel-controls] button')];
      return {image:rect(el.querySelector('[data-es-carousel-slide]:not([hidden]) .es-media')),captionBox:rect(el.querySelector('[data-es-carousel-status]')),buttons:controls.map(rect),arrow:getComputedStyle(controls[0].querySelector('svg')).transform,caption:getComputedStyle(el.querySelector('[data-es-carousel-slide]:not([hidden]) figcaption')).display};
     });
     const {image,buttons,arrow,caption,captionBox}=bounds; assert.ok(captionBox.left>=image.left&&captionBox.right<=image.right&&captionBox.top>=image.top&&captionBox.bottom<=image.bottom); if(id==='carousel-bottom') assert.ok(captionBox.bottom<=Math.min(...buttons.map(b=>b.top)),JSON.stringify(bounds));
     assert.equal(caption,'none');
     for(const b of buttons){assert.ok(b.left>=image.left-.5&&b.right<=image.right+.5&&b.top>=image.top-.5&&b.bottom<=image.bottom+.5,JSON.stringify({width,direction,id,image,b}));assert.ok(b.width>=24&&b.height>=24);}
     assert.equal(direction==='rtl',buttons[0].center>buttons.at(-1).center);
     assert.equal(direction==='rtl',arrow!=='none');
     if(id==='carousel-sides'){assert.ok(Math.abs(buttons[0].mid-image.mid)<2);assert.ok(Math.abs(buttons.at(-1).mid-image.mid)<2);}
     else {assert.ok(image.bottom-buttons[0].bottom<=10);assert.ok(Math.abs((buttons[0].left+buttons.at(-1).right)/2-image.center)<2||direction==='rtl');for(let i=1;i<buttons.length;i++)assert.ok(direction==='rtl'?buttons[i].right<=buttons[i-1].left+.5:buttons[i].left>=buttons[i-1].right-.5);}
    }
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  for(const id of ['carousel-sides','carousel-bottom']){
   const c=p.locator('#'+id),prev=c.getByRole('button',{name:'Précédent'}),next=c.getByRole('button',{name:'Suivant'}),status=c.getByRole('status');
   await c.evaluate(el=>el.dir='rtl');await next.click();assert.match(await status.textContent(),/^2 sur 3/);
   await next.press('ArrowRight');assert.match(await status.textContent(),/^1 sur 3/);
   await prev.press('ArrowRight');assert.match(await status.textContent(),/^3 sur 3/);
   await next.press('Home');assert.match(await status.textContent(),/^1 sur 3/);
   await next.press('ArrowLeft');assert.match(await status.textContent(),/^2 sur 3/);
   assert.ok(await next.evaluate(el=>document.activeElement===el&&getComputedStyle(el).outlineStyle!=='none'));
   if(id==='carousel-bottom'){await c.getByRole('button',{name:'Afficher Horizon marin'}).click();assert.match(await status.textContent(),/^3 sur 3/);assert.equal(await c.getByRole('button',{name:'Afficher Horizon marin'}).getAttribute('aria-current'),'true');}
  }
 }finally{await p.close();}
});
test('overlay carousel restores the native captions when disposed and has accessible forced-colors controls',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900},forcedColors:'active'});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  for(const id of ['carousel-sides','carousel-bottom']){
   const c=p.locator('#'+id),arrow=c.getByRole('button',{name:'Précédent'});
   assert.ok(await arrow.evaluate(el=>{const css=getComputedStyle(el);return css.backgroundColor!==css.color&&css.borderTopStyle==='solid';}));
   await c.evaluate(el=>EnderStyle.carousel.init(el)());
   assert.equal(await c.locator('figcaption:visible').count(),3);
   assert.equal(await c.locator('[data-es-carousel-controls]').isVisible(),false);
  }
 }finally{await p.close();}
});
test('three indicator types share all eight anchors, live placement, caption and RTL geometry',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950},reducedMotion:'reduce'});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  const placements=['inside-top','inside-bottom','inside-start','inside-end','outside-top','outside-bottom','outside-start','outside-end'];
  for(const id of ['carousel-bottom','carousel-thumbs','carousel-dots','carousel-one','carousel-three']){
   const c=p.locator('#'+id); await c.scrollIntoViewIfNeeded();
   const indicator=c.locator('[data-es-carousel-go]').nth(1); await indicator.click(); await indicator.focus();
   await c.evaluate(el=>{el._indicator=el.querySelector('[data-es-carousel-go="1"]');});
   for(const width of [1440,768,390,320]){
    await p.setViewportSize({width,height:950});
    for(const dir of ['ltr','rtl']){
     for(const placement of placements){
      let detail=await c.evaluate((el,{dir,placement})=>{
       el.dir=dir;el.dataset.esCarouselPlacement=placement;
       const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height};};
       const group=el.querySelector('.es-carousel__indicators'),active=el.querySelector('[data-es-carousel-slide]:not([hidden]) .es-media'),caption=el.querySelector('[data-es-carousel-status]');
       const buttons=[...group.querySelectorAll('button')].map(box),arrows=[...el.querySelectorAll('[data-es-carousel-prev],[data-es-carousel-next]')].map(box),controls=box(el.querySelector('[data-es-carousel-controls]'));
       return {image:box(active),group:controls,caption:box(caption),buttons,arrows,viewport:box(el.querySelector('.es-carousel__viewport')),same:el.querySelector('[data-es-carousel-go="1"]')===el._indicator,focus:document.activeElement===el._indicator,current:el._indicator.getAttribute('aria-current'),status:caption.textContent};
      },{dir,placement});
      const {image:i,group:g,caption:t,buttons,arrows,viewport:v}=detail,where={id,width,dir,placement,detail};
      const fail=()=>JSON.stringify(where),inside=placement.startsWith('inside'),side=placement.split('-')[1],left=(side==='start')===(dir==='ltr');
      const contained=(a,b)=>a.x>=b.x-1&&a.y>=b.y-1&&a.r<=b.r+1&&a.b<=b.b+1;
      const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1;
      assert.ok(detail.same&&detail.focus&&detail.current==='true'&&detail.status.startsWith('2 sur 3'),fail());
      assert.ok(contained(g,v)&&contained(i,v),fail());
      for(const b of buttons){assert.ok(contained(b,g)&&b.w>=24&&b.h>=24,fail());assert.ok(!overlap(b,t),fail());}
      if(inside){
       assert.ok(contained(g,i)&&contained(t,i),fail());
       if(side==='top')assert.ok(g.y>=t.b-1,fail());
       if(side==='bottom')assert.ok(t.b<=g.y+1,fail());
       if(side==='start'||side==='end')assert.ok(left?g.x-i.x<=12:i.r-g.r<=12,fail());
       if(side==='top')assert.ok(t.y-i.y<=12,fail());
       if(side==='bottom')assert.ok(i.b-g.b<=12,fail());
      }else{
       assert.ok(!overlap(g,i)&&!overlap(t,i),fail());
       if(side==='top')assert.ok(g.b<=i.y,fail());
       if(side==='bottom')assert.ok(g.y>=i.b,fail());
       if(side==='start'||side==='end')assert.ok(left?g.r<=i.x:g.x>=i.r,fail());
      }
      if(side==='start'||side==='end'){assert.ok(buttons[0].b<=buttons[1].y,fail());assert.ok(arrows[0].b<=buttons[0].y+1&&arrows[1].y>=buttons.at(-1).b-1,fail());}
      else {assert.ok(dir==='rtl'?buttons[0].x>=buttons[1].r:buttons[0].r<=buttons[1].x,fail());assert.ok(dir==='rtl'?arrows[0].x>=buttons[0].r-1&&arrows[1].r<=buttons.at(-1).x+1:arrows[0].r<=buttons[0].x+1&&arrows[1].x>=buttons.at(-1).r-1,fail());}
      for(const arrow of arrows){assert.ok(contained(arrow,g),fail());for(const b of buttons)assert.ok(!overlap(arrow,b),fail());assert.ok(!overlap(arrow,t),fail());}
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),fail());
     }
    }
   }
   await c.evaluate(el=>{el.dataset.esCarouselPlacement='inside-start';});
   await indicator.press('ArrowDown');assert.match(await c.getByRole('status').textContent(),/^3 sur 3/);
   await indicator.press('ArrowUp');assert.match(await c.getByRole('status').textContent(),/^2 sur 3/);
  }
  for(const id of ['carousel-config']){
   const c=p.locator('#'+id),select=c.locator('[data-es-carousel-placement-select]'),range=c.locator('[data-es-carousel-style="indicator-opacity"]'),button=c.locator('[data-es-carousel-go]').first();
   await select.selectOption('inside-bottom');assert.equal(await c.getAttribute('data-es-carousel-placement'),'inside-bottom');
   const color=await button.evaluate(el=>getComputedStyle(el).color);
   await range.evaluate(el=>{el.value='65';el.dispatchEvent(new Event('input',{bubbles:true}));});
   assert.equal(await c.evaluate(el=>el.style.getPropertyValue('--es-carousel-indicator-opacity')),'65%');
   await p.mouse.move(0,0);await range.focus();
   const style=await button.evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor]);
   assert.equal(style[0],color);assert.match(style[1],/\/ 0\.65\)/);
   await button.focus();assert.doesNotMatch(await button.evaluate(el=>getComputedStyle(el).backgroundColor),/\/ 0\.65\)/);
   await p.emulateMedia({forcedColors:'active'});assert.notEqual(await button.evaluate(el=>getComputedStyle(el).color),await button.evaluate(el=>getComputedStyle(el).backgroundColor));
   await p.emulateMedia({forcedColors:'none'});
  }
 }finally{await p.close();}
});
test('editorial carousel updates structured title and description, preserving them through anchor changes',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  const c=p.locator('#carousel-story'),status=c.getByRole('status'),title=c.locator('[data-es-carousel-status-title]'),desc=c.locator('[data-es-carousel-status-description]');
  assert.equal(await title.textContent(),'Crépuscule');assert.equal(await desc.textContent(),'La lune sur les montagnes.');
  await c.locator('[data-es-carousel-go="1"]').click();assert.equal(await title.textContent(),'Aube');assert.equal(await desc.textContent(),'Le soleil se lève sur les sommets.');
  for(const width of [320,390,1440]){
   await p.setViewportSize({width,height:900});
   for(const placement of ['inside-top','inside-bottom','inside-start','inside-end','outside-top','outside-bottom','outside-start','outside-end']){
    await c.evaluate((el,placement)=>el.dataset.esCarouselPlacement=placement,placement);
    const geo=await c.evaluate(el=>{
     const status=el.querySelector('[data-es-carousel-status]'),image=el.querySelector('[data-es-carousel-slide]:not([hidden]) .es-media'),buttons=[...el.querySelectorAll('[data-es-carousel-controls] button')];
     const box=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom];};return {caption:box(status),image:box(image),buttons:buttons.map(box)};
    });
    const overlap=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>1&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>1;
    const inside=(a,b)=>a[0]>=b[0]-1&&a[1]>=b[1]-1&&a[2]<=b[2]+1&&a[3]<=b[3]+1;
    assert.equal(await title.textContent(),'Aube');assert.equal(await desc.textContent(),'Le soleil se lève sur les sommets.');
    assert.ok(placement.startsWith('inside')?inside(geo.caption,geo.image):!overlap(geo.caption,geo.image),JSON.stringify({width,placement,geo}));
    for(const b of geo.buttons)assert.ok(!overlap(b,geo.caption),JSON.stringify({width,placement,geo}));
   }
  }
  await c.evaluate(el=>EnderStyle.carousel.init(el)());
  assert.equal(await c.locator('figcaption:visible').count(),3);assert.equal(await title.textContent(),'');assert.equal(await desc.textContent(),'');
 }finally{await p.close();}
});
test('configurable indicator mode changes the same native buttons without losing selection or focus',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  const c=p.locator('#carousel-config'),button=c.locator('[data-es-carousel-go="1"]'),picker=c.locator('[data-es-carousel-indicator-select]');
  await button.click();await c.evaluate(el=>el._button=el.querySelector('[data-es-carousel-go="1"]'));
  for(const kind of ['number','dot','thumbnail']){
   await picker.selectOption(kind);assert.equal(await c.getAttribute('data-es-carousel-indicator-type'),kind);
   assert.equal(await button.getAttribute('aria-current'),'true');
   assert.equal(await button.locator('.es-carousel__indicator-number').isVisible(),kind==='number');
   assert.equal(await button.locator('.es-carousel__indicator-thumbnail').isVisible(),kind==='thumbnail');
   assert.ok(await c.evaluate(el=>el._button===el.querySelector('[data-es-carousel-go="1"]')));
   await button.focus();
   await c.evaluate(el=>el.dataset.esCarouselPlacement='inside-end');
   assert.ok(await button.evaluate(el=>el===document.activeElement));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
 }finally{await p.close();}
});
test('only the final carousel is configurable; arrow modes, visibility, independent opacity and captions work',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  assert.equal(await p.locator('[data-es-carousel-settings]').count(),1);
  const c=p.locator('#carousel-config'),prev=c.getByRole('button',{name:'Précédent'}),next=c.getByRole('button',{name:'Suivant'}),group=c.locator('.es-carousel__indicators'),status=c.getByRole('status');
  const pick=(key,value)=>c.locator('[data-es-carousel-config="'+key+'"]').selectOption(value);
  await c.locator('[data-es-carousel-placement-select]').selectOption('outside-bottom');
  for(const width of [320,1440]){
   await p.setViewportSize({width,height:900});
   for(const direction of ['ltr','rtl']){
    await c.evaluate((el,dir)=>el.dir=dir,direction);
    for(const mode of ['top','bottom','sides','top-center','bottom-center','start-center','end-center']){
     await pick('arrow-placement',mode);
     const geo=await c.evaluate(el=>{
      const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,mx:(r.x+r.right)/2,my:(r.y+r.bottom)/2};};
      return {effective:el.dataset.esCarouselEffectiveArrows,image:box(el.querySelector('[data-es-carousel-slide]:not([hidden]) .es-media')),prev:box(el.querySelector('[data-es-carousel-prev]')),next:box(el.querySelector('[data-es-carousel-next]')),indicators:box(el.querySelector('.es-carousel__indicators'))};
     });
     const {image:i,prev:a,next:b,indicators:g}=geo;const same=(x,y,n=2)=>Math.abs(x-y)<=n,overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1;
     const inside=(a,b)=>a.x>=b.x-1&&a.y>=b.y-1&&a.r<=b.r+1&&a.b<=b.b+1;
     assert.equal(geo.effective,mode);assert.ok(inside(a,i)&&inside(b,i)&&!overlap(a,b)&&!overlap(a,g)&&!overlap(b,g),JSON.stringify({width,direction,mode,geo}));
     if(mode.startsWith('top'))assert.ok(same(a.y,i.y+8)&&same(b.y,i.y+8),JSON.stringify(geo));
     if(mode.startsWith('bottom'))assert.ok(same(a.b,i.b-8)&&same(b.b,i.b-8),JSON.stringify(geo));
     if(mode==='sides')assert.ok(same(a.my,i.my)&&same(b.my,i.my),JSON.stringify(geo));
     if(mode==='top-center'||mode==='bottom-center')assert.ok(same((a.mx+b.mx)/2,i.mx),JSON.stringify(geo));
     if(mode==='start-center'||mode==='end-center')assert.ok(same((a.my+b.my)/2,i.my)&&same(a.mx,b.mx),JSON.stringify(geo));
    }
   }
  }
  await c.locator('[data-es-carousel-placement-select]').selectOption('inside-top');await pick('arrow-placement','top-center');assert.equal(await c.getAttribute('data-es-carousel-effective-arrows'),'group');
  await next.focus();await c.evaluate(el=>el.dataset.esCarouselArrows='hide');await p.waitForFunction(()=>document.querySelector('#carousel-config [data-es-carousel-next]').hidden);assert.equal(await next.isVisible(),false);
  assert.ok(await c.locator('[data-es-carousel-go="0"]').evaluate(el=>el===document.activeElement));
  await c.evaluate(el=>el.dataset.esCarouselIndicators='hide');await p.waitForFunction(()=>document.querySelector('#carousel-config .es-carousel__indicators').hidden);
  assert.equal(await group.isVisible(),false);assert.ok(await c.evaluate(el=>el===document.activeElement&&el.tabIndex===0));
  await c.press('ArrowLeft');assert.equal(await c.locator('[data-es-carousel-status-title]').textContent(),'Aube');
  await pick('arrows','show');await pick('indicators','show');assert.equal(await prev.isVisible(),true);assert.equal(await group.isVisible(),true);
  await c.locator('[data-es-carousel-placement-select]').selectOption('outside-bottom');await pick('arrow-placement','sides');
  for(const [key,value] of [['arrow-opacity','25'],['indicator-opacity','65']])await c.locator('[data-es-carousel-style="'+key+'"]').evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
  await p.mouse.move(0,0);await c.locator('[data-es-carousel-style="arrow-opacity"]').focus();
  assert.match(await prev.evaluate(el=>getComputedStyle(el).backgroundColor),/\/ 0\.25\)/);
  assert.match(await c.locator('[data-es-carousel-go="0"]').evaluate(el=>getComputedStyle(el).backgroundColor),/\/ 0\.65\)/);
  for(const mode of ['plain','shadow','stroke','panel']){
   await pick('caption-style',mode);
   const css=await status.evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.textShadow,s.webkitTextStrokeWidth];});
   if(mode==='panel')assert.notEqual(css[0],'rgba(0, 0, 0, 0)');
   else assert.equal(css[0],'rgba(0, 0, 0, 0)');
   if(mode==='shadow')assert.notEqual(css[1],'none');if(mode==='stroke')assert.notEqual(css[2],'0px');
  }
  await c.locator('[data-es-carousel-style="caption-background"]').evaluate(el=>{el.value='#336699';el.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await status.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(51, 102, 153)');
  await p.emulateMedia({forcedColors:'active'});assert.notEqual(await status.evaluate(el=>getComputedStyle(el).color),await status.evaluate(el=>getComputedStyle(el).backgroundColor));
 }finally{await p.close();}
});
test('banner demos show actual local panoramic images and preserve carousel navigation',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  for(const id of ['carousel-two','carousel-sides']){
   const c=p.locator('#'+id);await c.getByRole('button',{name:'Suivant'}).click();
   const img=c.locator('[data-es-carousel-slide]:not([hidden]) img');
   assert.ok(await img.evaluate(async el=>{await el.decode();let r=el.parentElement.getBoundingClientRect();return Math.abs(r.width/r.height-21/9)<.02&&el.naturalWidth===840&&el.naturalHeight===360;}));
  }
 }finally{await p.close();}
});
test('configurator avoids collisions across all indicator and arrow placement combinations',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  for(const width of [320,1440]){
   await p.setViewportSize({width,height:900});
   const errors=await p.evaluate(async()=>{
    const el=document.querySelector('#carousel-config'),out=[];
    const modes=['group','top','bottom','sides','top-center','bottom-center','start-center','end-center'];
    const places=['inside-top','inside-bottom','inside-start','inside-end','outside-top','outside-bottom','outside-start','outside-end'];
    const box=e=>e.getBoundingClientRect();
    const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    const contains=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
    for(const dir of ['ltr','rtl'])for(const kind of ['number','thumbnail','dot'])for(const place of places)for(const mode of modes){
     el.dir=dir;el.dataset.esCarouselIndicatorType=kind;el.dataset.esCarouselPlacement=place;el.dataset.esCarouselArrowPlacement=mode;
     await Promise.resolve();
     const image=box(el.querySelector('[data-es-carousel-slide]:not([hidden]) .es-media')),stage=box(el.querySelector('.es-carousel__viewport')),caption=box(el.querySelector('[data-es-carousel-status]'));
     const arrows=[...el.querySelectorAll('.es-carousel__overlay-arrow')].map(box),indicators=[...el.querySelectorAll('[data-es-carousel-go]')].map(box);
     const overlapAny=arrows.some(a=>indicators.some(b=>overlap(a,b)))||[...arrows,...indicators].some(a=>overlap(a,caption));
     const bad=[...arrows,...indicators].some(a=>!contains(a,stage))||(place.startsWith('inside')&&([...arrows,...indicators,caption].some(a=>!contains(a,image))));
     if(overlapAny||bad)out.push({dir,kind,place,mode,effective:el.dataset.esCarouselEffectiveArrows,overlapAny,bad});
    }
    return out;
   });
   assert.deepEqual(errors,[],JSON.stringify({width,errors:errors.slice(0,12)}));
  }
 }finally{await p.close();}
});

test('independent captions use all eight anchors without overlapping controls, including narrow RTL fallback',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  await p.locator('#carousel-config [data-es-carousel-go="1"]').click();
  for(const width of [1440,320]){
   await p.setViewportSize({width,height:900});
   const result=await p.evaluate(async()=>{
    const el=document.querySelector('#carousel-config'),placements=['inside-top','inside-bottom','inside-start','inside-end','outside-top','outside-bottom','outside-start','outside-end'];
    const button=el.querySelector('[data-es-carousel-go="1"]'),caption=el.querySelector('[data-es-carousel-status]');
    const box=e=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height};};
    const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1;
    const errors=[];let count=0,fallback=0;
    for(const dir of ['ltr','rtl'])for(const kind of ['number','thumbnail','dot'])for(const arrows of ['group','top-center','sides'])for(const controls of placements)for(const request of placements){
     el.dir=dir;el.dataset.esCarouselPlacement=controls;el.dataset.esCarouselCaptionPlacement=request;el.dataset.esCarouselIndicatorType=kind;el.dataset.esCarouselArrowPlacement=arrows;
     await Promise.resolve();await Promise.resolve();
     const effective=el.dataset.esCarouselEffectiveCaptionPlacement,media=box(el.querySelector('[data-es-carousel-slide]:not([hidden]) .es-media')),text=box(caption);
     const ui=[...el.querySelectorAll('[data-es-carousel-prev],[data-es-carousel-next],[data-es-carousel-go]')].filter(e=>!e.hidden&&e.getBoundingClientRect().width>0).map(box);
     const inner=effective.startsWith('inside-'),inside=text.x>=media.x-1&&text.r<=media.r+1&&text.y>=media.y-1&&text.b<=media.b+1;
     const outsideSide=effective==='outside-start'?(dir==='ltr'?text.r<=media.x+1:text.x>=media.r-1):effective==='outside-end'?(dir==='ltr'?text.x>=media.r-1:text.r<=media.x+1):effective==='outside-top'?text.b<=media.y+1:text.y>=media.b-1;
     if(!(inner?inside:outsideSide)||ui.some(u=>overlap(u,text))||document.documentElement.scrollWidth>innerWidth+1||(innerWidth>=1440&&effective!==request))
      errors.push({dir,kind,arrows,controls,request,effective,media,text,ui});
     count++;if(request!==effective)fallback++;
    }
    return {count,fallback,errors:errors.slice(0,6),errorCount:errors.length,retained:button===el.querySelector('[data-es-carousel-go="1"]')&&button.getAttribute('aria-current')==='true'&&caption.querySelector('[data-es-carousel-status-title]').textContent==='Aube'};
   });
   assert.equal(result.count,1152);
   assert.equal(result.errorCount,0,JSON.stringify({width,result}));
   assert.ok(result.retained);
  }
  await p.locator('#carousel-config [data-es-carousel-config="caption-placement"]').selectOption('auto');
  assert.equal(await p.locator('#carousel-config').getAttribute('data-es-carousel-effective-caption-placement'),null);
 }finally{await p.close();}
});
test('linked or separate background and border opacity never dims control text or icons',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  const root=p.locator('#carousel-config'),arrow=root.locator('[data-es-carousel-prev]'),indicator=root.locator('[data-es-carousel-go="1"]');
  const field=k=>root.locator('[data-es-carousel-style="'+k+'"]');
  const set=async(k,v)=>field(k).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},v);
  const css=loc=>loc.evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.borderTopColor,s.color,s.opacity,s.backgroundClip]});
  await set('arrow-opacity','50');await set('indicator-opacity','65');
  await p.mouse.move(0,0);await field('arrow-opacity').focus();
  let a=await css(arrow),i=await css(indicator);
  assert.match(a[0],/\/ 0\.5\)/);assert.match(a[1],/\/ 0\.5\)/);
  assert.match(i[0],/\/ 0\.65\)/);assert.match(i[1],/\/ 0\.65\)/);
  assert.equal(a[3],'1');assert.equal(i[3],'1');assert.equal(a[4],'padding-box');
  await root.locator('[data-es-carousel-config="opacity-mode"]').selectOption('separate');
  assert.ok(await field('arrow-opacity').isHidden());assert.ok(await field('arrow-border-opacity').isVisible());
  for(const [k,v] of [['arrow-background-opacity','50'],['arrow-border-opacity','10'],['indicator-background-opacity','25'],['indicator-border-opacity','75']])await set(k,v);
  assert.equal(await field('arrow-border-opacity').getAttribute('aria-valuetext'),'10%');
  assert.equal(await field('arrow-border-opacity').locator('..').locator('[data-es-carousel-opacity-value]').textContent(),'10%');
  await p.mouse.move(0,0);await field('arrow-border-opacity').focus();
  const aa=await css(arrow),ii=await css(indicator);
  assert.match(aa[0],/\/ 0\.5\)/);assert.match(aa[1],/\/ 0\.1\)/);
  assert.match(ii[0],/\/ 0\.25\)/);assert.match(ii[1],/\/ 0\.75\)/);
  assert.deepEqual(aa.slice(2,4),a.slice(2,4));assert.deepEqual(ii.slice(2,4),i.slice(2,4));
  await arrow.focus();let focused=await css(arrow);assert.doesNotMatch(focused[0],/\/ 0\./);assert.doesNotMatch(focused[1],/\/ 0\./);
  await root.locator('[data-es-carousel-config="opacity-mode"]').selectOption('linked');
  assert.ok(await field('arrow-opacity').isVisible());assert.ok(await field('arrow-border-opacity').isHidden());
  await field('arrow-opacity').focus();assert.match((await css(arrow))[1],/\/ 0\.5\)/);
  await p.emulateMedia({forcedColors:'active'});a=await css(arrow);assert.notEqual(a[0],a[2]);assert.equal(a[3],'1');
 }finally{await p.close();}
});

test('independent captions use readable defaults even without the configurator or a caption style attribute',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(f.url.replace('index.html','media.html'));
  const root=p.locator('#carousel-story'),status=root.locator('[data-es-carousel-status]');
  assert.equal(await root.getAttribute('data-es-carousel-caption-style'),null);
  for(const theme of ['light','dark','ender']){
   await p.locator('html').evaluate((e,t)=>e.setAttribute('data-es-theme',t),theme);
   await root.evaluate(e=>{e.dataset.esCarouselPlacement='outside-bottom';e.dataset.esCarouselCaptionPlacement='inside-top';});
   assert.notEqual(await status.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
   await root.evaluate(e=>{e.dataset.esCarouselPlacement='inside-bottom';e.dataset.esCarouselCaptionPlacement='outside-top';});
   assert.equal(await status.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  }
 }finally{await p.close();}
});
