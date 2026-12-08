const { test } = require('node:test');
const assert = require('node:assert/strict');
const { runtime, todos, pendente, tick } = require('./helpers/hook-runtime.cjs');

test('CEP mantém o callback atual, edições manuais e descarta CEP antigo/incompleto', async () => {
  const chamadas = [], preenchimentos = [];
  const h = runtime('modules/enderecos/hooks/useBuscaCep.ts', 'useBuscaCep', {
    somenteNumeros: (v) => v.replace(/\D/g, ''),
    buscarEnderecoPorCep: (cep) => {
      const p = pendente(); chamadas.push({ cep, ...p }); return p.promise;
    },
  });
  const primeiro = (v) => preenchimentos.push({ callback: 'antigo', ...v });
  const atual = (v) => preenchimentos.push({ callback: 'atual', ...v });
  h.render(primeiro).aoDigitarCep('30110-000', '');
  h.render(atual).aoEditarCampo('bairro');
  chamadas[0].resolve({ cidade: 'BH', estado: 'MG', bairro: 'não sobrescrever' });
  await tick();
  assert.equal(preenchimentos.at(-1).callback, 'atual');
  assert.equal(preenchimentos.at(-1).bairro, undefined);
  assert.equal(h.render(atual).status, 'encontrado');
  h.render(atual).aoDigitarCep('20000-000', '30110-000');
  h.render(atual).aoDigitarCep('40000-000', '20000-000');
  chamadas[2].resolve({ cidade: 'Salvador' });
  await tick();
  chamadas[1].resolve({ cidade: 'Resposta atrasada' });
  await tick();
  assert.equal(preenchimentos.at(-1).cidade, 'Salvador');
  h.render(atual).aoDigitarCep('50000-000', '40000-000');
  h.render(atual).aoDigitarCep('5000', '50000-000');
  const total = preenchimentos.length;
  chamadas[3].resolve({ cidade: 'Não aplicar' });
  await tick();
  assert.equal(preenchimentos.length, total);
  assert.equal(h.render(atual).status, 'ocioso');
  h.render(atual).aoDigitarCep('60000-000', '5000');
  h.desmontar();
  chamadas[4].resolve({ cidade: 'Após desmontagem' });
  await tick();
  assert.equal(h.atrasadas, 0);
});

test('catálogo/endereço carregam em paralelo, retry invalida resposta antiga e desmontagem', async () => {
  const categorias = [], enderecos = [];
  const h = runtime('modules/publicacao/hooks/useDadosPublicacao.ts', 'useDadosPublicacao', {
    listarCategorias: () => { const p = pendente(); categorias.push(p); return p.promise; },
    listarEnderecos: () => { const p = pendente(); enderecos.push(p); return p.promise; },
  });
  assert.equal(h.render().carregando, true);
  assert.equal(categorias.length, 1);
  assert.equal(enderecos.length, 1);
  h.render().recarregar(); h.render();
  categorias[1].resolve([{ id: 'real' }]); enderecos[1].reject(new Error('Offline'));
  await tick();
  assert.equal(h.render().categorias[0].id, 'real');
  assert.equal(h.render().erroEnderecos, 'Offline');
  categorias[0].resolve([{ id: 'antiga' }]); enderecos[0].resolve([]);
  await tick();
  assert.equal(h.render().categorias[0].id, 'real');
  h.render().recarregar(); h.render(); h.desmontar();
  categorias[2].resolve([]); enderecos[2].resolve([]);
  await tick(); assert.equal(h.atrasadas, 0);
});

