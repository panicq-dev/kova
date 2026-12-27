using NexusChat.DTOs.Response;
using NexusChat.Models;

namespace NexusChat.Repositorio;

public interface IMensagemRepositorio
{
    Task<List<MensagemResponse>> ListarPrivadas(string usuarioId1, string usuarioId2, string? antesDe);
    Task<List<MensagemResponse>> ListarPorChat(string chatId, string? antesDe);
    Task<List<MensagemResponse>> BuscarPrivadas(string usuarioId1, string usuarioId2, string texto);
    Task<List<MensagemResponse>> ListarFixadas(string usuarioId1, string usuarioId2);
    Task Excluir(Mensagem mensagem);
    Task Criar(Mensagem mensagem);
    Task<Mensagem?> ObterPorId(string mensagemId);
    Task<MensagemResponse> ObterResponse(string mensagemId);
    Task<Anexo?> ObterAnexo(string anexoId);
    Task Salvar();
    Task AlternarReacao(string mensagemId, string usuarioId, string emoji);
    Task<Dictionary<string, string>> BuscarMembrosPorNome(string chatId, List<string> nomes);
    Task<List<string>> ListarMembrosDoChat(string chatId);
    Task<List<NaoLidasResponse>> ListarNaoLidas(string usuarioId);
    Task MarcarComoLida(string usuarioId, string conversaId);
}
