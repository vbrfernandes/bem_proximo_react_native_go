import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import WebView from "react-native-webview";

import { AppButton } from "@/components/ui/AppButton";
import FiltrosExplorar, {
  filtrosIniciais,
  type OpcoesFiltros,
} from "@/modules/explorar/FiltrosExplorar";
import { useLocalizacao } from "@/modules/localizacao/LocalizacaoContext";
import { listarOportunidades } from "@/modules/oportunidades/service";
import type { Oportunidade } from "@/modules/oportunidades/types";
import { leafletJS, leafletCSS } from "../../vendor/leaflet";
import { UI, radius, spacing } from "@/styles/tokens";

const origemMapa = "https://bemproximo.local/";
const identificacao =
  "BemProximo/1.0 (+https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo)";

export default function MapaScreen() {
  const {
    preferencias,
    posicao,
    obterPosicao,
    erro: erroGPS,
    carregando: lendoPreferencias,
  } = useLocalizacao();
  const [resposta, setResposta] = useState<{
    chave: string;
    grupo: string;
    dados: Oportunidade[];
    proxima: number | null;
    erro: string | null;
  }>({ chave: "", grupo: "", dados: [], proxima: null, erro: null });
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
  const consulta = useMemo(
    () => ({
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
        filtros.ordem === "proximidade" && !posicao
          ? ("recentes" as const)
          : filtros.ordem,
      ...(posicao && preferencias.usar_localizacao
        ? {
            latitude: posicao.latitude,
            longitude: posicao.longitude,
            ...(filtros.raioMetros
              ? { distancia_maxima: filtros.raioMetros }
              : {}),
          }
        : {}),
    }),
    [filtros, buscaAplicada, posicao, preferencias.usar_localizacao],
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
        if (!controller.signal.aborted)
          setResposta((antes) => ({
            ...antes,
            dados: antes.grupo === grupo ? antes.dados : [],
            proxima: antes.grupo === grupo ? antes.proxima : null,
            chave: chaveConsulta,
            grupo,
            erro:
              e instanceof Error
                ? e.message
                : "Não foi possível consultar o mapa.",
          }));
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
  const chaveMapa = `${grupo}:${revisao}:${JSON.stringify(marcadores.map((d) => [d.id, d.tipo, d.latitude, d.longitude]))}`;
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
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.titulo} accessibilityRole="header">
          Perto de mim
        </Text>
        <TextInput
          style={styles.resumo}
          value={busca}
          onChangeText={setBusca}
          maxLength={120}
          placeholder="Pesquisar por palavra ou localidade"
          accessibilityLabel="Pesquisar no mapa"
        />
        <AppButton
          title="Filtros do mapa"
          variant="outline"
          onPress={() => setMostrarFiltros(true)}
        />
        <View style={styles.aviso}>
          <Text style={styles.avisoTexto}>
            {erroGPS ||
              (posicao
                ? "Posição obtida. As distâncias são calculadas até os pontos públicos."
                : "Busque por bairro ou cidade, ou use sua localização para filtrar por proximidade.")}
          </Text>
          <AppButton
            title={
              preferencias.usar_localizacao
                ? "Atualizar minha localização"
                : "Autorizar localização"
            }
            disabled={lendoPreferencias}
            variant="outline"
            onPress={() => {
              setPagina(1);
              if (preferencias.usar_localizacao) void obterPosicao();
              else router.push("/autenticacao/permissao-localizacao");
            }}
          />
        </View>
        {carregando && (
          <Text style={styles.dica}>Carregando oportunidades...</Text>
        )}
        {erro && (
          <Text style={styles.avisoTexto} accessibilityRole="alert">
            {erro}
          </Text>
        )}
        {!carregando && !erro && !marcadores.length && (
          <Text style={styles.dica}>
            Nenhuma oportunidade com ponto público nesta busca. Publicações sem
            coordenadas ou sem autorização continuam disponíveis em Explorar.
          </Text>
        )}
        {!!marcadores.length && (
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
            />
          </View>
        )}
        <Text style={styles.dica}>
          O OpenStreetMap recebe seu IP e a área dos pontos públicos exibidos. A
          posição do aparelho é enviada apenas à API do Bem Próximo, após
          autorização. Pontos e distâncias de pessoas físicas são aproximados.
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            void Linking.openURL("https://www.openstreetmap.org/copyright")
          }
        >
          <Text style={styles.link}>© OpenStreetMap contributors</Text>
        </Pressable>
        {selecionada && (
          <View style={styles.resumo}>
            <Text style={styles.resumoTipo}>{selecionada.tipo}</Text>
            <Text style={styles.resumoTitulo}>{selecionada.titulo}</Text>
            <Text style={styles.resumoTexto}>{selecionada.descricao}</Text>
            <Text style={styles.resumoLocal}>{selecionada.local}</Text>
            {selecionada.distancia_metros !== undefined && (
              <Text style={styles.dica}>
                {(selecionada.distancia_metros / 1000).toFixed(1)} km até o
                ponto público
              </Text>
            )}
            <AppButton
              title={
                selecionada.tipo === "instituicao"
                  ? "Ver instituição"
                  : "Ver publicação"
              }
              onPress={() => abrirDetalhe(selecionada)}
            />
          </View>
        )}
        <AppButton
          title="Tentar novamente"
          variant="outline"
          onPress={() => setRevisao((v) => v + 1)}
        />
        {proxima && !erro && (
          <AppButton
            title="Carregar mais pontos"
            disabled={carregando}
            onPress={() => {
              if (!bloqueioPagina.current) setPagina(proxima);
            }}
          />
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate("/principal/explorar")}
        >
          <Text style={styles.link}>Continuar buscando sem GPS</Text>
        </Pressable>
      </ScrollView>
      <FiltrosExplorar
        visivel={mostrarFiltros}
        filtros={filtros}
        onFechar={() => setMostrarFiltros(false)}
        onAplicar={(f) => {
          setPagina(1);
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
}: {
  html: string;
  aoSelecionar: (id: string) => void;
}) {
  const [falha, setFalha] = useState(false);
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    if (pronto) return;
    const timer = setTimeout(() => setFalha(true), 15000);
    return () => clearTimeout(timer);
  }, [pronto]);
  return (
    <>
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
            if (m.tipo === "pronto") {
              setPronto(true);
              setFalha(false);
            }
            if (m.tipo === "falha") setFalha(true);
            if (m.tipo === "marcador" && typeof m.id === "string")
              aoSelecionar(m.id);
          } catch {
            /* Ignora mensagens fora do contrato. */
          }
        }}
        onError={() => setFalha(true)}
        onHttpError={() => setFalha(true)}
        onContentProcessDidTerminate={() => setFalha(true)}
        style={styles.webview}
      />
      {falha && (
        <View style={styles.falha}>
          <Text style={styles.falhaTexto}>
            Não foi possível carregar o mapa. Verifique sua conexão e tente
            novamente.
          </Text>
        </View>
      )}
    </>
  );
}