for (const [arquivo, nome] of [['oferta/OfertaScreen.tsx', 'OfertaScreen'], ['campanha/CampanhaScreen.tsx', 'CampanhaScreen']]) {
  test(`${nome}: normaliza categoria com catálogo válido e preserva rascunho no retry/bloqueio`, () => {
    let carregando = true, erroCategorias = null, bloqueado = false;
    const h = runtime(`modules/publicacao/screens/${arquivo}`, nome, {
      useLocalSearchParams: () => ({ categoria: 'removida' }),
      useDadosPublicacao: () => ({ carregando, erroCategorias, categorias: [{ id: 'valida' }], enderecos: [] }),
      useEnvioPublicacao: () => ({ formularioBloqueado: bloqueado, fotos: [], camposApi: {} }),
      itemVazio: (categoriaId) => ({ chave: 'item', categoriaId }),
      useSaidaComConfirmacao: () => () => {},
      temErros: (e) => Object.keys(e).length > 0,
      TituloPublicacao: 'TituloPublicacao', CamposOferta: 'CamposOferta', CamposCampanha: 'CamposCampanha',
      SeletorFotosPublicacao: 'SeletorFotosPublicacao', AvisoPublicacao: 'AvisoPublicacao',
    });
    h.render();
    carregando = false; erroCategorias = 'Falha de rede'; h.render();
    erroCategorias = null; bloqueado = true;
    let campos = todos(h.render(), (n) => n.type === 'CamposOferta' || n.type === 'CamposCampanha')[0];
    assert.equal((campos.props.formulario ?? campos.props).itens[0].categoriaId, 'removida');
    bloqueado = false;
    campos = todos(h.render(), (n) => n.type === 'CamposOferta' || n.type === 'CamposCampanha')[0];
    assert.equal((campos.props.formulario ?? campos.props).itens[0].categoriaId, null);
    if (campos.props.alterar) {
      campos.props.alterar('titulo', 'Rascunho');
      campos.props.alterar('itens', [{ chave: 'manual', categoriaId: 'valida', nome: 'Arroz' }]);
    } else {
      campos.props.setTitulo('Rascunho');
      campos.props.setItens([{ chave: 'manual', categoriaId: 'valida', nome: 'Arroz' }]);
    }
    campos = todos(h.render(), (n) => n.type === 'CamposOferta' || n.type === 'CamposCampanha')[0];
    assert.equal((campos.props.formulario ?? campos.props).titulo, 'Rascunho');
    assert.equal((campos.props.formulario ?? campos.props).itens[0].nome, 'Arroz');
  });
}

const filtrosIniciais = { tipo: 'todos', categoria: 'Todas', prioridade: 'Todas', local: '', ordem: 'recentes' };
function explorar() {
  const consultas = [];
  const h = runtime('app/principal/explorar.tsx', 'ConsultaExplorar', {
    filtrosIniciais,
    alterarTipoFiltro: (f, tipo) => ({ ...f, tipo }),
    FiltrosExplorar: 'FiltrosExplorar', PublicacaoCard: 'PublicacaoCard',
    EstadoSemConexao: 'EstadoSemConexao', CreditoGeocodificacao: 'CreditoGeocodificacao',
    SymbolView: 'SymbolView',
    useLocalizacao: () => ({ preferencias: { usar_localizacao: false }, posicao: null, carregando: false }),
    ErroConexaoOportunidades: class extends Error {},
    listarOportunidades: (parametros, signal) => {
      const p = pendente(); consultas.push({ parametros, signal, ...p }); return p.promise;
    },
  });
  return { h, consultas };
}
test('Explorar preserva busca, paginação 20+1, deduplicação e descarta consulta antiga', async () => {
  const { h, consultas } = explorar();
  h.render({ proximidadeInicial: false, filtrosAbertosInicialmente: false });
  const primeira = consultas.at(-1);
  primeira.resolve({ dados: Array.from({ length: 20 }, (_, i) => ({ id: String(i), tipo: 'oferta' })), proxima_pagina: 2 });
  await tick();
  let lista = todos(h.render(), (n) => n.type === 'FlatList')[0];
  assert.equal(lista.props.data.length, 20);
  const carregamento = lista.props.onEndReached();
  consultas.at(-1).resolve({ dados: [{ id: '19', tipo: 'oferta' }, { id: '20', tipo: 'oferta' }], proxima_pagina: null });
  await carregamento; await tick();
  assert.equal(todos(h.render(), (n) => n.type === 'FlatList')[0].props.data.length, 21);
  todos(h.render(), (n) => n.type === 'TextInput')[0].props.onChangeText('arroz');
  h.render(); h.disparar(350); h.render();
  const busca = consultas.at(-1);
  assert.equal(busca.parametros.busca, 'arroz');
  const painel = todos(h.render(), (n) => n.type === 'FiltrosExplorar')[0];
  painel.props.onAplicar({ ...filtrosIniciais, tipo: 'instituicao' }); h.render();
  assert.equal(busca.signal.aborted, true);
  consultas.at(-1).resolve({ dados: [{ id: 'instituicao', tipo: 'instituicao' }], proxima_pagina: null });
  busca.resolve({ dados: [{ id: 'antigo', tipo: 'oferta' }], proxima_pagina: null });
  await tick();
  lista = todos(h.render(), (n) => n.type === 'FlatList')[0];
  assert.equal(lista.props.data[0].id, 'instituicao');
});

