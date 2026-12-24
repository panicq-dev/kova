using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public interface IServidorService
{
    public Task<List<ServidorResponse>> Listar(string usuarioId);
    public Task<ServidorResponse?> Criar(string usuarioId, CriarServidorRequest request);
    public Task<ServidorResponse?> Entrar(string usuarioId, string codigo);
    public Task<List<string>?> ListarMembros(string usuarioId, string codigo);
}
