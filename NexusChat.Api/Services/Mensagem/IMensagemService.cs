using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public interface IMensagemService
{
    public Task<List<MensagemResponse>?> Historico(string usuarioId, string amigoId);
    public Task<MensagemResponse?> EnviarPrivada(string remetenteId, string remetenteNome, string destinatarioId, string texto);
}
