using NexusChat.DTOs.Response;
using NexusChat.Models;

namespace NexusChat.Repositorio;

public interface IMensagemRepositorio
{
    Task<List<MensagemResponse>> ListarPrivadas(string usuarioId1, string usuarioId2);
    Task<List<MensagemResponse>> ListarPorChat(string chatId);
    Task Criar(Mensagem mensagem);
}
