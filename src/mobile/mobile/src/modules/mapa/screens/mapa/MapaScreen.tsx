import { SymbolView } from "expo-symbols";
import { router, useFocusEffect } from "expo-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import WebView from "react-native-webview";

import PublicacaoCard from "@/modules/explorar/PublicacaoCard";
import { styles } from "./mapa.styles";
import { EstadoMapa } from "./EstadoMapa";
import { iconesMapa } from "./iconesMapa";
import { AppButton } from "@/components/ui/AppButton";
import FiltrosExplorar, {
  filtrosIniciais,
  type OpcoesFiltros,
} from "@/modules/explorar/FiltrosExplorar";
import { CreditoGeocodificacao } from "@/modules/localizacao/CreditoGeocodificacao";
import { useLocalizacao, type Posicao } from "@/modules/localizacao/LocalizacaoContext";
import { listarOportunidades } from "@/modules/oportunidades/service";
import type { Oportunidade } from "@/modules/oportunidades/types";
import { leafletJS, leafletCSS } from "../../vendor/leaflet";
import { UI } from "@/styles/tokens";

const origemMapa = "https://bemproximo.local/";
const identificacao =
  "BemProximo/1.0 (+https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo)";

type RespostaMapa = {
  chave: string;
  grupo: string;
  dados: Oportunidade[];
  proxima: number | null;
  erro: string | null;
};

export function respostaMapaComErro(
  antes: RespostaMapa,
  pagina: number,
  chave: string,
  grupo: string,
  erro: unknown,
): RespostaMapa {
  const manter = pagina !== 1 && antes.grupo === grupo;
  return {
    dados: manter ? antes.dados : [],
    proxima: manter ? antes.proxima : null,
    chave,
    grupo,
    erro: erro instanceof Error ? erro.message : "Não foi possível consultar o mapa.",
  };
}

export function PosicaoAtual({
  posicao,
  autorizada,
}: {
  posicao: Posicao | null;
  autorizada: boolean;
}) {
  if (!autorizada || !posicao) return null;
  return (
    <View style={styles.avisoLocalizacao}>
      <Text style={styles.textoAviso}>
        {`Sua posição atual: latitude ${posicao.latitude.toFixed(5)}, longitude ${posicao.longitude.toFixed(5)}.`}
      </Text>
    </View>
  );
}

export function estadoFiltrosMapa(
  filtros: OpcoesFiltros,
  buscaAplicada: string,
  posicao: Posicao | null,
  autorizada: boolean,
) {
  const posicaoValida = autorizada ? posicao : null;
  const raioSuspenso = Boolean(filtros.raioMetros && !posicaoValida);
  const filtrosAtivos = [
    filtros.tipo !== "todos",
    filtros.categoria !== "Todas",
    filtros.prioridade !== "Todas",
    Boolean(filtros.local.trim()),
    Boolean(filtros.raioMetros && posicaoValida),
  ].filter(Boolean).length;
  const consulta = {
    ...(filtros.tipo !== "todos" ? { tipo: filtros.tipo } : {}),
    ...(filtros.categoria !== "Todas"
      ? { categoria: filtros.categoria }
      : {}),
    ...(filtros.prioridade !== "Todas"
      ? { prioridade: filtros.prioridade }
      : {}),
    localizacao: filtros.local,
    busca: buscaAplicada,
    mapa: true,
    limite: 50,
    ordem:
      filtros.ordem === "proximidade" && !posicaoValida
        ? ("recentes" as const)
        : filtros.ordem,
    ...(posicaoValida
      ? {
          latitude: posicaoValida.latitude,
          longitude: posicaoValida.longitude,
          ...(filtros.raioMetros
            ? { distancia_maxima: filtros.raioMetros }
            : {}),
        }
      : {}),
  };
  return { consulta, filtrosAtivos, raioSuspenso };
}

