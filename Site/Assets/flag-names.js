/*! EnderStyle — public flag labels */
(() => {
  const special={'afu':'Union africaine','asean':'ASEAN','bq-bo':'Bonaire','bq-se':'Saint-Eustache','iq-kr':'Kurdistan irakien','nato':'OTAN','pt-20':'Açores','pt-30':'Madère','gb-eng':'Angleterre','gb-sct':'Écosse','gb-wls':'Pays de Galles','gb-nir':'Irlande du Nord','xx':'Drapeau inconnu','sh-ac':'Ascension','sh-hl':'Sainte-Hélène','sh-ta':'Tristan da Cunha','arab':'Ligue arabe','eac':'Communauté d’Afrique de l’Est','es-ga':'Galice','es-pv':'Pays basque','es-ct':'Catalogne'};
  const english={'afu':'African Union','asean':'ASEAN','bq-bo':'Bonaire','bq-se':'Sint Eustatius','iq-kr':'Iraqi Kurdistan','nato':'NATO','pt-20':'Azores','pt-30':'Madeira','gb-eng':'England','gb-sct':'Scotland','gb-wls':'Wales','gb-nir':'Northern Ireland','xx':'Unknown flag','sh-ac':'Ascension','sh-hl':'Saint Helena','sh-ta':'Tristan da Cunha','arab':'Arab League','eac':'East African Community','es-ga':'Galicia','es-pv':'Basque Country','es-ct':'Catalonia'};
  const locale=document.documentElement.lang==='en'?'en':'fr';
  const display=typeof Intl.DisplayNames==="function"?new Intl.DisplayNames([locale],{type:"region",fallback:"none"}):null;
  globalThis.EnderStyleFlagName=code=>{
    let label=(locale==='en'?english:special)[code];
    if(!label&&display&&/^[a-z]{2}$/.test(code)){try{label=display.of(code.toUpperCase());}catch{}}
    return label||code.toUpperCase();
  };
})();
