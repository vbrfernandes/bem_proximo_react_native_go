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
test('etapas concluídas não permanecem em andamento', () => {
 const s=servico();
 for(let i=0;i<4;i++) assert.equal(s.situacaoEtapaDoacao('CONCLUIDA',3,i),'Concluído');
});
function encontrar(no, predicado) {
 if (!no || typeof no !== 'object') return;
 if(predicado(no)) return no;
 for(const filho of [no.props?.children].flat(Infinity)) { const achado=encontrar(filho,predicado); if(achado)return achado; }
}
function tela(arquivo, overrides={}, feedback={enviando:false,enviado:false,enviar:async()=>{}}, podeAvaliar=true) {
 const estados=[],refs=[],navegacoes=[],alertas=[]; let indice=0,ref=0,limpar;
 const jsx=(type,props,key)=>({type,props,key});
 let atual={...registro};
 const react={useMemo:f=>f(),useCallback:f=>f,useRef:v=>{const i=ref++;return refs[i]??(refs[i]={current:v});},useState:v=>{
  const i=indice++; if(!(i in estados)) estados[i]=v;
  return [estados[i],v=>{estados[i]=typeof v==='function'?v(estados[i]):v;}];
 }};
 const api=carregar(arquivo,{
  react, 'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'Fragment'},
  'expo-router':{useFocusEffect:cb=>{if(!limpar)limpar=cb();},useLocalSearchParams:()=>({id:registro.id,publicacaoId:registro.publicacao_id,conversaId:registro.conversa_id}),router:{canGoBack:()=>true,back:()=>navegacoes.push('back'),replace:r=>navegacoes.push(r),push:r=>navegacoes.push(r)}},
  'expo-crypto':{randomUUID:()=>registro.id}, 'expo-symbols':{SymbolView:'SymbolView'},
  'react-native':{Alert:{alert:(...a)=>alertas.push(a)},StyleSheet:{create:x=>x},Platform:{OS:'ios'},Image:'Image',ScrollView:'ScrollView',KeyboardAvoidingView:'KeyboardAvoidingView',Pressable:'Pressable',Text:'Text',TextInput:'TextInput',View:'View'},
  'react-native-safe-area-context':{SafeAreaView:'SafeAreaView'},
  '@/components/navigation/AppHeader':{AppHeader:'AppHeader'},
  '@/modules/publicacao/components/FotoPublicacaoImagem':{FotoPublicacaoImagem:'FotoPublicacaoImagem'},
  '@/components/ui/AppButton':{AppButton:'AppButton'},
  '@/components/ui/FormularioFeedback':{CampoFeedback:'CampoFeedback',FormularioFeedback:'FormularioFeedback',estilosFeedback:{}},
  '@/modules/autenticacao/contexts/SessaoContext':{useSessao:()=>({sessao:{user:{id:'conta'}}})},
  '@/modules/mensagens/components/Avatar':{Avatar:'Avatar'},
  '@/modules/mensagens/services/conversas':{},
  '@/modules/doacoes/service':{...servico(),useDoacoes:()=>({doacoes:[atual],recarregar:()=>{}}),...overrides},
  '@/modules/feedback/service':{useContextoAvaliacao:()=>({contexto:{pode_avaliar:podeAvaliar}}),useEnvioFeedback:()=>feedback,avaliar:async()=>({id:'avaliacao'})},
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
test('conflito preserva rascunho e exige revisão explícita antes de salvar com nova versão',async()=>{
 const enviados=[];
 const t=tela('modules/doacoes/screens/DetalhesDoacaoScreen.tsx',{alterarDoacao:async(d,_s,dados)=>{enviados.push({d,dados});if(enviados.length===1)throw new Error('Conflito');}});
 encontrar(t.render(),n=>n.props?.title==='Alterar combinação').props.onPress();
 encontrar(t.render(),n=>n.props?.accessibilityLabel==='Data combinada').props.onChangeText('03/12/2026');
 encontrar(t.render(),n=>n.props?.title==='Salvar combinação').props.onPress();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(enviados[0].d.versao,2);
 t.atualizar({...registro,versao:3,forma_entrega:'Entrega combinada',data_combinada:'2026-12-02'});
 assert.equal(encontrar(t.render(),n=>n.props?.title==='Salvar combinação').props.disabled,true);
 encontrar(t.render(),n=>n.props?.title==='Salvar combinação').props.onPress();assert.equal(enviados.length,1);
 encontrar(t.render(),n=>n.props?.title==='Revisar dados atualizados').props.onPress();
 const alerta=t.alertas.at(-1);assert.match(alerta[1],/Entrega combinada, 02\/12\/2026/);assert.match(alerta[1],/Retirada combinada, 03\/12\/2026/);
 alerta[2].find(b=>b.text==='Reaplicar rascunho').onPress();assert.equal(enviados.length,1);
 assert.equal(encontrar(t.render(),n=>n.props?.title==='Salvar combinação').props.disabled,false);
 encontrar(t.render(),n=>n.props?.title==='Salvar combinação').props.onPress();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(enviados[1].d.versao,3);assert.equal(enviados[1].dados.data_combinada,'2026-12-03');assert.equal(enviados[1].dados.forma_entrega,'Retirada combinada');
});
test('nova atualização enquanto revisa não autoriza sobrescrita automática',()=>{
 const t=tela('modules/doacoes/screens/DetalhesDoacaoScreen.tsx');
 encontrar(t.render(),n=>n.props?.title==='Alterar combinação').props.onPress();
 t.atualizar({...registro,versao:3});encontrar(t.render(),n=>n.props?.title==='Revisar dados atualizados').props.onPress();
 t.atualizar({...registro,versao:4});t.alertas.at(-1)[2].find(b=>b.text==='Reaplicar rascunho').onPress();
 assert.equal(encontrar(t.render(),n=>n.props?.title==='Salvar combinação').props.disabled,true);
 t.atualizar({...registro,versao:5,status:'AGUARDANDO_CONFIRMACAO'});assert.equal(encontrar(t.render(),n=>n.props?.title==='Salvar combinação'),undefined);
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

test('cancelamento sem acordo ou após combinação não inventa etapas nem entrega',()=>{
 const t=tela('modules/doacoes/screens/DetalhesDoacaoScreen.tsx');
 for(const acordo of [{forma_entrega:'',data_combinada:''},{forma_entrega:registro.forma_entrega,data_combinada:registro.data_combinada}]){
  t.atualizar({...registro,...acordo,status:'CANCELADA'});
  const arvore=t.render();
  assert.ok(encontrar(arvore,n=>n.props?.children==='Doação cancelada. A etapa anterior ao cancelamento não está disponível no histórico.'));
  assert.ok(encontrar(arvore,n=>n.props?.children==='Doação cancelada. Não é possível alterar a combinação.'));
  assert.equal(encontrar(arvore,n=>n.props?.children==='Entrega registrada. A combinação está preservada no histórico.'),undefined);
  assert.equal(encontrar(arvore,n=>n.props?.children==='Cancelado'),undefined);
  assert.equal(encontrar(arvore,n=>n.props?.title==='Alterar combinação'),undefined);
 }
 for(const status of ['AGUARDANDO_CONFIRMACAO','CONCLUIDA']){
  t.atualizar({...registro,status});
  assert.ok(encontrar(t.render(),n=>n.props?.children==='Entrega registrada. A combinação está preservada no histórico.'));
 }
});

for (const enviado of [false, true]) {
 test(`cabeçalho da avaliação indisponível vai ao histórico (enviado=${enviado})`, () => {
  const t = tela('app/doacoes/[id]/avaliar.tsx', {}, {enviando:false,enviado,enviar:async()=>{}}, false);
  t.atualizar({...registro,status:'CONCLUIDA'});
  t.renderFilho().props.voltar();
  assert.deepEqual(t.navegacoes, ['/principal/perfil/historico']);
 });
}
test('cabeçalho da avaliação disponível e doação ausente preserva retorno pela pilha', () => {
 for (const status of ['CONCLUIDA', 'AGUARDANDO_ENTREGA']) {
  const t = tela('app/doacoes/[id]/avaliar.tsx');
  t.atualizar({...registro,status});
  t.renderFilho().props.voltar();
  assert.deepEqual(t.navegacoes, ['back']);
 }
});
test('detalhes da doação usa a capa da publicação e preserva ausência de foto',()=>{
 const t=tela('modules/doacoes/screens/DetalhesDoacaoScreen.tsx');
 t.atualizar({...registro,foto_capa_id:'foto-real'});
 let foto=encontrar(t.render(),n=>n.type==='FotoPublicacaoImagem');
 assert.equal(foto.props.publicacaoId,registro.publicacao_id);
 assert.equal(foto.props.fotoId,'foto-real');
 assert.equal(foto.props.metadadosDisponiveis,true);
 t.atualizar({...registro,foto_capa_id:null});
 foto=encontrar(t.render(),n=>n.type==='FotoPublicacaoImagem');
 assert.equal(foto.props.fotoId,undefined);
 assert.equal(foto.props.metadadosDisponiveis,true);
});
