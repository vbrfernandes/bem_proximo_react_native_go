package enderecos

import (
	"bytes"
	"encoding/json"
	"regexp"
	"strings"
	"unicode/utf8"
)

// Limites iguais aos do endereço do cadastro (docs/15, seção 3) e às colunas
// da tabela endereco.
const (
	limiteLogradouro  = 200
	limiteNumero      = 20
	limiteComplemento = 100
	limiteBairro      = 100
	limiteCidade      = 100
)

var regexCEP = regexp.MustCompile(`^[0-9]{8}$`)

var ufs = map[string]bool{
	"AC": true, "AL": true, "AP": true, "AM": true, "BA": true, "CE": true,
	"DF": true, "ES": true, "GO": true, "MA": true, "MT": true, "MS": true,
	"MG": true, "PA": true, "PB": true, "PR": true, "PE": true, "PI": true,
	"RJ": true, "RN": true, "RS": true, "RO": true, "RR": true, "SC": true,
	"SP": true, "SE": true, "TO": true,
}

var camposPermitidos = map[string]bool{
	"cep": true, "logradouro": true, "numero": true, "complemento": true,
	"bairro": true, "cidade": true, "estado": true,
}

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

// lerTexto aceita somente string (null e outros tipos são rejeitados).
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

func camposDesconhecidos(campos map[string]json.RawMessage, erros map[string]string) {
	for nome := range campos {
		if !camposPermitidos[nome] {
			erros[nome] = "Campo não permitido."
		}
	}
}

// DecodificarCriacao lê o corpo do POST. Todos os campos são obrigatórios,
// exceto complemento (omitido ou vazio = sem complemento; null não é aceito,
// como no cadastro).
func DecodificarCriacao(corpo []byte) (Dados, error) {
	campos, err := lerObjeto(corpo)
	if err != nil {
		return Dados{}, err
	}

	erros := make(map[string]string)
	camposDesconhecidos(campos, erros)

	var dados Dados
	obrigatorio := func(nome string, destino *string) {
		raw, ok := campos[nome]
		if !ok {
			erros[nome] = "Campo obrigatório."
			return
		}
		texto, ok := lerTexto(raw)
		if !ok {
			erros[nome] = "Informe um texto."
			return
		}
		*destino = texto
	}

	obrigatorio("cep", &dados.CEP)
	obrigatorio("logradouro", &dados.Logradouro)
	obrigatorio("numero", &dados.Numero)
	obrigatorio("bairro", &dados.Bairro)
	obrigatorio("cidade", &dados.Cidade)
	obrigatorio("estado", &dados.Estado)

	if raw, ok := campos["complemento"]; ok {
		texto, ok := lerTexto(raw)
		if !ok {
			erros["complemento"] = "Informe um texto ou omita o campo."
		} else if texto != "" {
			dados.Complemento = &texto
		}
	}

	if len(erros) > 0 {
		return Dados{}, &ErroValidacao{Campos: erros}
	}
	return Normalizar(dados)
}

// Atualizacao guarda os campos enviados no PATCH. RawMessage diferencia
// campo ausente (não altera) de campo enviado.
type Atualizacao struct {
	campos map[string]json.RawMessage
}

// DecodificarAtualizacao lê o corpo do PATCH: ao menos um campo, todos
// conhecidos. A validação final acontece em Aplicar, sobre o endereço atual.
func DecodificarAtualizacao(corpo []byte) (Atualizacao, error) {
	campos, err := lerObjeto(corpo)
	if err != nil {
		return Atualizacao{}, err
	}
	if len(campos) == 0 {
		return Atualizacao{}, ErrDadosInvalidos
	}

	erros := make(map[string]string)
	camposDesconhecidos(campos, erros)
	if len(erros) > 0 {
		return Atualizacao{}, &ErroValidacao{Campos: erros}
	}
	return Atualizacao{campos: campos}, nil
}

// Aplicar junta os campos enviados com o endereço atual e valida o resultado
// completo. complemento null ou vazio remove o complemento.
func (a Atualizacao) Aplicar(atual Dados) (Dados, error) {
	novo := atual
	erros := make(map[string]string)

	substituir := func(nome string, destino *string) {
		raw, ok := a.campos[nome]
		if !ok {
			return
		}
		texto, ok := lerTexto(raw)
		if !ok {
			erros[nome] = "Informe um texto."
			return
		}
		*destino = texto
	}

	substituir("cep", &novo.CEP)
	substituir("logradouro", &novo.Logradouro)
	substituir("numero", &novo.Numero)
	substituir("bairro", &novo.Bairro)
	substituir("cidade", &novo.Cidade)
	substituir("estado", &novo.Estado)

	if raw, ok := a.campos["complemento"]; ok {
		if ehNull(raw) {
			novo.Complemento = nil
		} else if texto, ok := lerTexto(raw); !ok {
			erros["complemento"] = "Informe um texto ou null para remover."
		} else if texto == "" {
			novo.Complemento = nil
		} else {
			novo.Complemento = &texto
		}
	}

	if len(erros) > 0 {
		return Dados{}, &ErroValidacao{Campos: erros}
	}
	return Normalizar(novo)
}

// Normalizar valida o endereço completo. Endereços antigos sem CEP, rua ou
// número só podem ser editados se ficarem completos.
func Normalizar(d Dados) (Dados, error) {
	erros := make(map[string]string)

	d.CEP = strings.TrimSpace(d.CEP)
	d.Logradouro = strings.TrimSpace(d.Logradouro)
	d.Numero = strings.TrimSpace(d.Numero)
	d.Bairro = strings.TrimSpace(d.Bairro)
	d.Cidade = strings.TrimSpace(d.Cidade)
	d.Estado = strings.ToUpper(strings.TrimSpace(d.Estado))

	if !regexCEP.MatchString(d.CEP) {
		erros["cep"] = "CEP deve conter 8 dígitos."
	}
	texto := func(nome, valor string, limite int) {
		if valor == "" {
			erros[nome] = "Campo obrigatório."
		} else if utf8.RuneCountInString(valor) > limite {
			erros[nome] = "Texto muito longo."
		}
	}
	texto("logradouro", d.Logradouro, limiteLogradouro)
	texto("numero", d.Numero, limiteNumero)
	texto("bairro", d.Bairro, limiteBairro)
	texto("cidade", d.Cidade, limiteCidade)

	if !ufs[d.Estado] {
		erros["estado"] = "Informe a sigla de uma UF."
	}

	if d.Complemento != nil {
		complemento := strings.TrimSpace(*d.Complemento)
		if complemento == "" {
			d.Complemento = nil
		} else if utf8.RuneCountInString(complemento) > limiteComplemento {
			erros["complemento"] = "Texto muito longo."
		} else {
			d.Complemento = &complemento
		}
	}

	if len(erros) > 0 {
		return Dados{}, &ErroValidacao{Campos: erros}
	}
	return d, nil
}
