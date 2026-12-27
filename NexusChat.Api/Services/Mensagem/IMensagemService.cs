using NexusChat.DTOs.Response;
using NexusChat.Models;

namespace NexusChat.Services;

public interface IMensagemService
{
    public Task<List<MensagemResponse>?> Historico(string usuarioId, string amigoId);
    public Task<MensagemResponse?> EnviarPrivada(string remetenteId, string remetenteNome, string destinatarioId, string texto, string? respostaAId, List<Anexo>? anexos = null);
    public Task<bool> PodeAcessarChat(string usuarioId, string chatId);
    public Task<List<MensagemResponse>?> HistoricoDoChat(string usuarioId, string chatId);
    public Task<MensagemResponse?> EnviarNoChat(string remetenteId, string remetenteNome, string chatId, string texto, string? respostaAId, List<Anexo>? anexos = null);
    public Task<Anexo?> ObterAnexo(string usuarioId, string anexoId);
    public Task<MensagemResponse?> Reagir(string usuarioId, string mensagemId, string emoji);
    public Task<MensagemResponse?> Editar(string usuarioId, string mensagemId, string texto);
    public Task<List<MencoesResponse>> ListarMencoes(string usuarioId);
    public Task LerMencoes(string usuarioId, string chatId);
}
