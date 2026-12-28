using System.Security.Cryptography;
using Livekit.Server.Sdk.Dotnet;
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
    private readonly RoomServiceClient _salas;
    private readonly ILogger<ServidorService> _logger;

    public ServidorService(
        IServidorRepositorio servidorRepositorio,
        IUsuarioRepositorio usuarioRepositorio,
        IChatRepositorio chatRepositorio,
        Presenca presenca,
        IHubContext<ChatHub> hub,
        RoomServiceClient salas,
        ILogger<ServidorService> logger)
    {
        _servidorRepositorio = servidorRepositorio;
        _usuarioRepositorio = usuarioRepositorio;
        _chatRepositorio = chatRepositorio;
        _presenca = presenca;
        _hub = hub;
        _salas = salas;
        _logger = logger;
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

        await _servidorRepositorio.Criar(servidor, new Chat { Nome = "geral", Servidor = servidor });
        return await ParaResponse(servidor, usuarioId);
    }

    public async Task<ServidorResponse?> Entrar(string usuarioId, string codigo)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(usuarioId);
        if (usuario is null) return null;

        var servidor = await _servidorRepositorio.BuscarPorCodigo(codigo);
        if (servidor is null || (await _servidorRepositorio.BuscarRestricao(servidor.Id, usuarioId))?.Banido == true) return null;

        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidor.Id))
        {
            servidor.Membros.Add(usuario);
            await _servidorRepositorio.Salvar();
            // o que foi dito antes de eu chegar não conta como novidade
            await _servidorRepositorio.MarcarChatsComoLidos(usuarioId, servidor.Id);
        }

        return await ParaResponse(servidor, usuarioId);
    }

    public async Task<List<MembroResponse>?> ListarMembros(string usuarioId, string codigo)
    {
        var servidor = await _servidorRepositorio.BuscarPorCodigo(codigo);
        if (servidor is null || !await _chatRepositorio.EhMembroDoServidor(usuarioId, servidor.Id))
            return null;

        var membros = await _servidorRepositorio.BuscarMembros(servidor.Id);
        var silenciados = (await _servidorRepositorio.ListarRestricoes(servidor.Id)).Select(r => r.UsuarioId).ToHashSet();
        return membros.Select(m => new MembroResponse
        {
            Id = m.Id,
            Nome = m.UserName!,
            Status = _presenca.Visivel(m),
            Recado = _presenca.RecadoVisivel(m),
            Cor = m.Cor,
            CorSecundaria = m.CorSecundaria,
            Dono = m.Id == servidor.DonoId,
            Silenciado = silenciados.Contains(m.Id),
            Cargos = m.Cargos.Select(ParaResponse).ToList()
        }).ToList();
    }

    public async Task<ServidorResponse?> Editar(string usuarioId, string servidorId, EditarServidorRequest request)
    {
        var servidor = await BuscarSePuderGerenciar(usuarioId, servidorId);
        if (servidor is null) return null;

        servidor.Nome = request.Nome.Trim();
        servidor.Descricao = string.IsNullOrWhiteSpace(request.Descricao) ? null : request.Descricao.Trim();
        servidor.Cor = request.Cor;
        servidor.CorSecundaria = request.CorSecundaria;
        servidor.Estampa = request.Estampa;
        await _servidorRepositorio.Salvar();
        await AvisarMudanca(await IdsDosMembros(servidorId));
        return await ParaResponse(servidor, usuarioId);
    }

    public async Task<ServidorResponse?> TrocarConvite(string usuarioId, string servidorId)
    {
        var servidor = await BuscarSePuderGerenciar(usuarioId, servidorId);
        if (servidor is null) return null;

        servidor.CodigoConvite = NovoCodigo();
        await _servidorRepositorio.Salvar();
        await AvisarMudanca(await IdsDosMembros(servidorId));
        return await ParaResponse(servidor, usuarioId);
    }

    public async Task<bool> Excluir(string usuarioId, string servidorId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        if (servidor is null || servidor.DonoId != usuarioId) return false;

        var membros = await IdsDosMembros(servidorId);
        await _servidorRepositorio.Excluir(servidor);
        await AvisarMudanca(membros);
        return true;
    }

    public async Task<bool> ExpulsarMembro(string usuarioId, string servidorId, string membroId) =>
        await PodeModerar(usuarioId, servidorId, membroId) && await Remover(servidorId, membroId);

    public async Task<bool> Banir(string usuarioId, string servidorId, string membroId)
    {
        if (!await PodeModerar(usuarioId, servidorId, membroId) || !await _chatRepositorio.EhMembroDoServidor(membroId, servidorId)) return false;

        // antes de remover, para a pessoa não conseguir voltar no meio do caminho
        await _servidorRepositorio.Restringir(servidorId, membroId, banido: true);
        await Remover(servidorId, membroId);
        return true;
    }

    public async Task<bool> Desbanir(string usuarioId, string servidorId, string banidoId) =>
        await PodeModerar(usuarioId, servidorId, banidoId) && await _servidorRepositorio.TirarRestricao(servidorId, banidoId, banido: true);

    public async Task<List<BanidoResponse>?> ListarBanidos(string usuarioId, string servidorId)
    {
        if (!(await ObterPermissoes(usuarioId, servidorId)).HasFlag(Permissao.ExpulsarMembros)) return null;

        return (await _servidorRepositorio.ListarRestricoes(servidorId))
            .Where(r => r.Banido)
            .Select(r => new BanidoResponse { Id = r.UsuarioId, Nome = r.Usuario.UserName! })
            .ToList();
    }

    public async Task<bool> Silenciar(string usuarioId, string servidorId, string membroId, bool silenciar)
    {
        if (!await PodeModerar(usuarioId, servidorId, membroId) || !await _chatRepositorio.EhMembroDoServidor(membroId, servidorId)) return false;

        if (silenciar) await _servidorRepositorio.Restringir(servidorId, membroId, banido: false);
        else await _servidorRepositorio.TirarRestricao(servidorId, membroId, banido: false);

        var permissao = new ParticipantPermission { CanSubscribe = true, CanPublish = true, CanPublishData = true };
        if (silenciar) permissao.CanPublishSources.AddRange([TrackSource.Camera, TrackSource.ScreenShare, TrackSource.ScreenShareAudio]);
        await NasSalasDeVoz(servidorId, sala => _salas.UpdateParticipant(new UpdateParticipantRequest { Room = sala, Identity = membroId, Permission = permissao }));

        await AvisarMudanca(await IdsDosMembros(servidorId));
        return true;
    }

    public async Task<bool> EstaSilenciado(string usuarioId, string servidorId) =>
        await _servidorRepositorio.BuscarRestricao(servidorId, usuarioId) is not null;

    private async Task<bool> PodeModerar(string usuarioId, string servidorId, string membroId)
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

        return true;
    }

    private async Task NasSalasDeVoz(string servidorId, Func<string, Task> acao)
    {
        var salas = (await _chatRepositorio.ListarPorServidor(servidorId)).Where(c => c.EhDeVoz);
        await Task.WhenAll(salas.Select(async sala =>
        {
            try
            {
                await acao(sala.Id);
            }
            catch (TwirpException erro) when (erro.Status == 404)
            {
                // a pessoa não está nesta sala
            }
            catch (Exception erro)
            {
                // a mudança já está salva e vale na próxima entrada: a voz fora do ar não pode desfazê-la
                _logger.LogWarning(erro, "Não foi possível atualizar a sala de voz {Sala}.", sala.Id);
            }
        }));
    }

    public async Task<bool> Sair(string usuarioId, string servidorId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        return servidor is not null && servidor.DonoId != usuarioId && await Remover(servidorId, usuarioId);
    }

    private async Task<bool> Remover(string servidorId, string membroId)
    {
        var membros = await IdsDosMembros(servidorId);
        if (!await _servidorRepositorio.RemoverMembro(servidorId, membroId)) return false;

        foreach (var chat in await _chatRepositorio.ListarPorServidor(servidorId))
            foreach (var conexao in _presenca.Conexoes(membroId))
                await _hub.Groups.RemoveFromGroupAsync(conexao, chat.Id);

        await NasSalasDeVoz(servidorId, sala => _salas.RemoveParticipant(new RoomParticipantIdentity { Room = sala, Identity = membroId }));
        await AvisarMudanca(membros);
        return true;
    }

    // 128 bits: não dá para adivinhar testando
    private static string NovoCodigo() => RandomNumberGenerator.GetHexString(32, lowercase: true);

    private async Task<Servidor?> BuscarSePuderGerenciar(string usuarioId, string servidorId)
    {
        var servidor = await _servidorRepositorio.BuscarPorId(servidorId);
        return servidor is not null && (await ObterPermissoes(usuarioId, servidorId)).HasFlag(Permissao.GerenciarServidor) ? servidor : null;
    }

    private async Task<List<string>> IdsDosMembros(string servidorId) =>
        (await _servidorRepositorio.BuscarMembros(servidorId)).Select(m => m.Id).ToList();

    private Task AvisarMudanca(List<string> usuarioIds) => _hub.Clients.Users(usuarioIds).SendAsync("ServidoresMudaram");

    public async Task<List<CargoResponse>?> ListarCargos(string usuarioId, string servidorId)
    {
        if (!await _chatRepositorio.EhMembroDoServidor(usuarioId, servidorId))
            return null;

        var cargos = await _servidorRepositorio.ListarCargos(servidorId);
        return cargos.Select(ParaResponse).ToList();
    }

    public async Task<CargoResponse?> CriarCargo(string usuarioId, string servidorId, SalvarCargoRequest request)
    {
        if (!await PodeMexer(usuarioId, servidorId, request.Permissoes)) return null;

        var cargos = await _servidorRepositorio.ListarCargos(servidorId);
        var cargo = new Cargo { ServidorId = servidorId, Posicao = cargos.Select(c => c.Posicao).DefaultIfEmpty(-1).Max() + 1 };
        Preencher(cargo, request);
        await _servidorRepositorio.CriarCargo(cargo);
        return ParaResponse(cargo);
    }

    public async Task<CargoResponse?> EditarCargo(string usuarioId, string servidorId, string cargoId, SalvarCargoRequest request)
    {
        var cargo = await BuscarCargoSePuder(usuarioId, servidorId, cargoId);
        if (cargo is null || !await PodeMexer(usuarioId, servidorId, request.Permissoes)) return null;

        Preencher(cargo, request);
        await _servidorRepositorio.Salvar();
        return ParaResponse(cargo);
    }

    public async Task<bool> OrdenarCargos(string usuarioId, string servidorId, List<string> cargoIds)
    {
        if (!(await ObterPermissoes(usuarioId, servidorId)).HasFlag(Permissao.GerenciarCargos)) return false;

        var cargos = await _servidorRepositorio.ListarCargos(servidorId);
        if (cargos.Count != cargoIds.Count || cargos.Any(c => !cargoIds.Contains(c.Id))) return false;

        foreach (var cargo in cargos) cargo.Posicao = cargoIds.IndexOf(cargo.Id);
        await _servidorRepositorio.Salvar();
        return true;
    }

    public async Task<bool> ExcluirCargo(string usuarioId, string servidorId, string cargoId)
    {
        var cargo = await BuscarCargoSePuder(usuarioId, servidorId, cargoId);
        if (cargo is null) return false;

        await _servidorRepositorio.ExcluirCargo(cargo);
        return true;
    }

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
        CodigoConvite = servidor.CodigoConvite,
        SouDono = servidor.DonoId == usuarioId,
        Permissoes = Somar(servidor, usuarioId, cargosDoUsuario)
    };
}
