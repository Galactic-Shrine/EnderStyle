/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.syntax)return;
  const LIMIT=250000, TOKENS=50000;
  const types=new Set(['plain','comment','tag','attribute','string','keyword','number','operator','punctuation','property','selector','variable','function','directive','constant','entity']);
  const aliases=new Map([['htm','html'],['xml','html'],['svg','html'],['js','javascript'],['mjs','javascript'],['sass','scss'],['py','python'],['cs','csharp'],['c#','csharp'],['c++','cpp']]);
  const custom=new Map();
  const wordsets={
    javascript:new Set('as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch throw try typeof var void while with yield'.split(' ')),
    php:new Set('abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum eval exit extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield'.split(' ')),
    json:new Set()
  };
  const constants=new Set(['true','false','null','undefined','NaN','Infinity','TRUE','FALSE','NULL']);
  function plain(s){return s?[{type:'plain',value:s}]:[];}
  function collector(){
    const tokens=[];
    return {tokens, add(type,value){if(!value)return;const last=tokens[tokens.length-1];if(last?.type===type)last.value+=value;else tokens.push({type,value});if(tokens.length>TOKENS)throw new RangeError('Token limit');}, append(items){for(const x of items)this.add(x.type,x.value);}};
  }
  function sticky(re,source,i){re.lastIndex=i;return re.exec(source)?.[0]??'';}
  const space=/\s+/y, identifier=/[$_\p{ID_Start}][$\u200c\u200d_\p{ID_Continue}]*/yu;
  const number=/(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?)/y;
  const cssWord=/(?:--)?[-_a-zA-Z][-\w]*/y;
  const tagWord=/[a-zA-Z_][\w:.-]*/y, attrWord=/[^\s"'<>/=]+/y;
  function endAt(source,i,needle){const end=source.indexOf(needle,i);return end<0?source.length:end+needle.length;}
  function lineEnd(source,i,stopPhp=false){let j=i;while(j<source.length&&source[j]!=='\n'&&source[j]!=='\r'&&!(stopPhp&&source.startsWith('?>',j)))j++;return j;}
  function quoted(source,i,q){let j=i+1;while(j<source.length){if(source[j]==='\\'){j=Math.min(j+2,source.length);continue;}if(source[j++]===q)break;}return j;}
  // A bounded lexical scanner, not a compiler or formatter: preserves every byte of text.
  function lexCode(source,lang,stopPhp=false,start=0){
    const c=collector();let i=start,depth=0,previous='';
    const css=lang==='css'||lang==='scss',scss=lang==='scss',php=lang==='php',js=lang==='javascript',json=lang==='json';
    function take(type,end){const v=source.slice(i,end);c.add(type,v);if(type!=='plain'&&type!=='comment')previous=v;i=end;}
    while(i<source.length){
      if(stopPhp&&source.startsWith('?>',i))break;
      const ch=source[i],next=source[i+1];
      let m=sticky(space,source,i);if(m){take('plain',i+m.length);continue;}
      if(source.startsWith('/*',i)&&!json){take('comment',endAt(source,i+2,'*/'));continue;}
      if((js||php||scss)&&source.startsWith('//',i)){take('comment',lineEnd(source,i,stopPhp));continue;}
      if(php&&ch==='#'&&next!=='['){take('comment',lineEnd(source,i,stopPhp));continue;}
      if(ch==='"'||ch==="'"||(js&&ch.charCodeAt(0)===96)){take('string',quoted(source,i,ch));continue;}
      if(php&&source.startsWith('<<<',i)){
        const header=source.slice(i,lineEnd(source,i)).match(/^<<<[ \t]*['"]?([A-Za-z_]\w*)['"]?[ \t]*$/);
        if(header){let j=lineEnd(source,i);while(j<source.length){while(source[j]==='\r'||source[j]==='\n')j++;const end=lineEnd(source,j);if(source.slice(j,end).trim().replace(/;$/,'')===header[1]){j=end;break;}j=end;}take('string',j);continue;}
      }
      if(php&&source.startsWith('<?',i)){m=sticky(/<\?(?:php|=)?/iy,source,i);take('directive',i+m.length);continue;}
      if(php&&source.startsWith('?>',i)){take('directive',i+2);continue;}
      if((php||scss)&&ch==='$'){
        m=sticky(identifier,source,i);if(m&&m.length>1){take('variable',i+m.length);continue;}
      }
      if(css&&ch==='@'){m=sticky(cssWord,source,i+1);if(m){take('directive',i+1+m.length);continue;}}
      if(css&&ch==='#'){m=sticky(/#[a-fA-F0-9]{3,8}(?![\w-])/y,source,i);if(m&&depth){take('constant',i+m.length);continue;}m=sticky(cssWord,source,i+1);if(m){take('selector',i+1+m.length);continue;}}
      if(css&&ch==='.'&&next&&!/\d/.test(next)){m=sticky(cssWord,source,i+1);if(m){take('selector',i+1+m.length);continue;}}
      m=sticky(number,source,i);if(m){take('number',i+m.length);continue;}
      if(js&&ch==='/'&&(!previous||['=','(',':',',','[','return','=>','!','?','{',';'].includes(previous))){
        let j=i+1,cl=false,done=false;for(;j<source.length&&source[j]!=='\n'&&source[j]!=='\r';j++){
          if(source[j]==='\\'){j++;continue;}if(source[j]==='[')cl=true;else if(source[j]===']')cl=false;else if(source[j]==='/'&&!cl){j++;while(/[a-z]/i.test(source[j]??''))j++;done=true;break;}
        }if(done){take('string',j);continue;}
      }
      m=sticky(css?cssWord:identifier,source,i);
      if(m){
        let after=i+m.length;while(after<source.length&&/\s/.test(source[after]))after++;
        const word=php?m.toLowerCase():m;
        const type=constants.has(m)?'constant':wordsets[lang]?.has(word)?'keyword':
          css&&depth&&source[after]===':'?'property':css&&depth===0&&source[after]!=='('?'selector':
          source[after]==='('?'function':css&&m.startsWith('--')?'variable':'plain';
        take(type,i+m.length);continue;
      }
      if(ch==='{')depth++;else if(ch==='}')depth=Math.max(0,depth-1);
      const op=sticky(/(?:===|!==|=>|->|::|\?\?|\?\.|\+\+|--|&&|\|\||==|!=|<=|>=|[=+\-*\/%!?&|^~<>])/y,source,i);
      if(op){take('operator',i+op.length);continue;}
      take('[]{}(),;:.'.includes(ch)?'punctuation':'plain',i+1);
    }
    return {tokens:c.tokens,end:i};
  }
  function lexMarkup(source){
    const c=collector();let i=0;
    while(i<source.length){
      if(source.startsWith('<!--',i)){const j=endAt(source,i+4,'-->');c.add('comment',source.slice(i,j));i=j;continue;}
      if(source.startsWith('<?',i)){
        const opening=sticky(/<\?(?:php|=)?/iy,source,i);c.add('directive',opening);const r=lexCode(source,'php',true,i+opening.length);c.append(r.tokens);i=r.end;if(source.startsWith('?>',i)){c.add('directive','?>');i+=2;}continue;
      }
      if(/^<!doctype\b/i.test(source.slice(i,i+10))){const j=endAt(source,i+2,'>');c.add('directive',source.slice(i,j));i=j;continue;}
      if(source[i]==='<'&&(/[A-Za-z]/.test(source[i+1]??'')||(source[i+1]==='/'&&/[A-Za-z]/.test(source[i+2]??'')))){
        const close=source[i+1]==='/',prefix=close?'</':'<';c.add('punctuation',prefix);i+=prefix.length;
        const name=sticky(tagWord,source,i);c.add('tag',name);i+=name.length;let self=false;
        while(i<source.length){
          let m=sticky(space,source,i);if(m){c.add('plain',m);i+=m.length;continue;}
          if(source.startsWith('/>',i)){c.add('punctuation','/>');i+=2;self=true;break;}
          if(source[i]==='>'){c.add('punctuation','>');i++;break;}
          if(source[i]==='"'||source[i]==="'"){const j=quoted(source,i,source[i]);c.add('string',source.slice(i,j));i=j;continue;}
          if(source[i]==='='){c.add('operator','=');i++;continue;}
          m=sticky(attrWord,source,i);if(m){c.add('attribute',m);i+=m.length;continue;}
          c.add('plain',source[i++]);
        }
        const lower=name.toLowerCase();
        if(!close&&!self&&(lower==='script'||lower==='style')){
          const match=new RegExp('</'+lower+'\\s*>','ig');match.lastIndex=i;const found=match.exec(source),j=found?.index??source.length;
          c.append(lexCode(source.slice(i,j),lower==='script'?'javascript':'css').tokens);i=j;
        }
        continue;
      }
      if(source[i]==='&'){const entity=sticky(/&(?:#[xX][0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]+);/y,source,i);if(entity){c.add('entity',entity);i+=entity.length;continue;}}
      let j=i+1;while(j<source.length&&source[j]!=='<'&&source[j]!=='&')j++;c.add('plain',source.slice(i,j));i=j;
    }
    return c.tokens;
  }
  function normalize(value){const s=String(value??'').trim().toLowerCase();return aliases.get(s)??s;}
  function tokenize(input,language){
    const source=String(input??''),lang=normalize(language);if(source.length>LIMIT)return plain(source);
    try{
      let result;
      if(custom.has(lang))result=custom.get(lang)(source);
      else if(lang==='html'||(lang==='php'&&/<\?(?:php|=)?/i.test(source)))result=lexMarkup(source);
      else if(['css','scss','javascript','php','json'].includes(lang))result=lexCode(source,lang).tokens;
      else return plain(source);
      if(!Array.isArray(result)||result.length>TOKENS||result.some(t=>!t||!types.has(t.type)||typeof t.value!=='string')||result.map(t=>t.value).join('')!==source)return plain(source);
      return result;
    }catch{return plain(source);}
  }
  function register(name,lexer){const lang=normalize(name);if(!/^[a-z][a-z0-9-]*$/.test(lang)||['html','css','scss','javascript','php','json'].includes(lang)||typeof lexer!=='function'||custom.has(lang))return false;custom.set(lang,lexer);return true;}
  function highlight(element,language){
    if(!(element instanceof Element)||!['CODE','PRE'].includes(element.tagName))return false;
    const source=element.textContent??'',tokens=tokenize(source,language??element.getAttribute('data-es-language')),doc=element.ownerDocument,frag=doc.createDocumentFragment();
    for(const t of tokens){if(t.type==='plain')frag.append(doc.createTextNode(t.value));else{const span=doc.createElement('span');span.className='es-syntax-'+t.type;span.textContent=t.value;frag.append(span);}}
    element.replaceChildren(frag);element.classList.add('es-code');return true;
  }
  ns.syntax=Object.freeze({tokenize,highlight,register});
  const boot=()=>document.querySelectorAll('code[data-es-language]').forEach(e=>highlight(e));
  if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();}
})();

;
const api = globalThis.EnderStyle.syntax;
export default api;
export const tokenize = api.tokenize;
export const highlight = api.highlight;
export const register = api.register;
