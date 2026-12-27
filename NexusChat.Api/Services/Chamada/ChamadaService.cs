using Livekit.Server.Sdk.Dotnet;
using Microsoft.AspNetCore.SignalR;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Hubs;
using NexusChat.Repositorio;

namespace NexusChat.Services;

public class ChamadaService
{
    private readonly IAmizadeRepositorio _amizadeRepositorio;
    private readonly IHubContext<ChatHub> _hub;
    private readonly RoomServiceClient _salas;
    private readonly IConfiguration _config;

    public ChamadaService(IAmizadeRepositorio amizadeRepositorio, IHubContext<ChatHub> hub, RoomServiceClient salas, IConfiguration config)
    {
        _amizadeRepositorio = amizadeRepositorio;
        _hub = hub;
        _salas = salas;
        _config = config;
    }

    public async Task<VozResponse?> Entrar(string usuarioId, string nome, string amigoId)
    {
        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(usuarioId, amigoId);
        if (amizade?.Status != AmizadeStatus.Aceito) return null;

        var sala = string.CompareOrdinal(usuarioId, amigoId) < 0 ? $"privado:{usuarioId}:{amigoId}" : $"privado:{amigoId}:{usuarioId}";
        var abertas = await _salas.ListRooms(new ListRoomsRequest { Names = { sala } });
        var amigoEsperando = abertas.Rooms.Count > 0 && await EstaNaSala(sala, amigoId);

        await _hub.Clients.User(usuarioId).SendAsync("ChamadaAtendida", amigoId);
        if (!amigoEsperando) await _hub.Clients.User(amigoId).SendAsync("ChamadaRecebida", usuarioId, nome);

        return TokenDeVoz.Criar(_config, usuarioId, nome, sala);
    }

    private async Task<bool> EstaNaSala(string sala, string usuarioId)
    {
        try
        {
            var lista = await _salas.ListParticipants(new ListParticipantsRequest { Room = sala });
            return lista.Participants.Any(p => p.Identity == usuarioId);
        }
        catch (TwirpException erro) when (erro.Status == 404)
        {
            // a sala acabou de fechar e o LiveKit ainda a listava
            return false;
        }
    }

    public async Task Encerrar(string usuarioId, string amigoId)
    {
        await _hub.Clients.User(usuarioId).SendAsync("ChamadaAtendida", amigoId);
        await _hub.Clients.User(amigoId).SendAsync("ChamadaEncerrada", usuarioId);
    }
}
