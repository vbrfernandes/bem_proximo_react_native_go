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
const registro = {
  id: '550e8400-e29b-41d4-a716-446655440001', publicacao_id: '550e8400-e29b-41d4-a716-446655440002',
  conversa_id: '550e8400-e29b-41d4-a716-446655440003', versao: 2, status: 'AGUARDANDO_ENTREGA',
  forma_entrega: 'Retirada combinada', data_combinada: '2026-12-01', observacao: '',
  doador_id: 'conta', donatario_id: 'outra', itens: [], participantes: [], iniciada_em: '2026-11-28T00:00:00Z',
};
function servico(requisitar = async () => ({ok:true, dados:registro})) {
 return carregar('modules/doacoes/service.ts', {
  react: {}, 'expo-router': {}, '@/modules/autenticacao/contexts/SessaoContext': {},
  '@/modules/autenticacao/services/apiPerfil': { requisitar },
  '@/modules/autenticacao/services/supabaseClient': {supabase:{auth:{getSession:async()=>({data:{session:{access_token:'fixture'}}})}}},
 });
}
test('entrega e cancelamento enviam acordo preservado e versão original', async () => {
 let body;
 const s = servico(async (_p, o) => { body=JSON.parse(o.body); return {ok:true,dados:registro}; });
 for (const status of ['AGUARDANDO_CONFIRMACAO','CANCELADA']) {
  await s.alterarDoacao(registro,status);
  assert.equal(body.forma_entrega,registro.forma_entrega);
  assert.equal(body.data_combinada,registro.data_combinada);
  assert.equal(body.versao_esperada,2);
 }
});
test('conflito não é apresentado como sucesso', async () => {
 const s=servico(async()=>({ok:false,erro:{codigo:'DONATION_CONFLICT'}}));
 await assert.rejects(s.alterarDoacao(registro,'CANCELADA'),/Recarregue/);
});
test('etapas concluídas e canceladas não permanecem em andamento', () => {
 const s=servico();
 for(let i=0;i<4;i++) assert.equal(s.situacaoEtapaDoacao('CONCLUIDA',3,i),'Concluído');
 assert.equal(s.situacaoEtapaDoacao('CANCELADA',1,0),'Concluído');
 for(let i=1;i<4;i++) assert.equal(s.situacaoEtapaDoacao('CANCELADA',1,i),'Cancelado');
});
function encontrar(no, predicado) {
 if (!no || typeof no !== 'object') return;
 if(predicado(no)) return no;
 for(const filho of [no.props?.children].flat(Infinity)) { const achado=encontrar(filho,predicado); if(achado)return achado; }
}
function tela(arquivo, overrides={}, feedback={enviando:false,enviado:false,enviar:async()=>{}}) {
 const estados=[],refs=[],navegacoes=[],alertas=[]; let indice=0,ref=0,limpar;
 const jsx=(type,props,key)=>({type,props,key});
 let atual={...registro};
 const react={useCallback:f=>f,useRef:v=>{const i=ref++;return refs[i]??(refs[i]={current:v});},useState:v=>{
  const i=indice++; if(!(i in estados)) estados[i]=v;
  return [estados[i],v=>{estados[i]=typeof v==='function'?v(estados[i]):v;}];
 }};
 const api=carregar(arquivo,{
  react, 'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'Fragment'},
  'expo-router':{useFocusEffect:cb=>{if(!limpar)limpar=cb();},useLocalSearchParams:()=>({id:registro.id,publicacaoId:registro.publicacao_id,conversaId:registro.conversa_id}),router:{canGoBack:()=>true,back:()=>navegacoes.push('back'),replace:r=>navegacoes.push(r),push:r=>navegacoes.push(r)}},
  'expo-crypto':{randomUUID:()=>registro.id}, 'expo-symbols':{SymbolView:'SymbolView'},
  'react-native':{Alert:{alert:(...a)=>alertas.push(a)},StyleSheet:{create:x=>x},Platform:{OS:'ios'},Image:'Image',ScrollView:'ScrollView',KeyboardAvoidingView:'KeyboardAvoidingView',Pressable:'Pressable',Text:'Text',TextInput:'TextInput',View:'View'},
  'react-native-safe-area-context':{SafeAreaView:'SafeAreaView'},
  '@/components/ui/AppButton':{AppButton:'AppButton'},
  '@/components/ui/FormularioFeedback':{CampoFeedback:'CampoFeedback',FormularioFeedback:'FormularioFeedback',estilosFeedback:{}},
  '@/modules/autenticacao/contexts/SessaoContext':{useSessao:()=>({sessao:{user:{id:'conta'}}})},
  '@/modules/mensagens/components/Avatar':{Avatar:'Avatar'},
  '@/modules/mensagens/services/conversas':{},
  '@/modules/doacoes/service':{...servico(),useDoacoes:()=>({doacoes:[atual],recarregar:()=>{}}),...overrides},
  '@/modules/feedback/service':{useContextoAvaliacao:()=>({contexto:{pode_avaliar:true}}),useEnvioFeedback:()=>feedback,avaliar:async()=>({id:'avaliacao'})},
  '@/modules/feedback/AvaliacaoEnviada':{AvaliacaoEnviada:'AvaliacaoEnviada'},
  '@/styles/tokens':{UI:{},spacing:{}},'./doacoes.styles':{styles:{}},
  '@/assets/images/bem_proximo_imagens/logo_bem_proximo.png':0,
 });
 return {navegacoes,alertas,atualizar:d=>{atual=d;},limpar:()=>limpar?.(),render:()=>{indice=ref=0;return api.default();}, renderFilho:()=>{indice=ref=0;const outer=api.default();indice=ref=0;return outer.type();}};
}
test('pular avaliação concluída vai ao histórico sem enviar feedback',()=>{
 const t=tela('app/doacoes/[id]/avaliar.tsx');t.atualizar({...registro,status:'CONCLUIDA'});
 const telaAtual=t.renderFilho();
 assert.equal(encontrar(telaAtual.props.rodape,n=>n.type==='AppButton').props.disabled,false);
 encontrar(telaAtual.props.rodape,n=>n.type==='Pressable').props.onPress();
 assert.deepEqual(t.navegacoes,['/principal/perfil/historico']);assert.equal(t.alertas.length,0);
});
test('editor envia snapshot original depois de recarga concorrente e mantém rascunho após conflito',async()=>{
 let enviado;
 const t=tela('modules/doacoes/screens/DetalhesDoacaoScreen.tsx',{alterarDoacao:async(d)=>{enviado=d;throw new Error('Conflito');}});
 encontrar(t.render(),n=>n.props?.title==='Alterar combinação').props.onPress();
 t.atualizar({...registro,versao:3,forma_entrega:'Entrega combinada'});
 encontrar(t.render(),n=>n.props?.title==='Salvar combinação').props.onPress();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(enviado.versao,2);assert.equal(enviado.forma_entrega,'Retirada combinada');
 assert.ok(encontrar(t.render(),n=>n.props?.title==='Salvar combinação'));
});
test('início pendente não navega depois de invalidar o contexto',async()=>{
 let resolver; const pendente=new Promise(resolve=>{resolver=resolve;});
 const t=tela('modules/doacoes/screens/InicioDoacaoScreen.tsx', {contextoDoacao:()=>pendente});
 t.renderFilho();t.limpar();resolver({doacao_id:registro.id,itens:[]});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(t.navegacoes,[]);
});

