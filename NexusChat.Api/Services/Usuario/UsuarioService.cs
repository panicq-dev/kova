using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using NexusChat.Api.Models;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Hubs;
using NexusChat.Repositorio;

namespace NexusChat.Services;

public class UsuarioService : IUsuarioService
{
    private readonly AutenticacaoService _autenticacaoService;
    private readonly IUsuarioRepositorio _usuarioRepositorio;
    private readonly IConfiguration _configuration;
    private readonly IHubContext<ChatHub> _hub;
    private readonly Presenca _presenca;

    public UsuarioService(
        AutenticacaoService autenticacaoService,
        IUsuarioRepositorio usuarioRepositorio,
        IConfiguration configuration,
        IHubContext<ChatHub> hub,
        Presenca presenca)
    {
        _autenticacaoService = autenticacaoService;
        _usuarioRepositorio = usuarioRepositorio;
        _configuration = configuration;
        _hub = hub;
        _presenca = presenca;
    }

    public async Task<IdentityResult> Registrar(UsuarioSignRequest usuarioRequest)
    {
        var usuario = new Usuario
        {
            UserName = usuarioRequest.NomeDeUsuario,
            Email = usuarioRequest.Email
        };

        return await _usuarioRepositorio.Registrar(usuario, usuarioRequest.Senha);
    }

    public async Task<JwtResponse?> Entrar(UsuarioSignRequest usuarioRequest)
    {
        var usuario = await _usuarioRepositorio.ObterPorNomeDeUsuario(usuarioRequest.NomeDeUsuario);
        if (usuario is null)
            return null;

        var senhaValida = await _usuarioRepositorio.VerificarSenha(usuario, usuarioRequest.Senha);
        if (!senhaValida)
            return null;

        var parTokens = _autenticacaoService.GerarToken(usuario);

        var refreshMinutos = _configuration.GetValue<int>("JWTConfig:RefreshTempoExpiracaoEmMinutos", 120);

        usuario.RefreshToken = parTokens.RefreshToken;
        usuario.RefreshTokenTempoExpiracao = DateTime.UtcNow.AddMinutes(refreshMinutos);

        await _usuarioRepositorio.Atualizar(usuario);

        return parTokens;   
    }

    public async Task<JwtResponse?> RecriarRefreshToken(RefreshTokenRequest refreshRequest)
    {
        
        var usuario = await _usuarioRepositorio.ObterPorNomeDeUsuario(refreshRequest.NomeDeUsuario);
        if (usuario is null)
            return null;
        
        var agora = DateTime.UtcNow;
        var usuarioRefreshTokenTempoExpiracao =  usuario.RefreshTokenTempoExpiracao;
        
        if (string.IsNullOrEmpty(usuario.RefreshToken) ||
            usuario.RefreshToken != refreshRequest.RefreshToken ||
            usuario.RefreshTokenTempoExpiracao is null ||
            usuario.RefreshTokenTempoExpiracao <= DateTime.UtcNow)
        {
            return null; 
        }
        var parTokens = _autenticacaoService.GerarToken(usuario);
        var refreshMinutos = _configuration.GetValue<int>("JWTConfig:RefreshTempoExpiracaoEmMinutos", 120);

        usuario.RefreshToken = parTokens.RefreshToken; // Atribuindo o novo RefreshToken.
        usuario.RefreshTokenTempoExpiracao = DateTime.UtcNow.AddMinutes(refreshMinutos); // Atribuindo novo horário de expiração do RefreshToken
        
        await _usuarioRepositorio.Atualizar(usuario);
        
        return parTokens;
    }

    public async Task<UsuarioResponse?> BuscarPorNome(string nomeDeUsuario)
    {
        var usuario = await _usuarioRepositorio.ObterPorNomeDeUsuario(nomeDeUsuario);
        return usuario is null ? null : ParaResponse(usuario);
    }

    public async Task<UsuarioResponse?> BuscarPorId(string id, string? meuId)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(id);
        if (usuario is null) return null;

        var resposta = ParaResponse(usuario);
        if (usuario.Id == meuId)
        {
            resposta.Status = usuario.Status;
            resposta.Recado = usuario.Recado;
        }
        return resposta;
    }

    // false se o usuário não existir mais ou não der para salvar
    public async Task<bool> SalvarPerfil(string usuarioId, SalvarPerfilRequest request)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(usuarioId);
        if (usuario is null) return false;

        usuario.Bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim();
        usuario.Pronomes = string.IsNullOrWhiteSpace(request.Pronomes) ? null : request.Pronomes.Trim();
        usuario.Cor = request.Cor;
        usuario.CorSecundaria = request.CorSecundaria;
        usuario.Icone = string.IsNullOrWhiteSpace(request.Icone) ? null : request.Icone;
        usuario.Estampa = request.Estampa;
        if (!(await _usuarioRepositorio.Atualizar(usuario)).Succeeded) return false;

        var contatos = await _usuarioRepositorio.ListarContatos(usuarioId);
        await _hub.Clients.Users([.. contatos, usuarioId]).SendAsync("PerfilMudou");
        return true;
    }

    // false se o usuário não existir mais ou não der para salvar
    public async Task<bool> SalvarStatus(string usuarioId, SalvarStatusRequest request)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(usuarioId);
        if (usuario is null) return false;

        usuario.Status = request.Status;
        usuario.Recado = string.IsNullOrWhiteSpace(request.Recado) ? null : request.Recado.Trim();
        if (!(await _usuarioRepositorio.Atualizar(usuario)).Succeeded) return false;

        var contatos = await _usuarioRepositorio.ListarContatos(usuarioId);
        await _hub.Clients.Users([.. contatos, usuarioId]).SendAsync("PresencaMudou", usuarioId, _presenca.Visivel(usuario), _presenca.RecadoVisivel(usuario));
        return true;
    }

    private static UsuarioResponse ParaResponse(Usuario usuario) => new()
    {
        Id = usuario.Id,
        NomeDeUsuario = usuario.UserName ?? string.Empty,
        Email = usuario.Email ?? string.Empty,
        Bio = usuario.Bio,
        Pronomes = usuario.Pronomes,
        Cor = usuario.Cor,
        CorSecundaria = usuario.CorSecundaria,
        Icone = usuario.Icone,
        Estampa = usuario.Estampa
    };
}