test('novo acesso do Início define identidade e inicialização dos filtros de Explorar', () => {
  let params = { origem: 'filtros', acesso: '1', abrirFiltros: '1' };
  const h = runtime('app/principal/explorar.tsx', 'ExplorarScreen', { useLocalSearchParams: () => params });
  const primeiro = h.render();
  assert.equal(primeiro.props.filtrosAbertosInicialmente, true);
  params = { origem: 'proximos', acesso: '2' };
  const segundo = h.render();
  assert.notEqual(segundo.key, primeiro.key);
  assert.equal(segundo.props.proximidadeInicial, true);
});

test('chat troca identidade, limpa estado e ignora histórico/responsável atrasados após desmontagem', async () => {
  const mensagens = pendente(), conversa = pendente();
  let marcacoes = 0;
  const h = runtime('modules/mensagens/screens/chat/ChatScreen.tsx', 'ConversaScreen', {
    conversaEmCache: () => null, usuarioAtualId: () => 'eu',
    buscarConversa: () => conversa.promise, listarMensagens: () => mensagens.promise,
    marcarComoLidas: async () => { marcacoes++; },
    AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) },
    ConversasServiceError: class extends Error {},
  });
  h.render({ id: 'antiga' }); h.desmontar();
  conversa.resolve({ id: 'antiga' });
  mensagens.resolve([{ id: 'msg-antiga', usuario_remetente_id: 'outro', lida: false }]);
  await tick(); assert.equal(marcacoes, 0); assert.equal(h.atrasadas, 0);
  let id = 'antiga';
  const rota = runtime('modules/mensagens/screens/chat/ChatScreen.tsx', 'ChatScreen', { useLocalSearchParams: () => ({ id }) });
  const chave = rota.render().key; id = 'nova';
  assert.notEqual(rota.render().key, chave);
});

test('tema web usa light no servidor/hidratação e acompanha tema do sistema no cliente', () => {
  let servidor = true, tema = 'dark';
  const h = runtime('hooks/use-color-scheme.web.ts', 'useColorScheme', {
    useRNColorScheme: () => tema,
    useSyncExternalStore: (_subscribe, cliente, server) => servidor ? server() : cliente(),
  });
  assert.equal(h.render(), 'light');
  servidor = false; assert.equal(h.render(), 'dark');
  tema = 'light'; assert.equal(h.render(), 'light');
});

test('filtros: limpar → selecionar → aplicar e fechar sem aplicar preservam os domínios', async () => {
  const aplicados = [];
  let limpezas = 0, fechamentos = 0;
  const props = {
    filtros: { ...filtrosIniciais, tipo: 'instituicao', categoria: 'ONG' },
    onAplicar: (f) => aplicados.push(f), onLimpar: () => limpezas++, onFechar: () => fechamentos++,
  };
  const novoPainel = () => runtime('modules/explorar/FiltrosExplorar.tsx', 'PainelFiltros', {
    Modal: 'Modal', listarCategorias: async () => [{ id: '1', nome: 'Alimentos' }],
  });
  const h = novoPainel();
  const clicar = (rotulo) => {
    const arvore = h.render(props);
    const botao = todos(arvore, (n) => (n.type === 'AppButton' && n.props.title === rotulo)
      || (n.type === 'Pressable' && todos(n, (c) => c.type === 'Text' && c.props.children === rotulo).length > 0))[0];
    assert.ok(botao, rotulo); botao.props.onPress();
  };
  clicar('Limpar'); h.render(props); await tick();
  clicar('Instituições'); clicar('ONG'); clicar('Nome A–Z'); clicar('Aplicar filtros');
  assert.equal(aplicados[0].tipo, 'instituicao');
  assert.equal(aplicados[0].categoria, 'ONG');
  assert.equal(aplicados[0].ordem, 'titulo');
  assert.equal(limpezas, 1); assert.equal(fechamentos, 1);
  h.desmontar();
  const outro = novoPainel();
  const arvore = outro.render({ ...props, filtros: aplicados[0] });
  const fechar = todos(arvore, (n) => n.props?.accessibilityLabel === 'Fechar filtros')[0];
  fechar.props.onPress(); outro.desmontar();
  assert.equal(aplicados.length, 1);
  assert.equal(limpezas, 1);
});

