using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;

using NexusChat.Enums;

namespace NexusChat.Services;

public interface IServidorService
{
    public Task<List<ServidorResponse>> Listar(string usuarioId);
    public Task<int> ContarEmComum(string usuarioId, string outroId);
    public Task<ServidorResponse?> Criar(string usuarioId, CriarServidorRequest request);
    public Task<ServidorResponse?> Entrar(string usuarioId, string codigo);
    public Task<List<MembroResponse>?> ListarMembros(string usuarioId, string codigo);
    public Task<ServidorResponse?> Editar(string usuarioId, string servidorId, EditarServidorRequest request);
    public Task<ServidorResponse?> TrocarConvite(string usuarioId, string servidorId);
    public Task<bool> Excluir(string usuarioId, string servidorId);
    public Task<bool> Sair(string usuarioId, string servidorId);
    public Task<bool> ExpulsarMembro(string usuarioId, string servidorId, string membroId);
    public Task<List<BanidoResponse>?> ListarBanidos(string usuarioId, string servidorId);
    public Task<bool> Banir(string usuarioId, string servidorId, string membroId);
    public Task<bool> Desbanir(string usuarioId, string servidorId, string banidoId);
    public Task<bool> EstaSilenciado(string usuarioId, string servidorId);
    public Task<bool> Silenciar(string usuarioId, string servidorId, string membroId, bool silenciar);
    public Task<List<CargoResponse>?> ListarCargos(string usuarioId, string servidorId);
    public Task<CargoResponse?> CriarCargo(string usuarioId, string servidorId, SalvarCargoRequest request);
    public Task<CargoResponse?> EditarCargo(string usuarioId, string servidorId, string cargoId, SalvarCargoRequest request);
    public Task<bool> OrdenarCargos(string usuarioId, string servidorId, List<string> cargoIds);
    public Task<bool> ExcluirCargo(string usuarioId, string servidorId, string cargoId);
    public Task<Permissao> ObterPermissoes(string usuarioId, string servidorId);
    public Task<bool> AtribuirCargo(string usuarioId, string servidorId, string cargoId, string membroId);
    public Task<bool> RemoverCargo(string usuarioId, string servidorId, string cargoId, string membroId);
}