export function montarHtml(itens: Oportunidade[]): string {
  const pontos = itens.map((d) => ({
    id: `${d.tipo}:${d.id}`,
    lat: d.latitude,
    lng: d.longitude,
  }));
  const dados = JSON.stringify(pontos).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-bpMapa220'; style-src 'unsafe-inline'; img-src https://tile.openstreetmap.org data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<style>${leafletCSS} html,body,#mapa{margin:0;height:100%;width:100%}</style></head><body><div id="mapa"></div>
<script nonce="bpMapa220">${leafletJS}</script><script nonce="bpMapa220">
function enviar(m){window.ReactNativeWebView.postMessage(JSON.stringify(m))}
window.onerror=function(){enviar({tipo:'falha'})};
try {
 var pontos=${dados};
 var mapa=L.map('mapa');
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).on('tileerror',function(){enviar({tipo:'falha'})}).on('load',function(){enviar({tipo:'pronto'})}).addTo(mapa);
 pontos.forEach(function(p){L.circleMarker([p.lat,p.lng],{radius:9,color:'#0A415C',fillColor:'#0A415C',fillOpacity:0.8}).addTo(mapa).on('click',function(){enviar({tipo:'marcador',id:p.id})})});
 if(pontos.length)mapa.fitBounds(pontos.map(function(p){return [p.lat,p.lng]}),{padding:[30,30],maxZoom:14});
} catch(e){enviar({tipo:'falha'})}
</script></body></html>`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.background },
  conteudo: {
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: "700" },
  aviso: {
    backgroundColor: UI.softBackground,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  avisoTitulo: { color: UI.navy, fontWeight: "700", fontSize: 16 },
  avisoTexto: { color: UI.muted, fontSize: 14, lineHeight: 20 },
  mapa: {
    height: 340,
    borderRadius: radius.card,
    overflow: "hidden",
    borderColor: UI.border,
    borderWidth: 1,
  },
  webview: { flex: 1, backgroundColor: "#E9EFE7" },
  falha: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: UI.surface,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  falhaTexto: { color: UI.muted, fontSize: 14, textAlign: "center" },
  resumo: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  resumoTipo: { color: UI.teal, fontWeight: "700", fontSize: 13 },
  resumoTitulo: { color: UI.navy, fontWeight: "700", fontSize: 17 },
  resumoTexto: { color: UI.muted, fontSize: 14, lineHeight: 20 },
  resumoLocal: { color: UI.navy, fontSize: 13, marginTop: spacing.xs },
  dica: { color: UI.muted, fontSize: 14 },
  link: {
    color: UI.teal,
    fontWeight: "700",
    textAlign: "center",
    paddingVertical: spacing.md,
  },
});
