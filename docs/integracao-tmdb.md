# Integração com o TMDB (DEV001)

## Visão geral
O OpinaFlix consulta a API v3 do TMDB (`https://api.themoviedb.org/3`) **somente pelo servidor**.
O navegador nunca vê o token.

| Arquivo | Papel |
| --- | --- |
| `src/lib/tmdb.server.ts` | Serviço dedicado: monta a requisição, autentica e trata erros |
| `src/lib/tmdb.functions.ts` | Funções de servidor chamadas pelas telas (exigem usuário logado) |
| `src/lib/tmdb.shared.ts` | Tipos, lista de endpoints permitidos, mapeamento e mensagens de erro |
| `src/lib/series-queries.ts` | Cache das consultas nas telas (5 min) |

## Autenticação
Exclusivamente Bearer Token, lido do segredo `TMDB_API_TOKEN`:

```
Authorization: Bearer ${TMDB_API_TOKEN}
accept: application/json
```

## Endpoints usados (escopo estrito de séries)
| Endpoint | Uso |
| --- | --- |
| `GET /search/tv` | Busca por nome (`language=pt-BR`; repete em `en-US` só se alguma sinopse vier vazia) |
| `GET /tv/{series_id}` | Detalhes: título, sinopse, gêneros, ano, nº de temporadas, pôster |
| `GET /tv/{series_id}/season/{season_number}` | Episódios da temporada (mesmo fallback de sinopse) |

Pôsteres e imagens: `https://image.tmdb.org/t/p/w500{caminho}`.

`/movie/*`, `/search/multi` e qualquer outro caminho são **bloqueados** por `assertTvEndpoint`
antes de qualquer chamada de rede.

## Tratamento de erros
As funções nunca lançam erro para a tela; devolvem `{ ok: false, error: { code, message } }`.

| Código | Quando | Mensagem exibida |
| --- | --- | --- |
| `network` | Sem conexão / falha de rede | "Não foi possível conectar ao serviço de séries…" |
| `unauthorized` | 401/403 (token inválido) | "O acesso ao catálogo de séries foi recusado…" |
| `not_found` | 404 | "Não encontramos essa série." |
| `rate_limited` | 429 | "Muitas buscas em pouco tempo…" |
| `invalid_request` | 400/422 | "Não foi possível entender essa busca…" |
| `server` | 5xx / resposta inválida | "O catálogo de séries está instável…" |
| `config` | Token ausente | "O serviço de séries ainda não está configurado…" |

Busca sem resultados retorna `ok: true` com lista vazia e a tela mostra **"Nenhuma série encontrada"**.

## Testes
`bunx vitest run src/lib` — cobre cabeçalhos de autenticação, bloqueio de endpoints de filmes,
fallback pt-BR → en-US, resultado vazio e mapeamento de erros.