export default function MapaScreen() {
  const {
    preferencias,
    posicao,
    obterPosicao,
    erro: erroGPS,
    carregando: lendoPreferencias,
  } = useLocalizacao();
  const [resposta, setResposta] = useState<RespostaMapa>({ chave: "", grupo: "", dados: [], proxima: null, erro: null });
  const [paginacao, setPaginacao] = useState({ grupo: "", numero: 1 });
  const [filtros, setFiltros] = useState<OpcoesFiltros>({
    ...filtrosIniciais,
    ordem: "proximidade",
  });
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);
  const [revisao, setRevisao] = useState(0);
  const bloqueioPagina = useRef(false);
  const [revisaoMapa, setRevisaoMapa] = useState(0);
  const [localizando, setLocalizando] = useState(false);
  const [mostrarPrivacidade, setMostrarPrivacidade] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setPaginacao({ grupo: "", numero: 1 });
      setRevisao((v) => v + 1);
    }, []),
  );
  useFocusEffect(
    useCallback(() => {
      if (preferencias.usar_localizacao && !lendoPreferencias)
        void obterPosicao();
    }, [preferencias.usar_localizacao, lendoPreferencias, obterPosicao]),
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      setBuscaAplicada(busca.trim());
      setPaginacao({ grupo: "", numero: 1 });
    }, 350);
    return () => clearTimeout(timer);
  }, [busca]);

  // O mapa usa somente pontos públicos. A posição do aparelho nunca entra no HTML,
  // no centro, no enquadramento ou nas mensagens da WebView.
  const { consulta, filtrosAtivos, raioSuspenso } = useMemo(
    () => estadoFiltrosMapa(filtros, buscaAplicada, posicao,
      preferencias.usar_localizacao && !lendoPreferencias),
    [filtros, buscaAplicada, posicao, preferencias.usar_localizacao, lendoPreferencias],
  );

  const grupo = JSON.stringify(consulta);
  const pagina = paginacao.grupo === grupo ? paginacao.numero : 1;
  function setPagina(numero: number) {
    setPaginacao({ grupo, numero });
  }
  const chaveConsulta = `${grupo}:${pagina}:${revisao}`;
  const carregando = resposta.chave !== chaveConsulta;
  const dados = useMemo(
    () => (resposta.grupo === grupo ? resposta.dados : []),
    [resposta, grupo],
  );
  const proxima = resposta.grupo === grupo ? resposta.proxima : null;
  const erro = resposta.chave === chaveConsulta ? resposta.erro : null;
  useEffect(() => {
    const controller = new AbortController();
    bloqueioPagina.current = true;
    listarOportunidades({ ...consulta, pagina }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setResposta((antes) => ({
          chave: chaveConsulta,
          grupo,
          dados:
            pagina === 1 || antes.grupo !== grupo
              ? res.dados
              : [
                  ...antes.dados,
                  ...res.dados.filter(
                    (d) =>
                      !antes.dados.some(
                        (a) => a.id === d.id && a.tipo === d.tipo,
                      ),
                  ),
                ],
          proxima: res.proxima_pagina,
          erro: null,
        }));
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (pagina === 1) setSelecionadaId(null);
        setResposta((antes) =>
          respostaMapaComErro(antes, pagina, chaveConsulta, grupo, e),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) bloqueioPagina.current = false;
      });
    return () => controller.abort();
  }, [consulta, pagina, revisao, chaveConsulta, grupo]);

  const marcadores = useMemo(
    () =>
      dados.filter(
        (d) => Number.isFinite(d.latitude) && Number.isFinite(d.longitude),
      ),
    [dados],
  );
  const html = useMemo(() => montarHtml(marcadores), [marcadores]);
  const chaveMapa = `${grupo}:${revisao}:${revisaoMapa}:${JSON.stringify(marcadores.map((d) => [d.id, d.tipo, d.latitude, d.longitude]))}`;
  const selecionada = dados.find((d) => `${d.tipo}:${d.id}` === selecionadaId);
  function abrirDetalhe(item: Oportunidade) {
    if (item.tipo === "instituicao")
      router.push({ pathname: "/instituicoes/[id]", params: { id: item.id } });
    else
      router.push({
        pathname: "/oportunidades/[tipo]/[id]",
        params: { tipo: item.tipo, id: item.id },
      });
  }
  function limparBusca() {
    setBusca("");
    setBuscaAplicada("");
    setFiltros({ ...filtrosIniciais, ordem: "proximidade" });
    setPaginacao({ grupo: "", numero: 1 });
  }
  function abrirLista() {
    router.navigate("/principal/explorar");
  }
  async function buscarProximos() {
    if (!preferencias.usar_localizacao) {
      router.push("/autenticacao/permissao-localizacao");
      return;
    }
    setFiltros((antes) => ({ ...antes, ordem: "proximidade" }));
    setLocalizando(true);
    setPaginacao({ grupo: "", numero: 1 });
    try {
      await obterPosicao();
    } finally {
      setLocalizando(false);
    }
  }
  const temBusca = Boolean(buscaAplicada || filtrosAtivos);

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.rolagem}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.conteudo}>
          <View style={styles.cabecalho}>
            <Image
              source={require("@/assets/images/bem_proximo_imagens/logo_bem_proximo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Bem Próximo"
            />
            <Pressable
              style={styles.perfil}
              accessibilityRole="button"
              accessibilityLabel="Abrir meu perfil"
              onPress={() => router.navigate("/principal/perfil")}
            >
              <SymbolView
                name={{ ios: "person", android: "person", web: "person" }}
                size={22}
                tintColor={UI.muted}
              />
            </Pressable>
          </View>

          <View style={styles.barraBusca}>
            <SymbolView
              name={{
                ios: "magnifyingglass",
                android: "search",
                web: "search",
              }}
              size={20}
              tintColor={UI.muted}
            />
            <TextInput
              style={styles.inputBusca}
              value={busca}
              onChangeText={setBusca}
              maxLength={120}
              placeholder="Pesquisar pedidos, instituições ou locais..."
              placeholderTextColor={UI.muted}
              accessibilityLabel="Pesquisar no mapa"
              returnKeyType="search"
              autoCorrect={false}
            />
            {!!busca && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpar pesquisa"
                onPress={() => setBusca("")}
                style={styles.limparPesquisa}
              >
                <SymbolView
                  name={{
                    ios: "xmark.circle.fill",
                    android: "cancel",
                    web: "cancel",
                  }}
                  size={18}
                  tintColor={UI.muted}
                />
              </Pressable>
            )}
          </View>

          <View style={styles.acoesBusca}>
            <Pressable
              style={styles.acaoBusca}
              accessibilityRole="button"
              accessibilityLabel="Filtros do mapa"
              accessibilityHint={
                filtrosAtivos
                  ? `${filtrosAtivos} filtros ativos`
                  : "Filtrar por tipo, categoria, bairro ou distância"
              }
              onPress={() => setMostrarFiltros(true)}
            >
              <SymbolView
                name={{
                  ios: "slider.horizontal.3",
                  android: "tune",
                  web: "tune",
                }}
                size={19}
                tintColor={UI.navy}
              />
              <Text style={styles.textoAcao}>Filtros</Text>
              {filtrosAtivos > 0 && (
                <View style={styles.contadorFiltros}>
                  <Text style={styles.textoContador}>{filtrosAtivos}</Text>
                </View>
              )}
            </Pressable>
            <Pressable
              style={[styles.acaoBusca, posicao && styles.acaoSelecionada]}
              accessibilityRole="button"
              accessibilityLabel="Buscar oportunidades próximas"
              accessibilityState={{
                selected: Boolean(posicao),
                disabled: lendoPreferencias || localizando,
              }}
              disabled={lendoPreferencias || localizando}
              onPress={() => void buscarProximos()}
            >
              {localizando ? (
                <ActivityIndicator size="small" color={UI.teal} />
              ) : (
                <SymbolView
                  name={{
                    ios: "mappin.and.ellipse",
                    android: "location_on",
                    web: "location_on",
                  }}
                  size={19}
                  tintColor={UI.navy}
                />
              )}
              <Text style={styles.textoAcao}>
                {localizando ? "Localizando..." : "Próximos"}
              </Text>
            </Pressable>
          </View>
          <PosicaoAtual
            posicao={posicao}
            autorizada={preferencias.usar_localizacao && !lendoPreferencias}
          />
          {raioSuspenso && (
            <View style={styles.avisoLocalizacao} accessibilityRole="alert">
              <Text style={styles.textoAviso}>
                Raio suspenso. Toque em Próximos para atualizar a localização.
              </Text>
            </View>
          )}
          {!!erroGPS && !posicao && !erro && !raioSuspenso && (
            <View style={styles.avisoLocalizacao} accessibilityRole="alert">
              <SymbolView
                name={{
                  ios: "location.slash",
                  android: "location_off",
                  web: "location_off",
                }}
                size={17}
                tintColor={UI.teal}
              />
              <Text style={styles.textoAviso}>
                Localização indisponível. Você pode buscar por bairro ou cidade.
              </Text>
            </View>
          )}

          <View
            style={styles.mapa}
            accessibilityLabel="Mapa de oportunidades públicas"
          >
            <MapaWeb
              key={chaveMapa}
              html={html}
              aoSelecionar={(id) => {
                if (marcadores.some((d) => `${d.tipo}:${d.id}` === id))
                  setSelecionadaId(id);
              }}
              aoTentarNovamente={() => setRevisaoMapa((n) => n + 1)}
              aoAbrirLista={abrirLista}
            >
              <View style={styles.controlesMapa} pointerEvents="box-none">
                <View
                  style={styles.statusMapa}
                  accessibilityLiveRegion="polite"
                >
                  {carregando && (
                    <ActivityIndicator size="small" color={UI.teal} />
                  )}
                  <Text style={styles.textoStatus}>
                    {carregando
                      ? "Buscando oportunidades..."
                      : `${marcadores.length} ${marcadores.length === 1 ? "ponto nesta busca" : "pontos nesta busca"}`}
                  </Text>
                </View>
                <Pressable
                  style={styles.reenquadrar}
                  accessibilityRole="button"
                  accessibilityLabel="Reenquadrar oportunidades no mapa"
                  onPress={() => setRevisaoMapa((n) => n + 1)}
                >
                  <SymbolView
                    name={{
                      ios: "scope",
                      android: "center_focus_strong",
                      web: "center_focus_strong",
                    }}
                    size={23}
                    tintColor={UI.teal}
                  />
                </Pressable>
              </View>
              {!!erro && (
                <View style={styles.avisoMapa} accessibilityRole="alert">
                  <Text style={styles.tituloAviso}>
                    Não foi possível buscar as oportunidades
                  </Text>
                  <Text style={styles.descricaoAviso}>
                    O mapa continua disponível. Tente atualizar a busca.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setRevisao((n) => n + 1)}
                    style={styles.linkAviso}
                  >
                    <Text style={styles.textoLink}>Tentar novamente</Text>
                  </Pressable>
                </View>
              )}
              {!carregando && !erro && !marcadores.length && (
                <View style={styles.avisoMapa} accessibilityLiveRegion="polite">
                  <View style={styles.linhaAviso}>
                    <View style={styles.iconeAviso}>
                      <SymbolView
                        name={{
                          ios: "mappin",
                          android: "location_on",
                          web: "location_on",
                        }}
                        size={23}
                        tintColor={UI.teal}
                      />
                    </View>
                    <View style={styles.conteudoAviso}>
                      <Text style={styles.tituloAviso}>
                        Nenhum ponto nesta busca
                      </Text>
                      <Text style={styles.descricaoAviso}>
                        {temBusca
                          ? "Experimente outro bairro ou remova alguns filtros."
                          : "Busque por bairro ou veja outras publicações na lista."}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.acoesAviso}>
                    <Pressable
                      accessibilityRole="button"
                      style={styles.linkAviso}
                      onPress={
                        temBusca ? limparBusca : () => setMostrarFiltros(true)
                      }
                    >
                      <Text style={styles.textoLink}>
                        {temBusca ? "Limpar filtros" : "Buscar por bairro"}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      style={styles.linkAviso}
                      onPress={abrirLista}
                    >
                      <Text style={styles.textoLink}>Ver em lista</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </MapaWeb>
          </View>

          {selecionada && (
            <View style={styles.resumo}>
              <PublicacaoCard
                publicacao={selecionada}
                compact
                mostrarSeta
                onPress={() => abrirDetalhe(selecionada)}
                resumo={`${selecionada.local}${selecionada.distancia_metros !== undefined ? ` · ${(selecionada.distancia_metros / 1000).toFixed(1)} km até o ponto público` : ""}`}
              />
            </View>
          )}
          {proxima && !erro && (
            <View style={styles.paginacao}>
              <AppButton
                title={
                  carregando ? "Carregando pontos..." : "Carregar mais pontos"
                }
                variant="outline"
                disabled={carregando}
                onPress={() => {
                  if (!bloqueioPagina.current) setPagina(proxima);
                }}
              />
            </View>
          )}
          {!!marcadores.length && (
            <View style={styles.publicar}>
              <AppButton
                title="＋ Doar ou receber"
                onPress={() => router.push("/publicar")}
              />
            </View>
          )}
          <View style={styles.rodape}>
            <CreditoGeocodificacao />
            <View style={styles.linksRodape}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: mostrarPrivacidade }}
                onPress={() => setMostrarPrivacidade((v) => !v)}
                style={styles.linkRodape}
              >
                <Text style={styles.textoRodape}>Sobre a localização</Text>
              </Pressable>
              <Text style={styles.separador}>·</Text>
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  void Linking.openURL(
                    "https://www.openstreetmap.org/copyright",
                  )
                }
                style={styles.linkRodape}
              >
                <Text style={styles.textoRodape}>Dados do mapa</Text>
              </Pressable>
            </View>
            {mostrarPrivacidade && (
              <Text style={styles.privacidade}>
                O OpenStreetMap recebe seu IP e a área exibida. A posição do
                aparelho é enviada apenas à API do Bem Próximo, após
                autorização, e não é incluída no mapa externo. Pontos e
                distâncias de pessoas físicas são aproximados. Sem pontos
                públicos para enquadrar, o mapa começa na visão do Brasil.
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
      <FiltrosExplorar
        visivel={mostrarFiltros}
        filtros={filtros}
        onFechar={() => setMostrarFiltros(false)}
        onAplicar={(f) => {
          setPaginacao({ grupo: "", numero: 1 });
          setFiltros(f);
        }}
        onLimpar={() => {
          setBusca("");
          setBuscaAplicada("");
        }}
      />
    </SafeAreaView>
  );
}

