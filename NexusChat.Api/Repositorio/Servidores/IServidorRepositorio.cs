using NexusChat.Models;

namespace NexusChat.Repositorio;

public interface IServidorRepositorio
{
    Task<List<Servidor>> ListarPorMembro(string usuarioId);
    Task Criar(Servidor servidor, Chat chatInicial);
    Task<Servidor?> BuscarPorCodigo(string codigo);
    Task<List<string>> BuscarMembros(string codigo);
    Task Salvar();
}