test('avaliação só confirma depois da persistência e bloqueia campos enquanto envia',async()=>{
 let resolver;const pendente=new Promise(r=>{resolver=r;});
 const feedback={enviando:false,enviado:false,enviar:async()=>{feedback.enviando=true;await pendente;feedback.enviado=true;feedback.enviando=false;}};
 const t=tela('app/doacoes/[id]/avaliar.tsx',{},feedback);t.atualizar({...registro,status:'CONCLUIDA'});
 encontrar(t.renderFilho(),n=>n.props?.accessibilityLabel==='5 estrelas').props.onPress();
 encontrar(t.renderFilho().props.rodape,n=>n.type==='AppButton').props.onPress();
 const durante=t.renderFilho();assert.equal(durante.props.sucesso,undefined);
 assert.equal(encontrar(durante,n=>n.props?.accessibilityLabel==='5 estrelas').props.disabled,true);
 assert.equal(encontrar(durante,n=>n.type==='CampoFeedback').props.editable,false);
 resolver();await new Promise(r=>setImmediate(r));
 assert.match(t.renderFilho().props.sucesso,/registrada com sucesso/);assert.deepEqual(t.navegacoes,[]);
 encontrar(t.renderFilho().props.rodape,n=>n.type==='Pressable').props.onPress();assert.deepEqual(t.navegacoes,['/principal/perfil/historico']);
});
