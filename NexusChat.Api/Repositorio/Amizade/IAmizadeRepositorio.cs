using NexusChat.Models;

namespace NexusChat.Repositorio;

public interface IAmizadeRepositorio
{
    Task<Amizade?> ObterAmizadePorId(string amizadeId);
    Task<Amizade?> ObterAmizadeEntreUsuarios(string usuarioId1, string usuarioId2);
    Task<List<Amizade>> ObterAmizadesAceitasPorUsuario(string usuarioId);
    Task<List<Amizade>> ObterPedidosRecebidos(string usuarioId);
    Task CriarPedido(Amizade amizade);
    Task Atualizar(Amizade amizade);
    Task Remover(Amizade amizade);
}
