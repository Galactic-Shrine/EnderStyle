/*! EnderStyle — catalogue de drapeaux, JavaScript natif */
(() => {
  const input=document.querySelector('#flag-search'), status=document.querySelector('#flag-result');
  if(!input||!status)return;
  const cards=[...document.querySelectorAll('[data-flag-card]')];
  const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  for(const card of cards){const code=card.dataset.flagCard;const label=globalThis.EnderStyleFlagName(code);card.querySelector('[data-flag-name]').textContent=label;card.dataset.flagLabel=normalize(label+' '+code);}
  function filter(){const words=normalize(input.value).split(/\s+/).filter(Boolean);let count=0;for(const card of cards){const visible=words.every(word=>card.dataset.flagLabel.includes(word));card.hidden=!visible;if(visible)count++;}for(const group of document.querySelectorAll('[data-flag-group]'))group.hidden=!group.querySelector('[data-flag-card]:not([hidden])');status.textContent=document.documentElement.lang==='en'?count+' flag'+(count===1?'':'s')+' of '+cards.length:count+' drapeau'+(count===1?'':'x')+' sur '+cards.length;}
  input.addEventListener('input',filter);filter();
  function reveal(id){if(!id?.startsWith('flag-'))return;const card=document.getElementById(id);if(card?.hidden){input.value='';filter();}if(card)card.scrollIntoView({block:'start'});}
  window.addEventListener('hashchange',()=>reveal(location.hash.slice(1)));
  document.addEventListener('enderstyle:search-navigate',event=>reveal(event.detail));
})();
