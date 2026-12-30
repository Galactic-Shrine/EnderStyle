/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.carousel)return;
 const initialized=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected carousel element.');if(initialized.has(root))return initialized.get(root);
  const own=selector=>[...root.querySelectorAll(selector)].filter(e=>e.closest('[data-es-carousel]')===root);
  const slides=own('[data-es-carousel-slide]'),controls=own('[data-es-carousel-controls]')[0],status=own('[data-es-carousel-status]')[0];if(slides.length<2||!controls)return()=>{};
  const prev=own('button[data-es-carousel-prev]')[0],next=own('button[data-es-carousel-next]')[0],indicators=own('button[data-es-carousel-go]'),toggle=own('button[data-es-carousel-toggle]')[0];if(!prev||!next)return()=>{};
  const indicatorGroup=own('.es-carousel__indicators')[0];
  const settings=own('[data-es-carousel-settings]')[0],placementSelect=own('select[data-es-carousel-placement-select]')[0],opacityInput=own('input[data-es-carousel-opacity-input]')[0],typeSelect=own('select[data-es-carousel-indicator-select]')[0];
  const placements=new Set(['inside-top','inside-bottom','inside-start','inside-end','outside-top','outside-bottom','outside-start','outside-end']);
  const changePlacement=()=>{if(!disposed&&placementSelect&&placements.has(placementSelect.value)){root.dataset.esCarouselPlacement=placementSelect.value;configure();}};
  const changeType=()=>{if(!disposed&&typeSelect&&['number','thumbnail','dot'].includes(typeSelect.value))root.dataset.esCarouselIndicatorType=typeSelect.value;};
  const arrowPlacements=['group','top','bottom','sides','top-center','bottom-center','start-center','end-center'];
  const settingsAttrs={ 'arrow-placement':arrowPlacements,'arrows':['show','hide','hover'],'indicators':['show','hide'],'caption-style':['panel','plain','shadow','stroke'] };
  const settingsStyles={ 'arrow-opacity':'range','indicator-opacity':'range','caption-background':'color','caption-text':'color','caption-outline':'color','caption-border':'color' };
  const originalArrowHidden=[prev.hidden,next.hidden],originalIndicatorsHidden=indicatorGroup?.hidden??false,originalTabIndex=root.getAttribute('tabindex');
  let ownsTabIndex=false,configurationObserver=null,placementObserver=null,lastViewportWidth=-1;
  function configure(){
   if(disposed)return;
   const requested=root.dataset.esCarouselArrowPlacement??'group',position=root.dataset.esCarouselPlacement??'';
   // If both groups explicitly request the same image edge, combine them rather than overlap.
   const onSide=position==='inside-start'||position==='inside-end';
   const sameEdge=(position==='inside-top'&&['top','top-center'].includes(requested))||(position==='inside-bottom'&&['bottom','bottom-center'].includes(requested))||(onSide&&(requested==='sides'||(position==='inside-start'&&requested==='start-center')||(position==='inside-end'&&requested==='end-center')));
   const indicatorsVisible=root.dataset.esCarouselIndicators!=='hide'&&!originalIndicatorsHidden&&indicators.length>0;
   const effective=!arrowPlacements.includes(requested)||sameEdge&&indicatorsVisible?'group':requested;
   if(root.hasAttribute('data-es-carousel-placement'))root.dataset.esCarouselEffectiveArrows=effective;
   else root.removeAttribute('data-es-carousel-effective-arrows');
   const active=root.ownerDocument.activeElement,hideArrows=root.dataset.esCarouselArrows==='hide';
   prev.hidden=hideArrows||originalArrowHidden[0];next.hidden=hideArrows||originalArrowHidden[1];
   if(indicatorGroup)indicatorGroup.hidden=root.dataset.esCarouselIndicators==='hide'||originalIndicatorsHidden;
   if(effective!=='group'&&!hideArrows&&root.hasAttribute('data-es-carousel-placement')){
    const boxes=[status,indicatorsVisible?indicatorGroup:null].filter(el=>el&&!el.hidden).map(el=>el.getBoundingClientRect());
    const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    const collision=[prev,next].filter(el=>!el.hidden).some(el=>boxes.some(b=>overlaps(el.getBoundingClientRect(),b)));
    if(collision)root.dataset.esCarouselEffectiveArrows='group';
   }

   const none=prev.hidden&&next.hidden&&(!indicatorGroup||indicatorGroup.hidden||!indicators.length);
   if(none&&!ownsTabIndex&&originalTabIndex===null){root.tabIndex=0;ownsTabIndex=true;}
   else if(!none&&ownsTabIndex){root.removeAttribute('tabindex');ownsTabIndex=false;}
   const hiddenFocus=(active===prev&&prev.hidden)||(active===next&&next.hidden)||(indicatorGroup?.hidden&&indicatorGroup.contains(active));
   if(hiddenFocus){const target=(!indicatorGroup?.hidden?indicators.find(b=>Number(b.dataset.esCarouselGo)===index):null)||(!prev.hidden?prev:null)||(!next.hidden?next:null)||toggle||root;if(target===root&&!root.hasAttribute('tabindex')){root.tabIndex=-1;ownsTabIndex=true;}target.focus();}
  }
  const settingChange=e=>{if(disposed||!(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement))return;const el=e.target;if(el.closest('[data-es-carousel]')!==root)return;const attr=el.dataset.esCarouselConfig,style=el.dataset.esCarouselStyle;if(attr&&settingsAttrs[attr]?.includes(el.value)){root.setAttribute('data-es-carousel-'+attr,el.value);configure();}else if(style&&settingsStyles[style]){const value=settingsStyles[style]==='range'?Math.max(0,Math.min(100,Number(el.value)))+'%':(/^#[a-f0-9]{6}$/i.test(el.value)?el.value:null);if(value&&!value.startsWith('NaN'))root.style.setProperty('--es-carousel-'+style,value);}};

  const changeOpacity=()=>{if(disposed||!opacityInput)return;const value=Number(opacityInput.value);if(Number.isFinite(value))root.style.setProperty('--es-carousel-control-opacity',Math.max(0,Math.min(100,value))+'%');};
  const valid=indicators.every(e=>/^\d+$/.test(e.dataset.esCarouselGo)&&Number(e.dataset.esCarouselGo)<slides.length);if(!valid)return()=>{};
  const original=new Map();const remember=(el,attrs)=>{if(el)original.set(el,attrs.map(a=>[a,el.getAttribute(a)]));};
  remember(root,['data-es-carousel-ready','data-es-carousel-playing','data-es-carousel-rotating','data-es-carousel-effective-arrows','tabindex']);remember(controls,['hidden']);remember(settings,['hidden']);remember(indicatorGroup,['hidden']);remember(status,['hidden','aria-live']);remember(toggle,['hidden']);slides.forEach(s=>remember(s,['hidden']));[prev,next].forEach(b=>remember(b,['aria-disabled','hidden']));indicators.forEach(b=>remember(b,['aria-current']));const originalText=status?.textContent??'',toggleText=toggle?.textContent??'';const titleOut=status?.querySelector('[data-es-carousel-status-title]'),descriptionOut=status?.querySelector('[data-es-carousel-status-description]'),richStatus=!!titleOut&&!!descriptionOut,originalTitle=titleOut?.textContent??'',originalDescription=descriptionOut?.textContent??'';
  const loop=root.dataset.esCarouselLoop==='true';let index=Number(root.dataset.esCarouselStart??0);if(!Number.isInteger(index)||index<0||index>=slides.length)index=0;
  const initialFocus=root.ownerDocument.activeElement,focusInside=root.contains(initialFocus);
  const focusedSlide=slides.findIndex(slide=>slide.contains(initialFocus));
  // Dynamic initialization must not hide a slide that already owns keyboard focus.
  if(focusedSlide>=0)index=focusedSlide;
  const playLabel=toggle?.dataset.esCarouselPlayLabel,pauseLabel=toggle?.dataset.esCarouselPauseLabel;
  // Autoplay requires an explicitly enabled, labeled control; otherwise manual mode remains unchanged.
  const auto=root.dataset.esCarouselAutoplay==='true'&&!!toggle&&!!playLabel&&!!pauseLabel;
  const raw=Number(root.dataset.esCarouselInterval??5000),interval=Number.isFinite(raw)&&raw>=1000?Math.min(raw,3600000):5000;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let playing=auto&&!motion.matches&&(!focusInside||initialFocus===toggle),hovered=false,focusBlocked=focusInside,inView=!('IntersectionObserver' in window),timer=null,disposed=false,observer=null;
  function select(requested){if(disposed||!Number.isInteger(requested))return false;const i=loop?(requested+slides.length)%slides.length:Math.max(0,Math.min(slides.length-1,requested));if(i<0||i>=slides.length)return false;index=i;slides.forEach((s,j)=>{s.hidden=j!==index;});prev.setAttribute('aria-disabled',String(!loop&&index===0));next.setAttribute('aria-disabled',String(!loop&&index===slides.length-1));indicators.forEach(b=>{if(Number(b.dataset.esCarouselGo)===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});if(status){const slide=slides[index],label=slide.getAttribute('aria-label')??slide.dataset.esCarouselLabel??'';if(richStatus){titleOut.textContent=slide.dataset.esCarouselTitle??label;descriptionOut.textContent=slide.dataset.esCarouselDescription??'';}else status.textContent=label;}if(configurationObserver)configure();return true;}
  function sync(){if(!auto||disposed)return;if(timer!==null){clearTimeout(timer);timer=null;}if(!loop&&index===slides.length-1)playing=false;
   root.setAttribute('data-es-carousel-playing',String(playing));const label=playing?pauseLabel:playLabel;if(toggle.textContent!==label)toggle.textContent=label;
   const rotate=playing&&!hovered&&!focusBlocked&&inView&&!document.hidden;
   root.setAttribute('data-es-carousel-rotating',String(rotate));if(status)status.setAttribute('aria-live',rotate?'off':'polite');
   if(rotate)timer=setTimeout(()=>{timer=null;if(!disposed){select(index+1);sync();}},interval);
  }
  function setPlaying(value){if(!auto||disposed)return;playing=value;if(value&&!loop&&index===slides.length-1)select(0);sync();}
  function manual(index){if(auto)setPlaying(false);select(index);sync();}
  const click=e=>{if(!(e.target instanceof Element))return;const b=e.target.closest('button');if(!b||b.getAttribute('aria-disabled')==='true')return;if(auto&&b===toggle){focusBlocked=false;setPlaying(!playing);}else if(b===prev)manual(index-1);else if(b===next)manual(index+1);else if(indicators.includes(b))manual(Number(b.dataset.esCarouselGo));};
  const key=e=>{if(e.target!==root&&![prev,next,...indicators].includes(e.target))return;let update;const rtl=getComputedStyle(root).direction==='rtl';switch(e.key){case 'ArrowRight':update=index+(rtl?-1:1);break;case 'ArrowLeft':update=index+(rtl?1:-1);break;case 'ArrowUp':if(!indicators.includes(e.target)||!/(?:-start|-end)$/.test(root.dataset.esCarouselPlacement??''))return;update=index-1;break;case 'ArrowDown':if(!indicators.includes(e.target)||!/(?:-start|-end)$/.test(root.dataset.esCarouselPlacement??''))return;update=index+1;break;case 'Home':update=0;break;case 'End':update=slides.length-1;break;default:return;}e.preventDefault();manual(update);};
  const enter=e=>{if(e.pointerType!=='touch'){hovered=true;sync();}},leave=()=>{hovered=false;sync();};
  const focusIn=e=>{focusBlocked=true;if(e.target!==toggle)playing=false;sync();},focusOut=e=>{if(!root.contains(e.relatedTarget)){focusBlocked=false;sync();}},visibility=()=>sync(),motionChange=e=>{if(e.matches)setPlaying(false);};
  root.setAttribute('data-es-carousel-ready','');controls.hidden=false;if(settings)settings.hidden=false;if(placementSelect)placementSelect.addEventListener('change',changePlacement);if(opacityInput)opacityInput.addEventListener('input',changeOpacity);if(typeSelect)typeSelect.addEventListener('change',changeType);if(status)status.hidden=false;controls.addEventListener('click',click);root.addEventListener('keydown',key);select(index);if(settings){settings.addEventListener('change',settingChange);settings.addEventListener('input',settingChange);}configure();configurationObserver=new MutationObserver(configure);configurationObserver.observe(root,{attributes:true,attributeFilter:['data-es-carousel-placement','data-es-carousel-arrow-placement','data-es-carousel-arrows','data-es-carousel-indicators','data-es-carousel-indicator-type','data-es-carousel-caption-style']});const viewport=own('.es-carousel__viewport')[0];if(viewport&&'ResizeObserver' in window){placementObserver=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width??0;if(width!==lastViewportWidth){lastViewportWidth=width;configure();}});placementObserver.observe(viewport);}
  if(auto){toggle.hidden=false;root.addEventListener('pointerenter',enter);root.addEventListener('pointerleave',leave);root.addEventListener('focusin',focusIn);root.addEventListener('focusout',focusOut);document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',motionChange);if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??false;sync();});observer.observe(root);}sync();}
  const dispose=()=>{if(disposed)return;disposed=true;if(timer!==null)clearTimeout(timer);observer?.disconnect();controls.removeEventListener('click',click);root.removeEventListener('keydown',key);configurationObserver?.disconnect();placementObserver?.disconnect();settings?.removeEventListener('change',settingChange);settings?.removeEventListener('input',settingChange);placementSelect?.removeEventListener('change',changePlacement);opacityInput?.removeEventListener('input',changeOpacity);typeSelect?.removeEventListener('change',changeType);if(auto){root.removeEventListener('pointerenter',enter);root.removeEventListener('pointerleave',leave);root.removeEventListener('focusin',focusIn);root.removeEventListener('focusout',focusOut);document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',motionChange);}for(const [el,attrs]of original)for(const [name,value]of attrs){if(value===null)el.removeAttribute(name);else el.setAttribute(name,value);}if(status){if(richStatus){titleOut.textContent=originalTitle;descriptionOut.textContent=originalDescription;}else status.textContent=originalText;}if(toggle)toggle.textContent=toggleText;initialized.delete(root);};initialized.set(root,dispose);return dispose;
 }
 ns.carousel=Object.freeze({init});const boot=()=>document.querySelectorAll('[data-es-carousel]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
const api = globalThis.EnderStyle.carousel;
export default api;
export const init = api.init;
