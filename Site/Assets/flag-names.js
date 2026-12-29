/*! EnderStyle — public flag labels */
(() => {
  const special={'afu':'Union africaine','asean':'ASEAN','bq-bo':'Bonaire','bq-se':'Saint-Eustache','iq-kr':'Kurdistan irakien','nato':'OTAN','pt-20':'Açores','pt-30':'Madère','gb-eng':'Angleterre','gb-sct':'Écosse','gb-wls':'Pays de Galles','gb-nir':'Irlande du Nord','xx':'Drapeau inconnu','sh-ac':'Ascension','sh-hl':'Sainte-Hélène','sh-ta':'Tristan da Cunha','arab':'Ligue arabe','eac':'Communauté d’Afrique de l’Est','es-ga':'Galice','es-pv':'Pays basque','es-ct':'Catalogne'};
  const english={'afu':'African Union','asean':'ASEAN','bq-bo':'Bonaire','bq-se':'Sint Eustatius','iq-kr':'Iraqi Kurdistan','nato':'NATO','pt-20':'Azores','pt-30':'Madeira','gb-eng':'England','gb-sct':'Scotland','gb-wls':'Wales','gb-nir':'Northern Ireland','xx':'Unknown flag','sh-ac':'Ascension','sh-hl':'Saint Helena','sh-ta':'Tristan da Cunha','arab':'Arab League','eac':'East African Community','es-ga':'Galicia','es-pv':'Basque Country','es-ct':'Catalonia'};
  const spanish={'afu':'Unión Africana','asean':'ASEAN','bq-bo':'Bonaire','bq-se':'San Eustaquio','iq-kr':'Kurdistán iraquí','nato':'OTAN','pt-20':'Azores','pt-30':'Madeira','gb-eng':'Inglaterra','gb-sct':'Escocia','gb-wls':'Gales','gb-nir':'Irlanda del Norte','xx':'Bandera desconocida','sh-ac':'Ascensión','sh-hl':'Santa Elena','sh-ta':'Tristán de Acuña','arab':'Liga Árabe','eac':'Comunidad de África Oriental','es-ga':'Galicia','es-pv':'País Vasco','es-ct':'Cataluña'};
  const portuguese={'afu':'União Africana','asean':'ASEAN','bq-bo':'Bonaire','bq-se':'Santo Eustáquio','iq-kr':'Curdistão iraquiano','nato':'OTAN','pt-20':'Açores','pt-30':'Madeira','gb-eng':'Inglaterra','gb-sct':'Escócia','gb-wls':'País de Gales','gb-nir':'Irlanda do Norte','xx':'Bandeira desconhecida','sh-ac':'Ascensão','sh-hl':'Santa Helena','sh-ta':'Tristão da Cunha','arab':'Liga Árabe','eac':'Comunidade da África Oriental','es-ga':'Galiza','es-pv':'País Basco','es-ct':'Catalunha'};
  const packs={fr:special,en:english,es:spanish,pt:portuguese};
  const requested=document.documentElement.lang.split('-')[0].toLowerCase();
  const locale=Object.prototype.hasOwnProperty.call(packs,requested)?requested:'fr';
  const display=typeof Intl.DisplayNames==="function"?new Intl.DisplayNames([locale],{type:"region",fallback:"none"}):null;
  globalThis.EnderStyleFlagName=code=>{
    let label=packs[locale][code];
    if(!label&&display&&/^[a-z]{2}$/.test(code)){try{label=display.of(code.toUpperCase());}catch{}}
    return label||code.toUpperCase();
  };
})();
