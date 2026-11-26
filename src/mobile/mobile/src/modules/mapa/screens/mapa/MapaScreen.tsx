import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';

import { AppButton } from '@/components/ui/AppButton';
import mapaDados from '@/mocks/mapa.mock.json';
import { publicacoesMock, type PublicacaoMock } from '@/modules/explorar/explorar.mock';
import { UI, radius, spacing } from '@/styles/tokens';

type Coordenada = { lat: number; lng: number };
type Permissao = 'pendente' | 'concedida' | 'negada';
type MarcadorMapa = { id: string; lat: number; lng: number; icone: string; publicacao: PublicacaoMock };

/**
 * Lê a posição do aparelho. Se a leitura precisa falhar, usa a última posição conhecida.
 * Se nenhuma estiver disponível, devolve null e o mapa segue nas doações.
 */
async function obterPosicao(): Promise<Coordenada | null> {
  for (const accuracy of [Location.Accuracy.High, Location.Accuracy.Balanced]) {
    try {
      const atual = await Location.getCurrentPositionAsync({ accuracy });
      return { lat: atual.coords.latitude, lng: atual.coords.longitude };
    } catch {
      // Tenta a próxima precisão.
    }
  }
  try {
    const ultima = await Location.getLastKnownPositionAsync();
    return ultima ? { lat: ultima.coords.latitude, lng: ultima.coords.longitude } : null;
  } catch {
    return null;
  }
}

/**
 * Mapa de oportunidades (UI-B03, #179) com OpenStreetMap via Leaflet, sem chave de API.
 * A localização do aparelho fica no app e não é enviada a nenhum serviço. Os blocos do
 * mapa vêm do OpenStreetMap, que recebe apenas a área exibida.
 */
