import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import { montarUrlApi } from "@/config/api";
import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";

type Preferencias = { usar_localizacao: boolean; aparecer_mapa: boolean };
export type Posicao = {
  latitude: number;
  longitude: number;
  timestamp: number;
};
const desativadas: Preferencias = {
  usar_localizacao: false,
  aparecer_mapa: false,
};

type Valor = {
  preferencias: Preferencias;
  posicao: Posicao | null;
  carregando: boolean;
  salvando: boolean;
  erro: string | null;
  atualizar: () => Promise<void>;
  alterarUso: (usar: boolean) => Promise<boolean>;
  alterarMapa: (aparecer: boolean) => Promise<boolean>;
  obterPosicao: () => Promise<Posicao | null>;
};
const Contexto = createContext<Valor | null>(null);

export function LocalizacaoProvider({ children }: { children: ReactNode }) {
  const { sessao } = useSessao();
  return (
    <EstadoLocalizacao
      key={sessao?.user.id ?? ""}
      usuario={sessao?.user.id ?? ""}
      token={sessao?.access_token ?? ""}
    >
      {children}
    </EstadoLocalizacao>
  );
}
function EstadoLocalizacao({
  children,
  usuario,
  token,
}: {
  children: ReactNode;
  usuario: string;
  token: string;
}) {
  const [preferencias, setPreferencias] = useState(desativadas);
  const [posicao, setPosicao] = useState<Posicao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const atual = useRef(desativadas);
  const geracao = useRef(0);
  const consulta = useRef(0);
  const identidade = useRef(usuario);
  const emMutacao = useRef(false);
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const chave = `localizacao-pendente:${usuario}`;

  const aplicar = useCallback((p: Preferencias) => {
    atual.current = p;
    setPreferencias(p);
    if (!p.usar_localizacao) {
      geracao.current++;
      setPosicao(null);
    }
  }, []);

  const requisitar = useCallback(
    async (p?: Preferencias): Promise<Preferencias> => {
      if (!token) throw new Error("Faça login para acessar suas preferências.");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(montarUrlApi("/usuarios/me/localizacao"), {
          method: p ? "PUT" : "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            ...(p ? { "Content-Type": "application/json" } : {}),
          },
          ...(p ? { body: JSON.stringify(p) } : {}),
          signal: controller.signal,
        });
        const dados = await res.json();
        if (!res.ok)
          throw new Error(
            dados?.error?.message ||
              "Não foi possível salvar suas preferências.",
          );
        if (
          typeof dados.usar_localizacao !== "boolean" ||
          typeof dados.aparecer_mapa !== "boolean"
        )
          throw new Error("Preferências inválidas.");
        return dados;
      } catch (e) {
        if (e instanceof Error && e.name !== "AbortError") throw e;
        throw new Error(
          "Não foi possível acessar suas preferências. Tente novamente.",
        );
      } finally {
        clearTimeout(timeout);
      }
    },
    [token],
  );

  const atualizar = useCallback(async () => {
    if (!usuario || emMutacao.current) return;
    const versao = ++consulta.current;
    try {
      // Uma revogação offline permanece como veto por conta, inclusive em nova sessão.
      const raw = await AsyncStorage.getItem(chave);
      if (identidade.current !== usuario || versao !== consulta.current) return;
      setCarregando(true);
      const pendente: Partial<Preferencias> | null = raw
        ? JSON.parse(raw)
        : null;
      const servidor = await requisitar();
      if (identidade.current !== usuario || versao !== consulta.current) return;
      let p = servidor;
      if (pendente) {
        const veto = {
          ...(pendente.usar_localizacao === false
            ? { usar_localizacao: false }
            : {}),
          ...(pendente.aparecer_mapa === false ? { aparecer_mapa: false } : {}),
        };
        const operacao = fila.current.then(() =>
          requisitar({ ...servidor, ...veto }),
        );
        fila.current = operacao.catch(() => undefined);
        p = await operacao;
      }
      if (identidade.current !== usuario || versao !== consulta.current) return;
      if (pendente) await AsyncStorage.removeItem(chave);
      if (identidade.current !== usuario || versao !== consulta.current) return;
      const permissao = p.usar_localizacao
        ? await Location.getForegroundPermissionsAsync()
        : null;
      if (identidade.current !== usuario || versao !== consulta.current) return;
      if (permissao && permissao.status !== "granted") {
        p = { ...p, usar_localizacao: false };
        aplicar(p);
        await AsyncStorage.setItem(
          chave,
          JSON.stringify({ usar_localizacao: false }),
        );
        const revogada = p;
        const operacao = fila.current.then(() => requisitar(revogada));
        fila.current = operacao.catch(() => undefined);
        await operacao;
        if (identidade.current !== usuario || versao !== consulta.current)
          return;
        await AsyncStorage.removeItem(chave);
        setErro(
          "Permissão do aparelho revogada. O uso da localização foi desativado; a busca manual continua disponível.",
        );
      } else {
        aplicar(p);
        setErro(null);
      }
    } catch (e) {
      if (identidade.current !== usuario || versao !== consulta.current) return;
      aplicar(desativadas);
      setErro(e instanceof Error ? e.message : "Preferências indisponíveis.");
    } finally {
      if (identidade.current === usuario && versao === consulta.current)
        setCarregando(false);
    }
  }, [usuario, chave, requisitar, aplicar]);

  const salvar = useCallback(
    async (p: Preferencias): Promise<boolean> => {
      const versao = ++consulta.current;
      if (
        !p.usar_localizacao ||
        p.usar_localizacao !== atual.current.usar_localizacao
      ) {
        geracao.current++;
        setPosicao(null);
      }
      setSalvando(true);
      setErro(null);
      emMutacao.current = true;
      // Desligar bloqueia imediatamente a coleta. Ligar só vale após persistir.
      if (!p.usar_localizacao)
        aplicar({ ...atual.current, usar_localizacao: false });
      if (!p.aparecer_mapa) aplicar({ ...atual.current, aparecer_mapa: false });
      try {
        // Armazena somente revogações; nunca reaplica uma autorização que falhou.
        if (!p.usar_localizacao || !p.aparecer_mapa) {
          const raw = await AsyncStorage.getItem(chave);
          const veto = raw ? JSON.parse(raw) : {};
          await AsyncStorage.setItem(
            chave,
            JSON.stringify({
              ...veto,
              ...(!p.usar_localizacao ? { usar_localizacao: false } : {}),
              ...(!p.aparecer_mapa ? { aparecer_mapa: false } : {}),
            }),
          );
        }
        const operacao = fila.current.then(() => requisitar(p));
        fila.current = operacao.catch(() => undefined);
        const resposta = await operacao;
        if (identidade.current !== usuario || versao !== consulta.current)
          return false;
        await AsyncStorage.removeItem(chave);
        if (identidade.current !== usuario || versao !== consulta.current)
          return false;
        aplicar(resposta);
        return true;
      } catch (e) {
        if (identidade.current === usuario && versao === consulta.current) {
          setErro(
            `${e instanceof Error ? e.message : "Falha ao salvar."} A visibilidade pública só muda após confirmação do servidor. Tente novamente.`,
          );
        }
        return false;
      } finally {
        if (identidade.current === usuario && versao === consulta.current) {
          setSalvando(false);
          emMutacao.current = false;
        }
      }
    },
    [aplicar, chave, requisitar, usuario],
  );

  const alterarUso = useCallback(
    async (usar: boolean) => {
      const versao = ++consulta.current;
      geracao.current++;
      setPosicao(null);
      if (usar) {
        emMutacao.current = true;
        setSalvando(true);
        try {
          const p = await Location.requestForegroundPermissionsAsync();
          if (versao !== consulta.current || identidade.current !== usuario)
            return false;
          if (p.status !== "granted") {
            setErro(
              "Permissão negada. Você pode continuar pela busca manual ou revisar a permissão nas configurações do aparelho.",
            );
            return false;
          }
        } catch {
          setErro("Não foi possível solicitar a permissão do aparelho.");
          return false;
        } finally {
          if (versao === consulta.current && identidade.current === usuario) {
            emMutacao.current = false;
            setSalvando(false);
          }
        }
      }
      if (versao !== consulta.current || identidade.current !== usuario)
        return false;
      return salvar({ ...atual.current, usar_localizacao: usar });
    },
    [salvar, usuario],
  );
  const alterarMapa = useCallback(
    (aparecer: boolean) =>
      salvar({ ...atual.current, aparecer_mapa: aparecer }),
    [salvar],
  );

  const obterPosicao = useCallback(async (): Promise<Posicao | null> => {
    const versao = ++geracao.current;
    setPosicao(null);
    if (!atual.current.usar_localizacao || !usuario) return null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if ((await Location.getForegroundPermissionsAsync()).status !== "granted")
        throw new Error(
          "Permissão de localização negada ou revogada. Use a busca manual.",
        );
      if (!(await Location.hasServicesEnabledAsync()))
        throw new Error(
          "Localização do aparelho desativada. Use a busca manual.",
        );
      if (versao !== geracao.current || identidade.current !== usuario)
        return null;
      const gps = await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () =>
              reject(
                new Error(
                  "A localização demorou demais. Tente novamente ou busque por localidade.",
                ),
              ),
            12000,
          );
        }),
      ]);
      if (
        !Number.isFinite(gps.coords.latitude) ||
        !Number.isFinite(gps.coords.longitude)
      )
        throw new Error("Posição inválida. Tente novamente.");
      if (
        Date.now() - gps.timestamp > 60000 ||
        gps.timestamp > Date.now() + 5000
      )
        throw new Error("Posição desatualizada. Tente novamente.");
      if (
        (await Location.getForegroundPermissionsAsync()).status !== "granted" ||
        !(await Location.hasServicesEnabledAsync())
      )
        throw new Error("Localização indisponível. Use a busca manual.");
      if (
        versao !== geracao.current ||
        identidade.current !== usuario ||
        !atual.current.usar_localizacao
      )
        return null;
      const p = {
        latitude: gps.coords.latitude,
        longitude: gps.coords.longitude,
        timestamp: gps.timestamp,
      };
      setPosicao(p);
      setErro(null);
      return p;
    } catch (e) {
      if (versao === geracao.current && identidade.current === usuario)
        setErro(e instanceof Error ? e.message : "Localização indisponível.");
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }, [usuario]);

  useEffect(() => {
    identidade.current = usuario;
    const consultas = consulta;
    const geracoes = geracao;
    const conta = identidade;
    // A fonte de verdade é externa; esta chamada inicia a sincronização da conta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void atualizar();
    const sub = AppState.addEventListener("change", (estado) => {
      geracao.current++;
      setPosicao(null);
      if (estado === "active") void atualizar();
    });
    return () => {
      consultas.current++;
      geracoes.current++;
      conta.current = "";
      sub.remove();
    };
  }, [atualizar, usuario]);

  useEffect(() => {
    if (!posicao) return;
    const timer = setTimeout(
      () => {
        geracao.current++;
        setPosicao(null);
      },
      Math.max(0, 60000 - (Date.now() - posicao.timestamp)),
    );
    return () => clearTimeout(timer);
  }, [posicao]);

  return (
    <Contexto.Provider
      value={{
        preferencias,
        posicao,
        carregando,
        salvando,
        erro,
        atualizar,
        alterarUso,
        alterarMapa,
        obterPosicao,
      }}
    >
      {children}
    </Contexto.Provider>
  );
}
export function useLocalizacao() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("LocalizacaoProvider ausente.");
  return valor;
}
