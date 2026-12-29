import {test} from 'node:test';
import assert from 'node:assert/strict';
await import('../Src/Js/Syntax.js');
const {tokenize,register}=globalThis.EnderStyle.syntax;
const samples={
 html:'<!doctype html>\n<!-- x -->\n<nav class="es-navbar" aria-label="Menu">&amp;<a href="#x">Lien</a></nav><script>const x = "<img onerror=alert(1)>";</script><style>.x { color: #fff; }</style>',
 css:'.es-nav { color: #fff; --test: 1rem; } /* foo */',
 scss:'@use "theme"; $accent: #6f42c1; .card { color: $accent; // commentaire\n  padding: 2rem; }',
 javascript:'const message = "a//b"; // comment\nfunction run(x){ return x >= 42 ? true : false; }\nconst re = /[a-z\\/]+/gi;',
 php:'<?php\n// commentaire\nfunction hello(string $name): string { return "Bonjour {$name}"; }\n$ok = true; ?> <p><?= htmlspecialchars($name) ?></p>',
 json:'{"hello": true, "count": 42, "list": [null, "x"]}'
};
test('lexer preserves all characters, including Unicode, malformed inputs and embedded languages',()=>{
 for(const [lang,code] of Object.entries(samples)){
  for(const sample of [code,code+'\r\n😀 漢字',code.slice(0,-7),'<!--x','"unfinished','', '  \t\r\n']){
   assert.equal(tokenize(sample,lang).map(t=>t.value).join(''),sample,lang);
  }
  assert.ok(tokenize(code,lang).some(t=>t.type!=='plain'),lang);
 }
 const markup=tokenize(samples.html,'html');
 assert.ok(markup.some(t=>t.type==='tag'&&t.value==='nav'));
 assert.ok(markup.some(t=>t.type==='attribute'&&t.value==='class'));
 assert.ok(markup.some(t=>t.type==='keyword'&&t.value==='const'));
 const php=tokenize(samples.php,'php');assert.ok(php.some(t=>t.type==='variable'&&t.value==='$name'));
 assert.ok(tokenize(samples.scss,'scss').some(t=>t.type==='variable'&&t.value==='$accent'));
});
test('comments and strings are not interpreted as markup or keywords',()=>{
 const t=tokenize('const a="<script>let</script>"; // let\n/* const */ let b=42;','js');
 assert.ok(t.some(x=>x.type==='string'&&x.value==='"<script>let</script>"'));
 assert.ok(t.some(x=>x.type==='comment'&&x.value.includes('let')));
 assert.equal(t.filter(x=>x.type==='keyword'&&x.value==='let').length,1);
});
test('unknown, oversized and invalid custom lexers fall back to original text',()=>{
 const input='x\n<svg onload=alert(1)>';
 assert.deepEqual(tokenize(input,'unknown'),[{type:'plain',value:input}]);
 const long='x'.repeat(250001);assert.deepEqual(tokenize(long,'html'),[{type:'plain',value:long}]);
 assert.equal(register('demo-language',s=>[{type:'keyword',value:s}]),true);
 assert.equal(tokenize('demo','demo-language')[0].type,'keyword');
 assert.equal(register('html',()=>[]),false);
 assert.equal(register('broken-language',()=>[{type:'evil',value:'x'}]),true);
 assert.deepEqual(tokenize(input,'broken-language'),[{type:'plain',value:input}]);
});
test('bounded pathological code completes and preserves text',()=>{
 const s='< '.repeat(40000)+'/*'+ 'x'.repeat(10000);const start=performance.now();
 assert.equal(tokenize(s,'html').map(x=>x.value).join(''),s);
 assert.ok(performance.now()-start<3000);
});
