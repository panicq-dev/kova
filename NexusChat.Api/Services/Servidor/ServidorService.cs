using System.Security.Cryptography;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Models;
using NexusChat.Repositorio;
using NexusChat.Repositorio.Chats;

namespace NexusChat.Services;

public class ServidorService : IServidorService
{
    private readonly IServidorRepositorio _servidorRepositorio;
    private readonly IUsuarioRepositorio _usuarioRepositorio;
    private readonly IChatRepositorio _chatRepositorio;

    public ServidorService(
        IServidorRepositorio servidorRepositorio,
        IUsuarioRepositorio usuarioRepositorio,
        IChatRepositorio chatRepositorio)
    {
        _servidorRepositorio = servidorRepositorio;
        _usuarioRepositorio = usuarioRepositorio;
        _chatRepositorio = chatRepositorio;
    }

    public async Task<List<ServidorResponse>> Listar(string usuarioId)
    {
        var servidores = await _servidorRepositorio.ListarPorMembro(usuarioId);
        return servidores.Select(s => ParaResponse(s, usuarioId)).ToList();
    }

    // null se o usuário não existir mais
    public async Task<ServidorResponse?> Criar(string usuarioId, CriarServidorRequest request)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(usuarioId);
        if (usuario is null) return null;

        var servidor = new Servidor
        {
            Nome = request.Nome.Trim(),
            DonoId = usuario.Id,
            CodigoConvite = RandomNumberGenerator.GetHexString(10)
        };
        servidor.Membros.Add(usuario);

        // Servidor começa com o chat geral.
        await _servidorRepositorio.Criar(servidor, new Chat { Nome = "geral", Servidor = servidor });
        return ParaResponse(servidor, usuarioId);
    }

    // null se o usuário não existir mais ou o código for inválido
    public async Task<ServidorResponse?> Entrar(string usuarioId, string codigo)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(usuarioId);
        if (usuario is null) return null;

        var servidor = await _servidorRepositorio.BuscarPorCodigo(codigo);
        if (servidor is null) return null;

        // Quem já é membro só recebe o servidor de volta.
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidor.Id))
        {
            servidor.Membros.Add(usuario);
            await _servidorRepositorio.Salvar();
        }

        return ParaResponse(servidor, usuarioId);
    }

    // null se o código for inválido ou o usuário não fizer parte do servidor
    public async Task<List<MembroResponse>?> ListarMembros(string usuarioId, string codigo)
    {
        var servidor = await _servidorRepositorio.BuscarPorCodigo(codigo);
        if (servidor is null || !await _chatRepositorio.EhMembroDoServidor(usuarioId, servidor.Id))
            return null;

        var membros = await _servidorRepositorio.BuscarMembros(servidor.Id);
        return membros.Select(m => new MembroResponse
        {
            Id = m.Id,
            Nome = m.UserName!,
            Cargos = m.Cargos.Select(ParaResponse).ToList()
        }).ToList();
    }

    // null se não for o dono
    public async Task<ServidorResponse?> Renomear(string usuarioId, string servidorId, RenomearServidorRequest request)
    {
        var servidor = await BuscarSeDono(usuarioId, servidorId);
        if (servidor is null) return null;

        servidor.Nome = request.Nome.Trim();
        await _servidorRepositorio.Salvar();
        return ParaResponse(servidor, usuarioId);
    }

    // null se não fizer parte do servidor
    public async Task<List<CargoResponse>?> ListarCargos(string usuarioId, string servidorId)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var cargos = await _servidorRepositorio.ListarCargos(servidorId);
        return cargos.Select(ParaResponse).ToList();
    }

    // null se não for o dono
    public async Task<CargoResponse?> CriarCargo(string usuarioId, string servidorId, CriarCargoRequest request)
    {
        if (await BuscarSeDono(usuarioId, servidorId) is null) return null;

        var cargo = new Cargo { Nome = request.Nome.Trim(), ServidorId = servidorId };
        await _servidorRepositorio.CriarCargo(cargo);
        return ParaResponse(cargo);
    }

    // false se não for o dono, ou se o cargo ou o membro não forem deste servidor
    public async Task<bool> AtribuirCargo(string usuarioId, string servidorId, string cargoId, string membroId)
    {
        if (await BuscarSeDono(usuarioId, servidorId) is null) return false;

        var cargo = await _servidorRepositorio.BuscarCargo(cargoId, servidorId);
        if (cargo is null || !await _chatRepositorio.EhMembroDoServidor(membroId, servidorId)) return false;

        if (cargo.Usuarios.All(u => u.Id != membroId))
        {
            var membro = await _usuarioRepositorio.ObterPorId(membroId);
            if (membro is null) return false;

            cargo.Usuarios.Add(membro);
            await _servidorRepositorio.Salvar();
        }

        return true;
    }

    // false se não for o dono ou se o cargo não for deste servidor
    public async Task<bool> RemoverCargo(string usuarioId, string servidorId, string cargoId, string membroId)
    {
        if (await BuscarSeDono(usuarioId, servidorId) is null) return false;

        var cargo = await _servidorRepositorio.BuscarCargo(cargoId, servidorId);
        if (cargo is null) return false;

        var membro = cargo.Usuarios.FirstOrDefault(u => u.Id == membroId);
        if (membro is not null)
        {
            cargo.Usuarios.Remove(membro);
            await _servidorRepositorio.Salvar();
        }

        return true;
    }

    private async Task<Servidor?> BuscarSeDono(string usuarioId, string servidorId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        return servidor?.DonoId == usuarioId ? servidor : null;
    }

    private static CargoResponse ParaResponse(Cargo cargo) => new() { Id = cargo.Id, Nome = cargo.Nome };

    private static ServidorResponse ParaResponse(Servidor servidor, string usuarioId) => new()
    {
        Id = servidor.Id,
        Nome = servidor.Nome,
        CodigoConvite = servidor.CodigoConvite,
        SouDono = servidor.DonoId == usuarioId
    };
}
