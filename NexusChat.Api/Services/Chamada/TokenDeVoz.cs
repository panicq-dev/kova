using Livekit.Server.Sdk.Dotnet;
using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public static class TokenDeVoz
{
    public static VozResponse Criar(IConfiguration config, string usuarioId, string nome, string sala, bool silenciado = false)
    {
        var permissoes = new VideoGrants { RoomJoin = true, Room = sala };
        if (silenciado) permissoes.CanPublishSources = ["camera", "screen_share", "screen_share_audio"];

        var token = new AccessToken(config["LiveKit:Key"], config["LiveKit:Secret"])
            .WithIdentity(usuarioId)
            .WithName(nome)
            .WithTtl(TimeSpan.FromMinutes(5))
            .WithGrants(permissoes)
            .ToJwt();

        return new VozResponse { Url = config["LiveKit:Url"]!, Token = token };
    }
}
