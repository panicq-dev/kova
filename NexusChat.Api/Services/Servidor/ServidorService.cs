using System.Security.Cryptography;
using Microsoft.AspNetCore.SignalR;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Hubs;
using NexusChat.Models;
using NexusChat.Repositorio;
using NexusChat.Repositorio.Chats;

namespace NexusChat.Services;

public class ServidorService : IServidorService
{
    private readonly IServidorRepositorio _servidorRepositorio;
    private readonly IUsuarioRepositorio _usuarioRepositorio;
    private readonly IChatRepositorio _chatRepositorio;
    private readonly Presenca _presenca;
    private readonly IHubContext<ChatHub> _hub;

    public ServidorService(
        IServidorRepositorio servidorRepositorio,
        IUsuarioRepositorio usuarioRepositorio,
        IChatRepositorio chatRepositorio,
        Presenca presenca,
        IHubContext<ChatHub> hub)
    {
        _servidorRepositorio = servidorRepositorio;
        _usuarioRepositorio = usuarioRepositorio;
        _chatRepositorio = chatRepositorio;
        _presenca = presenca;
        _hub = hub;
    }

    public async Task<List<ServidorResponse>> Listar(string usuarioId)
    {
        var servidores = await _servidorRepositorio.ListarPorMembro(usuarioId);
        var cargos = await _servidorRepositorio.ListarCargosDoUsuario(usuarioId);
        return servidores.Select(s => ParaResponse(s, usuarioId, cargos)).ToList();
    }

    public Task<int> ContarEmComum(string usuarioId, string outroId)
    {
        return _servidorRepositorio.ContarEmComum(usuarioId, outroId);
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
            CodigoConvite = NovoCodigo()
        };
        servidor.Membros.Add(usuario);

        // Servidor começa com o chat geral.
        await _servidorRepositorio.Criar(servidor, new Chat { Nome = "geral", Servidor = servidor });
        return await ParaResponse(servidor, usuarioId);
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