function MapaWeb({
  html,
  aoSelecionar,
  aoTentarNovamente,
  aoAbrirLista,
  children,
}: {
  html: string;
  aoSelecionar: (id: string) => void;
  aoTentarNovamente: () => void;
  aoAbrirLista: () => void;
  children: ReactNode;
}) {
  const [estado, setEstado] = useState<"carregando" | "pronto" | "erro">(
    "carregando",
  );
  const falhou = useRef(false);
  const falhar = useCallback(() => {
    falhou.current = true;
    setEstado("erro");
  }, []);
  useEffect(() => {
    if (estado !== "carregando") return;
    const timer = setTimeout(falhar, 15000);
    return () => clearTimeout(timer);
  }, [estado, falhar]);
  return (
    <View style={styles.mapaConteudo}>
      <WebView
        originWhitelist={["https://bemproximo.local", "about:blank"]}
        source={{ html, baseUrl: origemMapa }}
        userAgent={identificacao}
        geolocationEnabled={false}
        javaScriptCanOpenWindowsAutomatically={false}
        setSupportMultipleWindows={false}
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        mixedContentMode="never"
        onShouldStartLoadWithRequest={(r) =>
          r.url === "about:blank" || r.url === origemMapa
        }
        onMessage={(e) => {
          if (e.nativeEvent.data.length > 200) return;
          try {
            const m = JSON.parse(e.nativeEvent.data);
            if (m.tipo === "pronto" && !falhou.current) setEstado("pronto");
            if (m.tipo === "falha") falhar();
            if (
              m.tipo === "marcador" &&
              typeof m.id === "string" &&
              !falhou.current
            )
              aoSelecionar(m.id);
          } catch {
            /* Mensagens fora do contrato são ignoradas. */
          }
        }}
        onError={falhar}
        onHttpError={falhar}
        onContentProcessDidTerminate={falhar}
        style={styles.webview}
      />
      {estado === "carregando" && (
        <EstadoMapa
          carregando
          titulo="Abrindo o mapa"
          descricao="Só um instante para encontrar seu próximo gesto de ajuda."
        />
      )}
      {estado === "erro" && (
        <EstadoMapa
          titulo="Mapa indisponível"
          descricao="Não foi possível abrir o mapa agora. Tente novamente ou continue pela lista de oportunidades."
          aoTentarNovamente={aoTentarNovamente}
          aoAbrirLista={aoAbrirLista}
        />
      )}
      {estado === "pronto" && children}
    </View>
  );
}

