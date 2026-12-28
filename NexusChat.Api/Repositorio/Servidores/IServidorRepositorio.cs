using NexusChat.Api.Models;
using NexusChat.Models;

namespace NexusChat.Repositorio;

public interface IServidorRepositorio
{
    Task<List<Servidor>> ListarPorMembro(string usuarioId);
    Task<int> ContarEmComum(string usuarioId, string outroId);
    Task Criar(Servidor servidor, Chat chatInicial);
    Task<Servidor?> BuscarPorCodigo(string codigo);
    Task<Servidor?> BuscarPorId(string servidorId);
    Task<List<Usuario>> BuscarMembros(string servidorId);
    Task MarcarChatsComoLidos(string usuarioId, string servidorId);
    Task<bool> RemoverMembro(string servidorId, string membroId);
    Task<Restricao?> BuscarRestricao(string servidorId, string usuarioId);
    Task<List<Restricao>> ListarRestricoes(string servidorId);
    Task Restringir(string servidorId, string usuarioId, bool banido);
    Task<bool> TirarRestricao(string servidorId, string usuarioId, bool banido);
    Task Excluir(Servidor servidor);
    Task<List<Cargo>> ListarCargos(string servidorId);
    Task<List<Cargo>> ListarCargosDoUsuario(string usuarioId);
    Task CriarCargo(Cargo cargo);
    Task ExcluirCargo(Cargo cargo);
    Task<Cargo?> BuscarCargo(string cargoId, string servidorId);
    Task Salvar();
}
