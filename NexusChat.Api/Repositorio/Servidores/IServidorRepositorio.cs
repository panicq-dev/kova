using NexusChat.Api.Models;
using NexusChat.Models;

namespace NexusChat.Repositorio;

public interface IServidorRepositorio
{
    Task<List<Servidor>> ListarPorMembro(string usuarioId);
    Task Criar(Servidor servidor, Chat chatInicial);
    Task<Servidor?> BuscarPorCodigo(string codigo);
    Task<Servidor?> BuscarPorId(string servidorId);
    Task<List<Usuario>> BuscarMembros(string servidorId);
    Task<List<Cargo>> ListarCargos(string servidorId);
    Task<List<Cargo>> ListarCargosDoUsuario(string usuarioId);
    Task CriarCargo(Cargo cargo);
    Task ExcluirCargo(Cargo cargo);
    Task<Cargo?> BuscarCargo(string cargoId, string servidorId);
    Task Salvar();
}
