using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Models;
using NexusChat.Repositorio;

namespace NexusChat.Services;

public class MensagemService : IMensagemService
{
    private const int LimiteHistorico = 50;

    private readonly IMensagemRepositorio _mensagemRepositorio;
    private readonly IAmizadeRepositorio _amizadeRepositorio;

    public MensagemService(IMensagemRepositorio mensagemRepositorio, IAmizadeRepositorio amizadeRepositorio)
    {
        _mensagemRepositorio = mensagemRepositorio;
        _amizadeRepositorio = amizadeRepositorio;
    }

    // null se não forem amigos
    public async Task<List<MensagemResponse>?> Historico(string usuarioId, string amigoId)
    {
        if (!await SaoAmigos(usuarioId, amigoId)) return null;

        var ultimas = await _mensagemRepositorio.ListarUltimas(usuarioId, amigoId, LimiteHistorico);
        ultimas.Reverse();
        return ultimas;
    }

    // null se não forem amigos
    public async Task<MensagemResponse?> EnviarPrivada(string remetenteId, string remetenteNome, string destinatarioId, string texto)
    {
        if (!await SaoAmigos(remetenteId, destinatarioId)) return null;

        var nova = new Mensagem { RemetenteId = remetenteId, DestinatarioId = destinatarioId, Texto = texto };
        await _mensagemRepositorio.Criar(nova);

        return new MensagemResponse
        {
            Id = nova.Id,
            RemetenteId = remetenteId,
            DestinatarioId = destinatarioId,
            RemetenteNome = remetenteNome,
            Texto = texto,
            EnviadaEm = nova.EnviadaEm
        };
    }

    private async Task<bool> SaoAmigos(string usuarioId1, string usuarioId2)
    {
        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(usuarioId1, usuarioId2);
        return amizade?.Status == AmizadeStatus.Aceito;
    }
}