export default function MapaScreen() {
  const [permissao, setPermissao] = useState<Permissao>('pendente');
  const [posicao, setPosicao] = useState<Coordenada | null>(null);
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);
  const [falhaMapa, setFalhaMapa] = useState(false);
  // Evita mudar o estado depois que a tela foi fechada.
  const montada = useRef(true);
  // Última permissão aplicada: só recarrega o mapa quando ela muda.
  const ultimaPermissao = useRef<Permissao>('pendente');

  async function verificarPermissao() {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (!montada.current) return;
    const atual: Permissao = status === 'granted' ? 'concedida' : 'negada';
    ultimaPermissao.current = atual;
    setPermissao(atual);
    if (atual === 'negada') {
      setPosicao(null);
      return;
    }
    const novaPosicao = await obterPosicao();
    if (montada.current) setPosicao(novaPosicao);
  }

  async function revisarPermissao() {
    const { canAskAgain } = await Location.getForegroundPermissionsAsync();
    if (canAskAgain) {
      await Location.requestForegroundPermissionsAsync();
    } else {
      await Linking.openSettings();
    }
    if (montada.current) await verificarPermissao();
  }

  useEffect(() => {
    montada.current = true;
    (async () => {
      await Location.requestForegroundPermissionsAsync();
      if (montada.current) await verificarPermissao();
    })();
    // Ao voltar para o app, só atualiza o mapa se a permissão mudou (por exemplo,
    // depois de liberar nas configurações). Assim o zoom e a seleção não se perdem.
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active' || !montada.current) return;
      void (async () => {
        const { status } = await Location.getForegroundPermissionsAsync();
        const atual: Permissao = status === 'granted' ? 'concedida' : 'negada';
        if (montada.current && atual !== ultimaPermissao.current) await verificarPermissao();
      })();
    });
    return () => {
      montada.current = false;
      assinatura.remove();
    };
  }, []);

  const marcadores = useMemo<MarcadorMapa[]>(
    () =>
      mapaDados.marcadores
        .map((m) => {
          const publicacao = publicacoesMock.find((p) => p.id === m.id);
          return publicacao ? { ...m, publicacao } : null;
        })
        .filter((m): m is MarcadorMapa => m !== null),
    [],
  );

  const selecionada = marcadores.find((m) => m.id === selecionadaId)?.publicacao ?? null;
  const centro: Coordenada = posicao ?? mapaDados.centroPadrao;

  const html = useMemo(
    () =>
      montarHtml(
        centro,
        posicao,
        marcadores.map((m) => ({ id: m.id, lat: m.lat, lng: m.lng, icone: m.icone })),
      ),
    [centro, posicao, marcadores],
  );

  function aoReceberMensagem(evento: { nativeEvent: { data: string } }) {
    try {
      const dados = JSON.parse(evento.nativeEvent.data) as { tipo: string; id?: string };
      if (dados.tipo === 'marcador' && dados.id) setSelecionadaId(dados.id);
      if (dados.tipo === 'falha') setFalhaMapa(true);
    } catch {
      // Mensagens inesperadas são ignoradas.
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.titulo} accessibilityRole="header">Perto de mim</Text>

        {permissao === 'negada' && (
          <View style={styles.aviso} accessibilityRole="alert">
            <Text style={styles.avisoTitulo}>Localização não autorizada</Text>
            <Text style={styles.avisoTexto}>
              Sem o GPS, o mapa mostra Belo Horizonte. Você pode autorizar a localização nas configurações ou continuar sem ela.
            </Text>
            <AppButton
              title="Revisar permissão"
              variant="outline"
              onPress={() => void revisarPermissao()}
            />
          </View>
        )}

        <View style={styles.mapa} accessibilityLabel="Mapa de oportunidades">
          <WebView
            originWhitelist={['about:blank']}
            source={{ html }}
            onMessage={aoReceberMensagem}
            onError={() => setFalhaMapa(true)}
            style={styles.webview}
          />
          {falhaMapa && (
            <View style={styles.falha} accessibilityRole="alert">
              <Text style={styles.falhaTexto}>Não foi possível carregar o mapa. Verifique sua conexão.</Text>
            </View>
          )}
        </View>

        {selecionada ? (
          <View style={styles.resumo} accessibilityRole="summary">
            <Text style={styles.resumoTipo}>{(mapaDados.rotulosTipo as Record<string, string>)[selecionada.tipo]}</Text>
            <Text style={styles.resumoTitulo}>{selecionada.titulo}</Text>
            <Text style={styles.resumoTexto}>{selecionada.descricao}</Text>
            <Text style={styles.resumoLocal}>{selecionada.local}</Text>
          </View>
        ) : (
          <Text style={styles.dica}>Toque em um marcador para ver a publicação.</Text>
        )}

        <Pressable accessibilityRole="button" onPress={() => router.navigate('/principal/explorar')}>
          <Text style={styles.link}>Continuar buscando sem GPS</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function montarHtml(
  centro: Coordenada,
  posicao: Coordenada | null,
  marcadores: { id: string; lat: number; lng: number; icone: string }[],
): string {
  const dados = JSON.stringify({ centro, posicao, marcadores });
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>html,body,#mapa{margin:0;height:100%;width:100%}</style>
</head>
<body>
<div id="mapa"></div>
<script>
function falhar() {
  window.ReactNativeWebView.postMessage(JSON.stringify({ tipo: 'falha' }));
}
</script>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" onerror="falhar()"></script>
<script>
if (typeof L === 'undefined') {
  falhar();
} else {
var dados = ${dados};
var mapa = L.map('mapa').setView([dados.centro.lat, dados.centro.lng], 13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap'
}).addTo(mapa);
var pontos = dados.marcadores.map(function (m) { return [m.lat, m.lng]; });
if (dados.posicao) {
  pontos.push([dados.posicao.lat, dados.posicao.lng]);
}
if (pontos.length > 0) {
  mapa.fitBounds(pontos, { padding: [40, 40], maxZoom: 14 });
}
dados.marcadores.forEach(function (m) {
  var icone = L.divIcon({
    className: '',
    html: '<div style="font-size:26px;text-align:center">' + m.icone + '</div>',
    iconSize: [34, 34],
    iconAnchor: [17, 17]
  });
  L.marker([m.lat, m.lng], { icon: icone }).addTo(mapa).on('click', function () {
    window.ReactNativeWebView.postMessage(JSON.stringify({ tipo: 'marcador', id: m.id }));
  });
});
if (dados.posicao) {
  L.circleMarker([dados.posicao.lat, dados.posicao.lng], {
    radius: 8, color: '#0A415C', fillColor: '#0A415C', fillOpacity: 1
  }).addTo(mapa);
}
}
</script>
</body>
</html>`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.background },
  conteudo: { padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.md },
  titulo: { color: UI.navy, fontSize: 26, fontWeight: '700' },
  aviso: { backgroundColor: UI.softBackground, borderRadius: radius.card, padding: spacing.lg, gap: spacing.sm },
  avisoTitulo: { color: UI.navy, fontWeight: '700', fontSize: 16 },
  avisoTexto: { color: UI.muted, fontSize: 14, lineHeight: 20 },
  mapa: { height: 340, borderRadius: radius.card, overflow: 'hidden', borderColor: UI.border, borderWidth: 1 },
  webview: { flex: 1, backgroundColor: '#E9EFE7' },
  falha: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: UI.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  falhaTexto: { color: UI.muted, fontSize: 14, textAlign: 'center' },
  resumo: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  resumoTipo: { color: UI.teal, fontWeight: '700', fontSize: 13 },
  resumoTitulo: { color: UI.navy, fontWeight: '700', fontSize: 17 },
  resumoTexto: { color: UI.muted, fontSize: 14, lineHeight: 20 },
  resumoLocal: { color: UI.navy, fontSize: 13, marginTop: spacing.xs },
  dica: { color: UI.muted, fontSize: 14 },
  link: { color: UI.teal, fontWeight: '700', textAlign: 'center', paddingVertical: spacing.md },
});
