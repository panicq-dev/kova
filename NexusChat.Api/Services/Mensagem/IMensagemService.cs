using NexusChat.DTOs.Response;
using NexusChat.Models;

namespace NexusChat.Services;

public interface IMensagemService
{
    public Task<List<MensagemResponse>?> Historico(string usuarioId, string amigoId, string? antesDe);
    public Task<List<MensagemResponse>?> Buscar(string usuarioId, string amigoId, string texto);
    public Task<List<MensagemResponse>?> Fixadas(string usuarioId, string amigoId);
    public Task<MensagemResponse?> Fixar(string usuarioId, string mensagemId);
    public Task<Mensagem?> Apagar(string usuarioId, string mensagemId);
    public Task<MensagemResponse?> EnviarPrivada(string remetenteId, string remetenteNome, string destinatarioId, string texto, string? respostaAId, List<Anexo>? anexos = null);
    public Task<bool> PodeAcessarChat(string usuarioId, string chatId);
    public Task<List<MensagemResponse>?> HistoricoDoChat(string usuarioId, string chatId, string? antesDe);
    public Task<MensagemResponse?> EnviarNoChat(string remetenteId, string remetenteNome, string chatId, string texto, string? respostaAId, List<Anexo>? anexos = null);
    public Task<Anexo?> ObterAnexo(string usuarioId, string anexoId);
    public Task<MensagemResponse?> Reagir(string usuarioId, string mensagemId, string emoji);
    public Task<MensagemResponse?> Editar(string usuarioId, string mensagemId, string texto);
    public Task<List<NaoLidasResponse>> ListarNaoLidas(string usuarioId);
    public Task<bool> Ler(string usuarioId, string conversaId);
}
