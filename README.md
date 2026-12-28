# Kova 💜

Um lugar para jogar, conversar e ligar para os amigos, direto do navegador. Inspirado no Discord, mas construído do zero.

### 👉 [Abrir o Kova](https://kova-five-lac.vercel.app)

É só criar uma conta e chamar alguém. Se o primeiro acesso demorar um pouquinho, é normal: a hospedagem gratuita dorme quando ninguém está usando.

![Servidor no Kova, com canais de texto e de voz, conversa e lista de membros](docs/prints/servidor.png)

## O que dá para fazer

### Criar um servidor para a turma

Organize canais de texto e de voz em categorias, convide os amigos com um clique ou pelo link, crie cargos com permissões e escolha as cores do servidor. Quem modera pode silenciar na voz, expulsar e banir. Nas conversas dá para mencionar, responder, reagir, editar, apagar e enviar arquivos de até 10 MB.

### Ligar para os amigos

Chamadas de voz com câmera e compartilhamento de tela, tanto na conversa privada quanto nos canais de voz. Cada um ajusta o volume das outras pessoas só para si e, no Chrome e no Edge, a chamada vira uma janelinha flutuante enquanto você compartilha a tela.

![Chamada entre duas pessoas dentro da conversa privada](docs/prints/chamada.png)

### Cuidar das amizades

Veja quem está online, responda aos pedidos que chegaram e acompanhe ou cancele os que você enviou.

![Tela de amigos com pedidos recebidos e enviados](docs/prints/amigos.png)

### Não perder nada

Mensagens não lidas, menções e pedidos de amizade aparecem com um aviso na hora. E tudo funciona no celular também:

<img src="docs/prints/celular.png" alt="Kova no celular, com avisos de mensagens não lidas" width="280">

## Por que "Kova"?

O projeto começou como *Nexus*. Troquei por **Kova** por ser mais curto, direto e combinar melhor com a identidade que eu queria. O nome antigo ainda aparece em algumas pastas do código.

## Feito com

| Parte | Tecnologias |
| --- | --- |
| Site | Next.js, React, TypeScript e Tailwind CSS |
| API | C#, ASP.NET Core e Entity Framework Core |
| Tempo real | SignalR |
| Voz e vídeo | LiveKit |
| Banco de dados | PostgreSQL |

O código do site fica em [`nexuschat-web`](nexuschat-web) e o da API em [`NexusChat.Api`](NexusChat.Api).

## Rodar no seu computador

Você vai precisar do [.NET SDK 10](https://dotnet.microsoft.com/), do [Node.js](https://nodejs.org/), de um PostgreSQL e, para as chamadas, de um projeto no [LiveKit](https://livekit.io/).

**1. Configure e inicie a API.** Os segredos ficam fora do repositório, em `dotnet user-secrets`:

```bash
cd NexusChat.Api
dotnet tool install --global dotnet-ef
dotnet user-secrets set "JWTKey:Key" "<texto aleatório com 32 caracteres ou mais>"
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<conexão do PostgreSQL>"
dotnet user-secrets set "LiveKit:Url" "<url>"
dotnet user-secrets set "LiveKit:Key" "<chave>"
dotnet user-secrets set "LiveKit:Secret" "<segredo>"
dotnet ef database update
dotnet run --launch-profile http
```

**2. Em outro terminal, inicie o site:**

```bash
cd nexuschat-web
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:5241" > .env.local
npm run dev
```

Pronto! Abra [localhost:3000](http://localhost:3000).

<details>
<summary>Configurações opcionais da API</summary>

* `Site:Origens`: endereços do site que podem usar a API, separados por vírgula (padrão: `http://localhost:3000`)
* `Email:Servidor`, `Email:Porta`, `Email:Usuario`, `Email:Senha`, `Email:Remetente`: SMTP com STARTTLS para a recuperação de senha. Sem eles, a tela avisa que ela não está disponível

</details>

<details>
<summary>Como publicar uma versão nova</summary>

No servidor, os segredos viram variáveis de ambiente, com `__` no lugar de `:`.

1. **Banco:** as migrations não rodam sozinhas. Se a versão muda o banco, rode antes `dotnet ef database update --connection "<conexão>"`
2. **API:** o Render publica a cada envio para a `main`, seguindo o [`render.yaml`](render.yaml). Também serve qualquer hospedagem com Docker e WebSocket
3. **Site:** fica na Vercel, com a variável `NEXT_PUBLIC_API_URL`. A publicação é manual: `npx vercel --prod` dentro de `nexuschat-web`

</details>

## Status

Em desenvolvimento. A base já funciona, e novos recursos chegam aos poucos.
