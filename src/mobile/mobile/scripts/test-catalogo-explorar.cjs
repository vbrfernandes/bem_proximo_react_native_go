/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function carregar(arquivo, deps) {
  const exports = {};
  const codigo = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', arquivo), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(codigo, { exports, AbortController, setTimeout, clearTimeout, require: nome => {
    if (!(nome in deps)) throw new Error(`Dependência ausente: ${nome}`);
    return deps[nome];
  } });
  return exports;
}

const tick=()=>new Promise(setImmediate);
function painel(consulta) {
 const estados=[],efeitos=[];let indice=0,indiceEfeito=0;const jsx=(type,props)=>({type,props});
 let props={visivel:true,filtros:{tipo:'pedido',categoria:'Alimentos',prioridade:'Todas',local:'BH',ordem:'titulo'},onFechar:()=>{},onAplicar:()=>{},onLimpar:()=>{}};
 const api=carregar('modules/explorar/FiltrosExplorar.tsx',{
  react:{useState:v=>{const i=indice++;if(!(i in estados))estados[i]=v;return[estados[i],v=>{estados[i]=typeof v==='function'?v(estados[i]):v;}];},useEffect:(fn,deps)=>{const i=indiceEfeito++;const velho=efeitos[i];if(!velho||deps.some((d,j)=>d!==velho.deps[j])){velho?.limpar?.();efeitos[i]={deps,fn,pendente:true};}}},
  'react/jsx-runtime':{jsx,jsxs:jsx},
  'react-native':{Modal:'Modal',Pressable:'Pressable',ScrollView:'ScrollView',Text:'Text',TextInput:'TextInput',View:'View',StyleSheet:{create:x=>x}},
  '@/components/ui/AppButton':{AppButton:'AppButton'},'@/styles/tokens':{UI:{},spacing:{}},
  '@/modules/publicacao/services/publicacoes':{listarCategorias:consulta},
 });
 function render(){indice=indiceEfeito=0;const exterior=api.default(props);return exterior?exterior.type(exterior.props):null;}
 function todos(n,p){if(!n||typeof n!=='object')return[];return [...(p(n)?[n]:[]),...[n.props?.children].flat(Infinity).flatMap(c=>todos(c,p))];}
 return{api,render,efeitos:()=>{render();for(const e of efeitos)if(e.pendente){e.pendente=false;e.limpar=e.fn();}},fechar:()=>{for(const e of efeitos)e.limpar?.();props={...props,visivel:false};},texto:()=>todos(render(),n=>n.type==='Text').map(n=>[n.props.children].flat(Infinity).join('')).join(' '),botao:label=>todos(render(),n=>n.type==='Pressable'&&todos(n,c=>c.type==='Text').some(c=>c.props.children===label))[0]?.props};
}
test('troca entre pedidos, ofertas e campanhas preserva categoria e demais filtros',()=>{
 const {api}=painel(()=>Promise.resolve([]));const f={tipo:'pedido',categoria:'Alimentos',prioridade:'ALTA',local:'BH',ordem:'titulo'};
 for(const tipo of ['oferta','campanha','todos']){const novo=api.alterarTipoFiltro(f,tipo);assert.equal(novo.categoria,'Alimentos');assert.equal(novo.local,'BH');assert.equal(novo.prioridade,'ALTA');}
 assert.equal(api.alterarTipoFiltro(f,'instituicao').categoria,'Todas');
 assert.equal(api.alterarTipoFiltro({...f,tipo:'instituicao',categoria:'ONG'},'pedido').categoria,'Todas');
});
test('catálogo real apresenta carregamento, resposta e categoria antiga sem limpar seleção',async()=>{
 let resolver;const t=painel(()=>new Promise(r=>{resolver=r;}));t.efeitos();assert.match(t.texto(),/Carregando/);
 resolver([{id:'uuid',nome:'Roupas'}]);await tick();assert.match(t.texto(),/Roupas/);assert.match(t.texto(),/Alimentos/);t.fechar();assert.equal(t.render(),null);
});
test('erro permite nova tentativa e catálogo vazio é explícito',async()=>{
 let chamadas=0;const t=painel(()=>++chamadas===1?Promise.reject(new Error('rede')):Promise.resolve([]));t.efeitos();await tick();assert.match(t.texto(),/Não foi possível/);
 t.botao('Tentar novamente').onPress();t.efeitos();await tick();assert.match(t.texto(),/Nenhuma categoria/);assert.equal(chamadas,2);t.fechar();
});
test('fechar aborta somente a consulta atual e descarta resposta tardia',async()=>{
 let resolver,signal;const t=painel((_atualizar,s)=>{signal=s;return new Promise(r=>{resolver=r;});});t.efeitos();t.fechar();assert.equal(signal.aborted,true);
 resolver([{id:'uuid',nome:'Obsoleto'}]);await tick();assert.equal(t.render(),null);
});
