using Microsoft.AspNetCore.Identity;
using NexusChat.Api.Models;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Repositorio;

namespace NexusChat.Services;

public class UsuarioService : IUsuarioService
{
    private readonly AutenticacaoService _autenticacaoService;
    private readonly IUsuarioRepositorio _usuarioRepositorio;
    private readonly IConfiguration _configuration;

    public UsuarioService(
        AutenticacaoService autenticacaoService,
        IUsuarioRepositorio usuarioRepositorio,
        IConfiguration configuration)
    {
        _autenticacaoService = autenticacaoService;
        _usuarioRepositorio = usuarioRepositorio;
        _configuration = configuration;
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

    public async Task<UsuarioResponse?> BuscarPorId(string id)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(id);
        return usuario is null ? null : ParaResponse(usuario);
    }

    private static UsuarioResponse ParaResponse(Usuario usuario) => new()
    {
        Id = usuario.Id,
        NomeDeUsuario = usuario.UserName ?? string.Empty,
        Email = usuario.Email ?? string.Empty
    };
}