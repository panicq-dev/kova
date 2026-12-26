using Livekit.Server.Sdk.Dotnet;
using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public static class TokenDeVoz
{
    public static VozResponse Criar(IConfiguration config, string usuarioId, string nome, string sala)
    {
        var token = new AccessToken(config["LiveKit:Key"], config["LiveKit:Secret"])
            .WithIdentity(usuarioId)
            .WithName(nome)
            .WithTtl(TimeSpan.FromMinutes(5))
            .WithGrants(new VideoGrants { RoomJoin = true, Room = sala })
            .ToJwt();

        return new VozResponse { Url = config["LiveKit:Url"]!, Token = token };
    }
}
