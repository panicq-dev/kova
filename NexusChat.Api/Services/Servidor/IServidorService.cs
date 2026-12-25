using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public interface IServidorService
{
    public Task<List<ServidorResponse>> Listar(string usuarioId);
    public Task<ServidorResponse?> Criar(string usuarioId, CriarServidorRequest request);
    public Task<ServidorResponse?> Entrar(string usuarioId, string codigo);
    public Task<List<MembroResponse>?> ListarMembros(string usuarioId, string codigo);
    public Task<ServidorResponse?> Renomear(string usuarioId, string servidorId, RenomearServidorRequest request);
    public Task<List<CargoResponse>?> ListarCargos(string usuarioId, string servidorId);
    public Task<CargoResponse?> CriarCargo(string usuarioId, string servidorId, CriarCargoRequest request);
    public Task<bool> AtribuirCargo(string usuarioId, string servidorId, string cargoId, string membroId);
    public Task<bool> RemoverCargo(string usuarioId, string servidorId, string cargoId, string membroId);
}
