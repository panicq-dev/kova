using NexusChat.DTOs.Response;
using NexusChat.Models;

namespace NexusChat.Repositorio;

public interface IMensagemRepositorio
{
    Task<List<MensagemResponse>> ListarUltimas(string usuarioId1, string usuarioId2, int limite);
    Task Criar(Mensagem mensagem);
}
