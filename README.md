# OpinaFlix Series Journal

Com a ascensão de diversos serviços de streaming nos últimos anos, a produção de conteúdos como filmes, séries e documentários aumentou de forma absurda. Desse modo, plataformas que permitem o catálogo de mídia através de um diário ficaram cada vez mais populares, como o Letterboxd, Trakt e Serializd, porém, pelas pesquisas de nossa equipe, elas não atendem a todas as necessidades dos usuários. Por exemplo, o Letterboxd permite apenas o catálogo de filmes e algumas minisséries, já o Trakt permite ambos, o que deixa o serviço muito inchado e o Serializd tem uma interface pouco amigável e visual estranho. Todos esses serviços cumprem seu papel, mas eles apresentam uma curva de aprendizado relativamente árdua, exigindo que o usuário aprenda a fazer ações simples com “tentativa e erro”. Portanto, nossa ideia é fazer uma plataforma em que seja possível catalogar apenas as séries e minisséries, que seja de simples acesso e que possua uma navegação fluida e intuitiva, que demos o nome de “OpinaFlix”.

Integração com a API do TMDB (DEV001):

Crie um serviço dedicado para comunicação com a API v3 do TMDB ([https://api.themoviedb.org/3](https://api.themoviedb.org/3)).   

Autenticação: Utilize exclusivamente autenticação via Bearer Token no cabeçalho das requisições (Authorization: Bearer ${TMDB_API_TOKEN} e accept: application/json), lendo a credencial a partir da variável/segredo TMDB_API_TOKEN. Me solicite a inserção desse segredo para que eu possa configurá-lo.

Escopo estrito de Séries: Como a plataforma cataloga apenas séries e minisséries, utilize estritamente os endpoints de TV:   

GET /search/tv para a busca por nome (com parâmetro language=pt-BR e fallback para en-US caso a sinopse venha vazia);   

GET /tv/{series_id} para exibir os detalhes completos da série (título, sinopse, gêneros, ano de lançamento, número de temporadas e pôster via [https://image.tmdb.org/t/p/w500](https://image.tmdb.org/t/p/w500)

GET /tv/{series_id}/season/{season_number} para listar os episódios de cada temporada.   

Proibições e Tratamento: Nunca utilize endpoints de filmes (/movie) ou busca mista (/search/multi). Implemente tratamento para resultados vazios ("Nenhuma série encontrada") e falhas de rede/API. 

Monte o layout base, a paleta de cores e as telas da Sprint 1 (Login, Cadastro, Configuração de Perfil e Busca).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0b335bea-4448-47e0-ab91-d0336f8bf7dd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
