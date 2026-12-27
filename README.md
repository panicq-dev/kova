# Kova 💜

Uma aplicação web de conversas em tempo real feita para jogar e trocar ideia com os amigos — inspirada no Discord, mas construída do zero.

O projeto começou com o nome *Nexus*, mas acabei mudando para **Kova** por ser mais curto, direto e combinar melhor com a identidade que eu queria dar para a plataforma.

## Status

Em desenvolvimento. A base do projeto já está funcionando e sigo construindo os próximos recursos aos poucos.

## Tecnologias

* **Back-end:** C#, .NET, ASP.NET Core e Entity Framework Core
* **Tempo real e mensageria:** SignalR e RabbitMQ
* **Banco de dados:** PostgreSQL
* **Front-end:** Next.js, React, TypeScript e Tailwind CSS

## Como rodar

### Pré-requisitos
* [.NET SDK](https://dotnet.microsoft.com/)
* [Node.js](https://nodejs.org/)
* PostgreSQL

### Back-end

Os segredos ficam fora do repositório, em `dotnet user-secrets` (no servidor, em variáveis de ambiente com `__` no lugar de `:`):

```bash
cd NexusChat.Api
dotnet user-secrets set "JWTKey:Key" "<texto aleatório com 32 caracteres ou mais>"
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<conexão do PostgreSQL>"
dotnet user-secrets set "LiveKit:Url" "<url>"
dotnet user-secrets set "LiveKit:Key" "<chave>"
dotnet user-secrets set "LiveKit:Secret" "<segredo>"
dotnet ef database update
dotnet run --launch-profile http
```

Opcionais:

* `Site:Origens`: endereços do site que podem usar a API, separados por vírgula (padrão: `http://localhost:3000`)
* `Email:Servidor`, `Email:Porta`, `Email:Usuario`, `Email:Senha`, `Email:Remetente`: SMTP com STARTTLS para a recuperação de senha. Sem eles, a tela avisa que ela não está disponível

### Front-end
```bash
cd nexuschat-web
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:5241" > .env.local
npm run dev
```

## Publicação

* **Site:** Vercel, com a pasta `nexuschat-web` e a variável `NEXT_PUBLIC_API_URL`
* **API:** qualquer hospedagem com Docker e WebSocket (`NexusChat.Api/Dockerfile`). O `render.yaml` já descreve o serviço para o Render
* As migrations não rodam sozinhas: `dotnet ef database update --connection "<conexão>"` antes de publicar uma versão que muda o banco
