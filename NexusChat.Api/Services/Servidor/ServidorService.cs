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
        return servidores.Select(ParaResponse).ToList();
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
        return ParaResponse(servidor);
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

        return ParaResponse(servidor);
    }

    // null se o código for inválido ou o usuário não fizer parte do servidor
    public async Task<List<string>?> ListarMembros(string usuarioId, string codigo)
    {
        var servidor = await _servidorRepositorio.BuscarPorCodigo(codigo);
        if (servidor is null || !await _chatRepositorio.EhMembroDoServidor(usuarioId, servidor.Id))
            return null;

        return await _servidorRepositorio.BuscarMembros(codigo);
    }

    private static ServidorResponse ParaResponse(Servidor servidor) => new()
    {
        Id = servidor.Id,
        Nome = servidor.Nome,
        CodigoConvite = servidor.CodigoConvite
    };
}