        return await ParaResponse(servidor, usuarioId);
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
            Status = _presenca.Visivel(m),
            Recado = _presenca.RecadoVisivel(m),
            Cor = m.Cor,
            CorSecundaria = m.CorSecundaria,
            Icone = m.Icone,
            Dono = m.Id == servidor.DonoId,
            Cargos = m.Cargos.Select(ParaResponse).ToList()
        }).ToList();
    }

    // null se não puder gerenciar o servidor
    public async Task<ServidorResponse?> Editar(string usuarioId, string servidorId, EditarServidorRequest request)
    {
        var servidor = await BuscarSePuderGerenciar(usuarioId, servidorId);
        if (servidor is null) return null;

        servidor.Nome = request.Nome.Trim();
        servidor.Descricao = string.IsNullOrWhiteSpace(request.Descricao) ? null : request.Descricao.Trim();
        servidor.Cor = request.Cor;
        servidor.CorSecundaria = request.CorSecundaria;
        servidor.Estampa = request.Estampa;
        servidor.Icone = string.IsNullOrWhiteSpace(request.Icone) ? null : request.Icone;
        await _servidorRepositorio.Salvar();
        await AvisarMudanca(await IdsDosMembros(servidorId));
        return await ParaResponse(servidor, usuarioId);
    }

    // O link antigo para de funcionar. null se não puder gerenciar o servidor
    public async Task<ServidorResponse?> TrocarConvite(string usuarioId, string servidorId)
    {
        var servidor = await BuscarSePuderGerenciar(usuarioId, servidorId);
        if (servidor is null) return null;

        servidor.CodigoConvite = NovoCodigo();
        await _servidorRepositorio.Salvar();
        await AvisarMudanca(await IdsDosMembros(servidorId));
        return await ParaResponse(servidor, usuarioId);
    }

    // Só o dono. false se não puder
    public async Task<bool> Excluir(string usuarioId, string servidorId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        if (servidor is null || servidor.DonoId != usuarioId) return false;

        var membros = await IdsDosMembros(servidorId);
        await _servidorRepositorio.Excluir(servidor);
        await AvisarMudanca(membros);
        return true;
    }

    // Ninguém expulsa o dono, a si mesmo nem quem tem mais poder; administrador, só o dono expulsa.
    // false se não puder ou se a pessoa não for membro
    public async Task<bool> ExpulsarMembro(string usuarioId, string servidorId, string membroId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        if (servidor is null || membroId == servidor.DonoId || membroId == usuarioId) return false;

        if (servidor.DonoId != usuarioId)
        {
            var minhas = await ObterPermissoes(usuarioId, servidorId);
            var doMembro = await ObterPermissoes(membroId, servidorId);
            if (!minhas.HasFlag(Permissao.ExpulsarMembros)
                || doMembro.HasFlag(Permissao.Administrador)
                || !minhas.HasFlag(doMembro)) return false;
        }

        var membros = await IdsDosMembros(servidorId);
        if (!await _servidorRepositorio.RemoverMembro(servidorId, membroId)) return false;

        // Quem estava com um chat aberto continuaria recebendo as mensagens novas.
        foreach (var chat in await _chatRepositorio.ListarPorServidor(servidorId))
            foreach (var conexao in _presenca.Conexoes(membroId))
                await _hub.Groups.RemoveFromGroupAsync(conexao, chat.Id);

        await AvisarMudanca(membros);
        return true;
    }

    private static string NovoCodigo() => RandomNumberGenerator.GetHexString(10);

    private async Task<Servidor?> BuscarSePuderGerenciar(string usuarioId, string servidorId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        return servidor is not null && (await ObterPermissoes(usuarioId, servidorId)).HasFlag(Permissao.GerenciarServidor) ? servidor : null;
    }

    private async Task<List<string>> IdsDosMembros(string servidorId) =>
        (await _servidorRepositorio.BuscarMembros(servidorId)).Select(m => m.Id).ToList();

    // O site busca a lista de servidores e os membros de novo.
    private Task AvisarMudanca(List<string> usuarioIds) => _hub.Clients.Users(usuarioIds).SendAsync("ServidoresMudaram");

    // null se não fizer parte do servidor
    public async Task<List<CargoResponse>?> ListarCargos(string usuarioId, string servidorId)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var cargos = await _servidorRepositorio.ListarCargos(servidorId);
        return cargos.Select(ParaResponse).ToList();
    }

    // null se não puder criar um cargo com essas permissões
    public async Task<CargoResponse?> CriarCargo(string usuarioId, string servidorId, SalvarCargoRequest request)
    {
        if (!await PodeMexer(usuarioId, servidorId, request.Permissoes)) return null;

        // Cargo novo entra embaixo dos outros.
        var cargos = await _servidorRepositorio.ListarCargos(servidorId);
        var cargo = new Cargo { ServidorId = servidorId, Posicao = cargos.Select(c => c.Posicao).DefaultIfEmpty(-1).Max() + 1 };
        Preencher(cargo, request);
        await _servidorRepositorio.CriarCargo(cargo);
        return ParaResponse(cargo);
    }

    // null se não puder mexer no cargo, nem como ele está nem como ficaria
    public async Task<CargoResponse?> EditarCargo(string usuarioId, string servidorId, string cargoId, SalvarCargoRequest request)
    {
        var cargo = await BuscarCargoSePuder(usuarioId, servidorId, cargoId);
        if (cargo is null || !await PodeMexer(usuarioId, servidorId, request.Permissoes)) return null;

        Preencher(cargo, request);
        await _servidorRepositorio.Salvar();
        return ParaResponse(cargo);
    }

    // A ordem só muda a aparência, então basta poder gerenciar cargos.
    // false se não puder ou se a lista não tiver exatamente os cargos do servidor
    public async Task<bool> OrdenarCargos(string usuarioId, string servidorId, List<string> cargoIds)
    {
        if (!(await ObterPermissoes(usuarioId, servidorId)).HasFlag(Permissao.GerenciarCargos)) return false;

        var cargos = await _servidorRepositorio.ListarCargos(servidorId);
        if (cargos.Count != cargoIds.Count || cargos.Any(c => !cargoIds.Contains(c.Id))) return false;

        foreach (var cargo in cargos) cargo.Posicao = cargoIds.IndexOf(cargo.Id);
        await _servidorRepositorio.Salvar();
        return true;
    }

    // false se não puder mexer no cargo
    public async Task<bool> ExcluirCargo(string usuarioId, string servidorId, string cargoId)
    {
        var cargo = await BuscarCargoSePuder(usuarioId, servidorId, cargoId);
        if (cargo is null) return false;

        await _servidorRepositorio.ExcluirCargo(cargo);
        return true;
    }

    // false se não puder mexer no cargo ou se o membro não for deste servidor
    public async Task<bool> AtribuirCargo(string usuarioId, string servidorId, string cargoId, string membroId)
    {
        var cargo = await BuscarCargoSePuder(usuarioId, servidorId, cargoId);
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

    // false se não puder mexer no cargo
    public async Task<bool> RemoverCargo(string usuarioId, string servidorId, string cargoId, string membroId)
    {
        var cargo = await BuscarCargoSePuder(usuarioId, servidorId, cargoId);
        if (cargo is null) return false;

        var membro = cargo.Usuarios.FirstOrDefault(u => u.Id == membroId);
        if (membro is not null)
        {
            cargo.Usuarios.Remove(membro);
            await _servidorRepositorio.Salvar();
        }

        return true;
    }

    // O dono pode tudo; os outros somam as permissões dos cargos que têm neste servidor.
    public async Task<Permissao> ObterPermissoes(string usuarioId, string servidorId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        if (servidor is null) return Permissao.Nenhuma;

        return Somar(servidor, usuarioId, await _servidorRepositorio.ListarCargosDoUsuario(usuarioId));
    }

    private static Permissao Somar(Servidor servidor, string usuarioId, List<Cargo> cargosDoUsuario)
    {
        if (servidor.DonoId == usuarioId) return Permissao.Todas;

        var soma = cargosDoUsuario
            .Where(c => c.ServidorId == servidor.Id)
            .Aggregate(Permissao.Nenhuma, (total, c) => total | c.Permissoes);
        return soma.HasFlag(Permissao.Administrador) ? Permissao.Todas : soma;
    }

    // Ninguém mexe em cargo com mais poder do que tem, e só o dono mexe em cargo de administrador.
    // shortcut: a posição do cargo não limita quem mexe em quem; usar Posicao aqui quando precisar de hierarquia entre iguais.
    private async Task<bool> PodeMexer(string usuarioId, string servidorId, Permissao doCargo)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        if (servidor?.DonoId == usuarioId) return true;

        var minhas = await ObterPermissoes(usuarioId, servidorId);
        return minhas.HasFlag(Permissao.GerenciarCargos)
            && !doCargo.HasFlag(Permissao.Administrador)
            && minhas.HasFlag(doCargo);
    }

    private async Task<Cargo?> BuscarCargoSePuder(string usuarioId, string servidorId, string cargoId)
    {
        var cargo = await _servidorRepositorio.BuscarCargo(cargoId, servidorId);
        return cargo is not null && await PodeMexer(usuarioId, servidorId, cargo.Permissoes) ? cargo : null;
    }

    private static void Preencher(Cargo cargo, SalvarCargoRequest request)
    {
        cargo.Nome = request.Nome.Trim();
        cargo.Permissoes = request.Permissoes;
        cargo.Cor = request.Cor;
        cargo.Icone = string.IsNullOrWhiteSpace(request.Icone) ? null : request.Icone;
    }

    private static CargoResponse ParaResponse(Cargo cargo) => new()
    {
        Id = cargo.Id,
        Nome = cargo.Nome,
        Permissoes = cargo.Permissoes,
        Cor = cargo.Cor,
        Icone = cargo.Icone,
        Posicao = cargo.Posicao
    };

    private async Task<ServidorResponse> ParaResponse(Servidor servidor, string usuarioId) =>
        ParaResponse(servidor, usuarioId, await _servidorRepositorio.ListarCargosDoUsuario(usuarioId));

    private static ServidorResponse ParaResponse(Servidor servidor, string usuarioId, List<Cargo> cargosDoUsuario) => new()
    {
        Id = servidor.Id,
        Nome = servidor.Nome,
        Descricao = servidor.Descricao,
        Cor = servidor.Cor,
        CorSecundaria = servidor.CorSecundaria,
        Estampa = servidor.Estampa,
        Icone = servidor.Icone,
        CodigoConvite = servidor.CodigoConvite,
        SouDono = servidor.DonoId == usuarioId,
        Permissoes = Somar(servidor, usuarioId, cargosDoUsuario)
    };
}
