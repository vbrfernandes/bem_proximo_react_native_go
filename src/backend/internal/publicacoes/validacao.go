package publicacoes

import (
	"bytes"
	"encoding/json"
	"fmt"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

var regexUUID = regexp.MustCompile(
	`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`,
)

// Datas de validade e de campanha são dias do calendário brasileiro.
var fusoBrasilia = func() *time.Location {
	if fuso, err := time.LoadLocation("America/Sao_Paulo"); err == nil {
		return fuso
	}
	// Sem base de fusos no sistema: Brasília não tem horário de verão desde 2019.
	return time.FixedZone("BRT", -3*60*60)
}()

var prioridades = map[string]bool{"BAIXA": true, "MEDIA": true, "ALTA": true, "URGENTE": true}

var condicoes = map[string]bool{"NOVO": true, "SEMINOVO": true, "USADO_BOM_ESTADO": true}

// Campos aceitos no corpo. Os específicos só valem para o tipo indicado.
var (
	camposComuns = map[string]bool{
		"id": true, "tipo": true, "titulo": true, "descricao": true,
		"endereco_id": true, "itens": true, "fotos_pendentes": true,
	}
	camposPorTipo = map[Tipo]map[string]bool{
		TipoNecessidade: {"recorrente": true},
		TipoOferta:      {"validade": true},
		TipoCampanha:    {"inicio": true, "fim": true, "forma_entrega": true},
	}
	camposItem = map[string]bool{
		"categoria_id": true, "nome": true, "quantidade": true, "unidade": true,
		"prioridade": true, "condicao": true, "tamanho": true,
	}
)

// lerObjeto exige um único objeto JSON e devolve seus campos.
func lerObjeto(corpo []byte) (map[string]json.RawMessage, error) {
	corpo = bytes.TrimSpace(corpo)
	if len(corpo) == 0 || corpo[0] != '{' {
		return nil, ErrJSONInvalido
	}
	decodificador := json.NewDecoder(bytes.NewReader(corpo))
	var campos map[string]json.RawMessage
	if err := decodificador.Decode(&campos); err != nil {
		return nil, ErrJSONInvalido
	}
	if decodificador.More() {
		return nil, ErrJSONInvalido
	}
	return campos, nil
}

func ehNull(raw json.RawMessage) bool {
	return bytes.Equal(bytes.TrimSpace(raw), []byte("null"))
}

// lerTexto aceita somente string; tira espaços das pontas.
func lerTexto(raw json.RawMessage) (string, bool) {
	if len(raw) == 0 || ehNull(raw) {
		return "", false
	}
	var texto string
	if err := json.Unmarshal(raw, &texto); err != nil {
		return "", false
	}
	return strings.TrimSpace(texto), true
}

// semEspacosExtras junta espaços repetidos (usado em nomes e títulos).
func semEspacosExtras(texto string) string {
	return strings.Join(strings.Fields(texto), " ")
}

func tamanho(texto string) int { return utf8.RuneCountInString(texto) }

// validador acumula os erros por campo.
type validador struct {
	erros map[string]string
	// Campos recusados só por data no passado (ver ErroDataPassada).
	passado map[string]bool
}

func (v *validador) erroPassado(campo, mensagem string) {
	if _, existe := v.erros[campo]; !existe {
		v.erros[campo] = mensagem
		v.passado[campo] = true
	}
}

func (v *validador) erro(campo, mensagem string) {
	if _, existe := v.erros[campo]; !existe {
		v.erros[campo] = mensagem
	}
}

// textoObrigatorio lê campos[nome]; erros vão para prefixo+nome.
// normalizar junta espaços repetidos antes de medir o tamanho.
func (v *validador) textoObrigatorio(
	campos map[string]json.RawMessage,
	prefixo, nome string,
	min, max int,
	normalizar bool,
) string {
	chave := prefixo + nome
	raw, ok := campos[nome]
	if !ok {
		v.erro(chave, "Campo obrigatório.")
		return ""
	}
	texto, ok := lerTexto(raw)
	if !ok {
		v.erro(chave, "Informe um texto.")
		return ""
	}
	if normalizar {
		texto = semEspacosExtras(texto)
	}
	n := tamanho(texto)
	switch {
	case n == 0:
		v.erro(chave, "Campo obrigatório.")
	case n < min:
		v.erro(chave, fmt.Sprintf("Use pelo menos %d caracteres.", min))
	case n > max:
		v.erro(chave, fmt.Sprintf("Use no máximo %d caracteres.", max))
	}
	return texto
}

// textoOpcional devolve nil quando o campo é omitido, null ou vazio.
func (v *validador) textoOpcional(
	campos map[string]json.RawMessage,
	prefixo, nome string,
	max int,
) *string {
	chave := prefixo + nome
	raw, ok := campos[nome]
	if !ok || ehNull(raw) {
		return nil
	}
	texto, ok := lerTexto(raw)
	if !ok {
		v.erro(chave, "Informe um texto ou omita o campo.")
		return nil
	}
	if texto == "" {
		return nil
	}
	if tamanho(texto) > max {
		v.erro(chave, fmt.Sprintf("Use no máximo %d caracteres.", max))
		return nil
	}
	return &texto
}

// lerData aceita "AAAA-MM-DD" de um dia que existe.
func lerData(raw json.RawMessage) (time.Time, bool) {
	texto, ok := lerTexto(raw)
	if !ok {
		return time.Time{}, false
	}
	data, err := time.ParseInLocation("2006-01-02", texto, fusoBrasilia)
	if err != nil {
		return time.Time{}, false
	}
	return data, true
}

func diaDe(t time.Time) time.Time {
	t = t.In(fusoBrasilia)
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, fusoBrasilia)
}

