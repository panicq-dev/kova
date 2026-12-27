using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public interface IAmizadeService
{
    public Task<SolicitacaoAmizadeResponse> RecusarAmizade(string amizadeId, string usuarioId);
    public Task<SolicitacaoAmizadeResponse> AceitarPedido(string amizadeId, string destinatarioId);
    public Task<SolicitacaoAmizadeResponse> EnviarPedido(string solicitanteId, string destinatarioId);
    public Task<bool> DesfazerAmizade(string usuarioId, string amigoId);
    public Task<List<AmigosResponse>> ListarAmigos(string usuarioId);
    public Task<List<PedidoAmizadeResponse>> ListarPedidos(string usuarioId);
}