test('perfil recarrega ao retomar foco, confirma e-mail uma vez e mantém descarte da edição', async () => {
  let emailAlterado, nome = 'Antes';
  const consultas = [], parametros = [];
  const h = runtime('modules/perfil/screens/perfil/PerfilScreen.tsx', 'ConteudoPerfil', {
    SymbolView: 'SymbolView',
    useLocalSearchParams: () => ({ emailAlterado }),
    obterPerfil: () => { const p = pendente(); consultas.push(p); return p.promise; },
    PerfilServiceError: class extends Error {},
    criarFormulario: (p) => ({ nome: p.nome }),
    montarAtualizacao: (p, f) => p.nome === f.nome ? null : f,
    router: { canGoBack: () => false, setParams: (p) => { parametros.push(p); emailAlterado = p.emailAlterado; } },
    BackHandler: { addEventListener: () => ({ remove() {} }) },
    PerfilVisualizacao: 'PerfilVisualizacao', PerfilEdicao: 'PerfilEdicao',
    AvisoPerfil: 'AvisoPerfil', ConfirmarDescarteModal: 'ConfirmarDescarteModal',
  });
  const componente = (tipo) => todos(h.render(), (n) => n.type === tipo)[0];
  h.render(); consultas[0].resolve({ nome }); await tick();
  assert.equal(componente('PerfilVisualizacao').props.perfil.nome, 'Antes');
  h.desfocar(); nome = 'Endereço atualizado'; h.focar();
  consultas[1].resolve({ nome }); await tick();
  assert.equal(componente('PerfilVisualizacao').props.perfil.nome, nome);
  emailAlterado = '1'; h.render();
  consultas[2].resolve({ nome, email: 'teste@exemplo.invalid' }); await tick();
  assert.equal(parametros.length, 1);
  assert.match(componente('AvisoPerfil').props.mensagem, /E-mail alterado/);
  h.disparar(4000); h.render();
  assert.equal(componente('AvisoPerfil'), undefined);
  componente('PerfilVisualizacao').props.onEditar();
  componente('PerfilEdicao').props.onAlterarCampo('nome', 'Rascunho');
  componente('PerfilEdicao').props.onCancelar();
  assert.equal(componente('ConfirmarDescarteModal').props.visivel, true);
  componente('ConfirmarDescarteModal').props.onDescartar();
  assert.equal(componente('PerfilVisualizacao').props.perfil.nome, nome);
});