// DecodificarCriacao valida o corpo do POST /publicacoes. agora é usado nas
// regras de data (validade e fim da campanha não podem estar no passado).
func DecodificarCriacao(corpo []byte, agora time.Time) (NovaPublicacao, error) {
	campos, err := lerObjeto(corpo)
	if err != nil {
		return NovaPublicacao{}, err
	}

	v := &validador{erros: make(map[string]string), passado: make(map[string]bool)}
	var nova NovaPublicacao

	// tipo primeiro: decide quais outros campos são aceitos.
	if raw, ok := campos["tipo"]; !ok {
		v.erro("tipo", "Campo obrigatório.")
	} else if texto, ok := lerTexto(raw); !ok {
		v.erro("tipo", "Informe um texto.")
	} else {
		tipo := Tipo(strings.ToUpper(texto))
		if _, valido := camposPorTipo[tipo]; valido {
			nova.Tipo = tipo
		} else {
			v.erro("tipo", "Use NECESSIDADE, OFERTA ou CAMPANHA.")
		}
	}

	for nome := range campos {
		if camposComuns[nome] {
			continue
		}
		if nova.Tipo != "" && camposPorTipo[nova.Tipo][nome] {
			continue
		}
		permitidoEmOutroTipo := false
		for _, especificos := range camposPorTipo {
			if especificos[nome] {
				permitidoEmOutroTipo = true
			}
		}
		if permitidoEmOutroTipo && nova.Tipo != "" {
			v.erro(nome, "Campo não permitido para este tipo de publicação.")
		} else if !permitidoEmOutroTipo {
			v.erro(nome, "Campo não permitido.")
		}
	}

	// id gerado pelo app (UUID): é o que evita duplicar ao repetir o envio.
	if raw, ok := campos["id"]; !ok {
		v.erro("id", "Campo obrigatório.")
	} else if texto, ok := lerTexto(raw); !ok || !regexUUID.MatchString(texto) {
		v.erro("id", "Informe um UUID.")
	} else {
		nova.ID = strings.ToLower(texto)
	}

	if raw, ok := campos["fotos_pendentes"]; ok {
		if ehNull(raw) || json.Unmarshal(raw, &nova.FotosPendentes) != nil {
			v.erro("fotos_pendentes", "Use true ou false.")
		}
	}

	nova.Titulo = v.textoObrigatorio(campos, "", "titulo", TituloMin, TituloMax, true)
	nova.Descricao = v.textoObrigatorio(campos, "", "descricao", DescricaoMin, DescricaoMax, false)

	// Endereço é opcional (docs/02 e docs/05): sem ele a publicação não aparece no mapa.
	if raw, ok := campos["endereco_id"]; ok && !ehNull(raw) {
		texto, ok := lerTexto(raw)
		if !ok || !regexUUID.MatchString(texto) {
			v.erro("endereco_id", "Informe o id de um endereço seu ou null.")
		} else {
			id := strings.ToLower(texto)
			nova.EnderecoID = &id
		}
	}

	nova.Itens = v.itens(campos["itens"], nova.Tipo)

	hoje := diaDe(agora)
	switch nova.Tipo {
	case TipoNecessidade:
		if raw, ok := campos["recorrente"]; ok && !ehNull(raw) {
			if err := json.Unmarshal(raw, &nova.Recorrente); err != nil {
				v.erro("recorrente", "Use true ou false.")
			}
		}
	case TipoOferta:
		if raw, ok := campos["validade"]; ok && !ehNull(raw) {
			data, ok := lerData(raw)
			switch {
			case !ok:
				v.erro("validade", "Use uma data no formato AAAA-MM-DD.")
			case data.Before(hoje):
				v.erroPassado("validade", "A validade não pode estar no passado.")
			default:
				// Vale até o fim do dia informado.
				fim := data.Add(24*time.Hour - time.Second)
				nova.Validade = &fim
			}
		}
	case TipoCampanha:
		inicio, inicioOK := v.dataObrigatoria(campos, "inicio")
		fim, fimOK := v.dataObrigatoria(campos, "fim")
		if inicioOK && fimOK {
			switch {
			case fim.Before(inicio):
				v.erro("fim", "A data final deve ser igual ou posterior à inicial.")
			case fim.Before(hoje):
				v.erroPassado("fim", "A campanha não pode terminar no passado.")
			case fim.Sub(inicio) > CampanhaDiasMax*24*time.Hour:
				v.erro("fim", fmt.Sprintf("A campanha pode durar no máximo %d dias.", CampanhaDiasMax))
			}
		}
		nova.Inicio = inicio.Format("2006-01-02")
		nova.Fim = fim.Format("2006-01-02")
		nova.FormaEntrega = v.textoObrigatorio(campos, "", "forma_entrega", 1, FormaEntregaMax, true)
	}

	if len(v.erros) > 0 {
		erro := &ErroValidacao{Campos: v.erros}
		soData := nova.ID != ""
		for campo := range v.erros {
			if !v.passado[campo] {
				soData = false
			}
		}
		if soData {
			return NovaPublicacao{}, &ErroDataPassada{ID: nova.ID, Validacao: erro}
		}
		return NovaPublicacao{}, erro
	}
	return nova, nil
}