export function montarHtml(itens: Oportunidade[]): string {
  const pontos = itens.map((d) => ({
    id: `${d.tipo}:${d.id}`,
    lat: d.latitude,
    lng: d.longitude,
    icone: d.categoria?.toLowerCase().includes("roup") ? "roupa" : "cesta",
  }));
  const dados = JSON.stringify(pontos).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-bpMapa220'; style-src 'unsafe-inline'; img-src https://tile.openstreetmap.org data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<style>${leafletCSS} html,body,#mapa{margin:0;height:100%;width:100%}.marcador-publicacao{background:transparent;border:0}.marcador-miniatura{box-sizing:border-box;width:48px;height:48px;display:flex;align-items:center;justify-content:center;border:3px solid #0A415C;border-radius:15px;background:#EAE6D8;box-shadow:0 3px 10px #05182c40;position:relative}.marcador-miniatura:after{content:"";position:absolute;bottom:-9px;left:16px;width:10px;height:10px;background:#0A415C;transform:rotate(45deg);z-index:-1}.marcador-miniatura img{width:25px;height:25px;object-fit:contain}.marcador-quantidade{position:absolute;right:-7px;top:-7px;min-width:18px;height:18px;box-sizing:border-box;padding:0 4px;border-radius:10px;background:#0A415C;color:white;font:bold 11px/18px sans-serif;text-align:center}.marcador-publicacao:focus-visible .marcador-miniatura{outline:3px solid #FEAA01;outline-offset:3px}.leaflet-control-attribution{font-size:10px!important}.leaflet-control-zoom{border:0!important;border-radius:14px!important;overflow:hidden;box-shadow:0 2px 8px #05182c20!important}.leaflet-bar a{color:#0A415C!important}</style></head><body><div id="mapa"></div>
<script nonce="bpMapa220">${leafletJS}</script><script nonce="bpMapa220">
function enviar(m){window.ReactNativeWebView.postMessage(JSON.stringify(m))}
window.onerror=function(){enviar({tipo:'falha'})};
try {
 var pontos=${dados};
 var mapa=L.map('mapa');
 mapa.attributionControl.setPrefix(false);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).on('tileerror',function(){enviar({tipo:'falha'})}).on('load',function(){enviar({tipo:'pronto'})}).addTo(mapa);
 var imagens=${JSON.stringify(iconesMapa)};
 function miniatura(tipo){
  return '<span class="marcador-miniatura"><img alt="" src="'+imagens[tipo]+'"></span>';
 }
 // A grade de privacidade pode reunir publicações no mesmo ponto público.
 // Alternar os registros mantém todos acessíveis sem deslocar coordenadas.
 var grupos={};
 pontos.forEach(function(p){
  var chave=p.lat+','+p.lng;
  (grupos[chave]||(grupos[chave]=[])).push(p);
 });
 Object.keys(grupos).forEach(function(chave){
  var grupo=grupos[chave],indice=0,p=grupo[0];
  var conteudo=miniatura(p.icone);
  if(grupo.length>1)conteudo=conteudo.replace('</span>','<span class="marcador-quantidade">'+grupo.length+'</span></span>');
  var icone=L.divIcon({className:'marcador-publicacao',html:conteudo,iconSize:[48,56],iconAnchor:[24,56]});
  var titulo=grupo.length>1?grupo.length+' publicações neste ponto. Toque para alternar.':'Selecionar publicação';
  L.marker([p.lat,p.lng],{icon:icone,title:titulo,alt:titulo,riseOnHover:true}).addTo(mapa).on('click',function(){
   enviar({tipo:'marcador',id:grupo[indice].id});
   indice=(indice+1)%grupo.length;
  });
 });
 if(pontos.length)mapa.fitBounds(pontos.map(function(p){return [p.lat,p.lng]}),{padding:[40,40],maxZoom:14});
 else mapa.setView([-14.235,-51.9253],4);
} catch(e){enviar({tipo:'falha'})}
</script></body></html>`;
}