test('instituição: retry e troca de conta/ID invalidam as respostas antigas sem supressão', async () => {
  let id = 'instituicao-a', usuario = 'conta-a';
  const consultas = [];
  const h = runtime('app/instituicoes/[id]/index.tsx', 'PerfilPublicoInstituicaoScreen', {
    useLocalSearchParams: () => ({ id }),
    useSessao: () => ({ sessao: { user: { id: usuario } } }),
    obterPerfilPublicoInstituicao: (alvo, signal) => {
      const p = pendente(); consultas.push({ alvo, signal, ...p }); return p.promise;
    },
    rotuloTipoInstituicao: () => 'ONG', SymbolView: 'SymbolView', Modal: 'Modal',
  });
  h.render();
  consultas[0].reject(new Error('Sem conexão')); await tick();
  todos(h.render(), (n) => n.type === 'Pressable' && todos(n, (c) => c.type === 'Text' && c.props.children === 'Tentar novamente').length > 0)[0].props.onPress();
  h.render(); assert.equal(consultas.length, 2);
  usuario = 'conta-b'; id = 'instituicao-b'; h.render();
  assert.equal(consultas[1].signal.aborted, true);
  const perfil = { id, nome: 'Atual', publicacoes: [], avaliacoes: [], total_avaliacoes: 0 };
  consultas[2].resolve(perfil);
  consultas[1].resolve({ ...perfil, nome: 'Não mostrar' });
  await tick();
  const textos = todos(h.render(), (n) => n.type === 'Text').map((n) => String(n.props.children)).join(' ');
  assert.match(textos, /Atual/); assert.doesNotMatch(textos, /Não mostrar/);
});

test('doações: retorno ao foco, retry e revisão compartilhada recarregam a consulta', async () => {
  const consultas = [];
  let revisaoExterna = 0, usuario = 'a';
  const h = runtime('modules/doacoes/service.ts', 'useDoacoes', {
    useSessao: () => ({ sessao: { user: { id: usuario } } }),
    useSyncExternalStore: () => revisaoExterna,
    supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'fixture' } } }) } },
    requisitar: (url) => {
      const p = pendente(); consultas.push({ url, ...p }); return p.promise;
    },
  });
  h.render('doacao'); await tick();
  consultas[0].resolve({ ok: true, dados: { id: 'doacao', status: 'EM_NEGOCIACAO' } }); await tick();
  assert.equal(h.render('doacao').doacoes[0].status, 'EM_NEGOCIACAO');
  h.desfocar(); h.focar(); await tick();
  consultas[1].resolve({ ok: true, dados: { id: 'doacao', status: 'AGUARDANDO_ENTREGA' } }); await tick();
  assert.equal(h.render('doacao').doacoes[0].status, 'AGUARDANDO_ENTREGA');
  h.render('doacao').recarregar(); h.render('doacao'); await tick();
  revisaoExterna++; h.render('doacao'); await tick();
  consultas[3].resolve({ ok: true, dados: { id: 'doacao', status: 'CONCLUIDA' } });
  consultas[2].resolve({ ok: true, dados: { id: 'doacao', status: 'ANTIGA' } }); await tick();
  assert.equal(h.render('doacao').doacoes[0].status, 'CONCLUIDA');
  usuario = 'b';
  assert.equal(h.render('doacao').doacoes.length, 0);
});

for (const status of ['parado', 'verificando', 'reenviando', 'concluindo', 'perfil_pendente', 'confirmado', 'cancelado']) {
  test(`confirmação de e-mail preserva retorno do cabeçalho no estado ${status}`, async () => {
    const eventos = [];
    const h = runtime('modules/autenticacao/screens/confirmar-email/ConfirmarEmailScreen.tsx', 'ConfirmarEmailScreen', {
      useLocalSearchParams: () => ({ email: 'teste@example.com' }),
      useState: (inicial) => [inicial === 'parado' ? status : inicial, () => {}],
      useEffect: () => {},
      SymbolView: 'SymbolView',
      ESPERA_REENVIO_SEGUNDOS: 60,
      TAMANHO_CODIGO: 6,
      codigoCompleto: (v) => v.length === 6,
      apagarRascunho: async () => { eventos.push('rascunho apagado'); },
      router: { replace: (rota) => eventos.push(rota) },
    });
    const tela = h.render();
    const header = todos(tela, (n) => n.type === 'AppHeader')[0];
    if (status === 'cancelado') {
      header.props.onBack();
      assert.deepEqual(eventos, ['/autenticacao/cadastro']);
    } else {
      assert.equal(header.props.onBack, undefined);
      assert.deepEqual(eventos, []);
    }
    if (status === 'perfil_pendente') {
      todos(tela, (n) => n.props?.title === 'Corrigir dados do cadastro')[0].props.onPress();
      await tick();
      assert.deepEqual(eventos, ['rascunho apagado', '/autenticacao/cadastro']);
    }
  });
}