func (v *validador) dataObrigatoria(campos map[string]json.RawMessage, nome string) (time.Time, bool) {
	raw, ok := campos[nome]
	if !ok || ehNull(raw) {
		v.erro(nome, "Campo obrigatório.")
		return time.Time{}, false
	}
	data, ok := lerData(raw)
	if !ok {
		v.erro(nome, "Use uma data no formato AAAA-MM-DD.")
		return time.Time{}, false
	}
	return data, true
}

// itens valida a lista de itens. Prioridade é obrigatória em NECESSIDADE e
// opcional em CAMPANHA; condição só existe em OFERTA.
func (v *validador) itens(raw json.RawMessage, tipo Tipo) []ItemNovo {
	if len(raw) == 0 {
		v.erro("itens", "Campo obrigatório.")
		return nil
	}
	var lista []json.RawMessage
	if ehNull(raw) || json.Unmarshal(raw, &lista) != nil {
		v.erro("itens", "Informe uma lista de itens.")
		return nil
	}
	if len(lista) == 0 {
		v.erro("itens", "Informe pelo menos um item.")
		return nil
	}
	if len(lista) > ItensMax {
		v.erro("itens", fmt.Sprintf("Informe no máximo %d itens.", ItensMax))
		return nil
	}

	itens := make([]ItemNovo, 0, len(lista))
	vistos := make(map[string]int)
	for i, rawItem := range lista {
		prefixo := fmt.Sprintf("itens[%d].", i)
		campos, err := lerObjeto(rawItem)
		if err != nil {
			v.erro(fmt.Sprintf("itens[%d]", i), "Informe um objeto.")
			continue
		}
		for nome := range campos {
			if !camposItem[nome] {
				v.erro(prefixo+nome, "Campo não permitido.")
			}
		}

		var item ItemNovo
		if r, ok := campos["categoria_id"]; !ok {
			v.erro(prefixo+"categoria_id", "Campo obrigatório.")
		} else if texto, ok := lerTexto(r); !ok || !regexUUID.MatchString(texto) {
			v.erro(prefixo+"categoria_id", "Escolha uma categoria.")
		} else {
			item.CategoriaID = strings.ToLower(texto)
		}

		item.Nome = v.textoObrigatorio(campos, prefixo, "nome", ItemNomeMin, ItemNomeMax, true)

		if r, ok := campos["quantidade"]; !ok {
			v.erro(prefixo+"quantidade", "Campo obrigatório.")
		} else {
			var quantidade json.Number
			decodificador := json.NewDecoder(bytes.NewReader(r))
			decodificador.UseNumber()
			n, convErr := int64(0), decodificador.Decode(&quantidade)
			if convErr == nil {
				n, convErr = quantidade.Int64()
			}
			switch {
			case convErr != nil:
				v.erro(prefixo+"quantidade", "Informe um número inteiro.")
			case n < 1 || n > QuantidadeMax:
				v.erro(prefixo+"quantidade", fmt.Sprintf("Use um número de 1 a %d.", QuantidadeMax))
			default:
				item.Quantidade = int(n)
			}
		}

		if r, ok := campos["unidade"]; !ok {
			v.erro(prefixo+"unidade", "Campo obrigatório.")
		} else if texto, ok := lerTexto(r); !ok || texto == "" {
			v.erro(prefixo+"unidade", "Informe a unidade.")
		} else if tamanho(texto) > UnidadeMax {
			v.erro(prefixo+"unidade", fmt.Sprintf("Use no máximo %d caracteres.", UnidadeMax))
		} else {
			item.Unidade = texto
		}

		item.Tamanho = v.textoOpcional(campos, prefixo, "tamanho", TamanhoMax)

		item.Prioridade = v.enum(campos, prefixo, "prioridade", prioridades,
			"Use BAIXA, MEDIA, ALTA ou URGENTE.")
		item.Condicao = v.enum(campos, prefixo, "condicao", condicoes,
			"Use NOVO, SEMINOVO ou USADO_BOM_ESTADO.")

		switch tipo {
		case TipoNecessidade:
			if item.Prioridade == nil {
				v.erro(prefixo+"prioridade", "Escolha a urgência.")
			}
			if _, ok := campos["condicao"]; ok {
				v.erro(prefixo+"condicao", "Campo não permitido para este tipo de publicação.")
			}
		case TipoOferta:
			if _, ok := campos["prioridade"]; ok {
				v.erro(prefixo+"prioridade", "Campo não permitido para este tipo de publicação.")
			}
		case TipoCampanha:
			if _, ok := campos["condicao"]; ok {
				v.erro(prefixo+"condicao", "Campo não permitido para este tipo de publicação.")
			}
		}

		// O mesmo item (categoria + nome) não pode aparecer duas vezes.
		if item.CategoriaID != "" && item.Nome != "" {
			chave := item.CategoriaID + "|" + strings.ToLower(item.Nome)
			if anterior, repetido := vistos[chave]; repetido {
				v.erro(prefixo+"nome", fmt.Sprintf("Item repetido (igual ao item %d).", anterior+1))
			} else {
				vistos[chave] = i
			}
		}

		itens = append(itens, item)
	}
	return itens
}

// enum lê um campo opcional com valores fixos (aceita minúsculas).
func (v *validador) enum(
	campos map[string]json.RawMessage,
	prefixo, nome string,
	validos map[string]bool,
	mensagem string,
) *string {
	raw, ok := campos[nome]
	if !ok || ehNull(raw) {
		return nil
	}
	texto, ok := lerTexto(raw)
	valor := strings.ToUpper(texto)
	if !ok || !validos[valor] {
		v.erro(prefixo+nome, mensagem)
		return nil
	}
	return &valor
}
