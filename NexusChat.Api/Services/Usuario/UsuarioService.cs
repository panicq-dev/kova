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
    private readonly EnviadorDeEmail _email;
    private readonly ILogger<UsuarioService> _logger;

    public UsuarioService(
        AutenticacaoService autenticacaoService,
        IUsuarioRepositorio usuarioRepositorio,
        IConfiguration configuration,
        IHubContext<ChatHub> hub,
        Presenca presenca,
        EnviadorDeEmail email,
        ILogger<UsuarioService> logger)
    {
        _email = email;
        _logger = logger;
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

    public async Task EnviarCodigoDeSenha(string email)
    {
        // a resposta é a mesma com ou sem conta: quem pergunta não descobre se o e-mail está cadastrado
        var usuario = await _usuarioRepositorio.ObterPorEmail(email);
        if (usuario is null) return;

        // não espera o envio: a demora também contaria que a conta existe
        _ = EnviarCodigo(usuario, await _usuarioRepositorio.GerarCodigoDeSenha(usuario));
    }

    private async Task EnviarCodigo(Usuario usuario, string codigo)
    {
        try
        {
            await _email.Enviar(usuario.Email!, $"{codigo} é o seu código do Kova",
                $"Olá, {usuario.UserName}!\n\nSeu código para criar uma nova senha é {codigo}. Ele vale por alguns minutos.\n\nSe não foi você que pediu, ignore este e-mail: a sua senha continua a mesma.");
        }
        catch (Exception erro)
        {
            _logger.LogError(erro, "Não foi possível enviar o código de senha.");
        }
    }

    public async Task<IdentityResult> RedefinirSenha(RedefinirSenhaRequest request)
    {
        var usuario = await _usuarioRepositorio.ObterPorEmail(request.Email);
        if (usuario is null) return IdentityResult.Failed(new IdentityErrorDescriber().InvalidToken());

        var resultado = await _usuarioRepositorio.RedefinirSenha(usuario, request.Codigo.Trim(), request.Senha);
        if (!resultado.Succeeded) return resultado;

        // quem entrou com a senha antiga não consegue mais renovar a sessão
        usuario.RefreshToken = null;
        return await _usuarioRepositorio.Atualizar(usuario);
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
            resposta.Email = usuario.Email ?? string.Empty;
            resposta.Status = usuario.Status;
            resposta.Recado = usuario.Recado;
        }
        return resposta;
    }

    public async Task<bool> SalvarPerfil(string usuarioId, SalvarPerfilRequest request)
    {
        var usuario = await _usuarioRepositorio.ObterPorId(usuarioId);
        if (usuario is null) return false;

        usuario.Bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim();
        usuario.Pronomes = string.IsNullOrWhiteSpace(request.Pronomes) ? null : request.Pronomes.Trim();
        usuario.Cor = request.Cor;
        usuario.CorSecundaria = request.CorSecundaria;
        usuario.Estampa = request.Estampa;
        if (!(await _usuarioRepositorio.Atualizar(usuario)).Succeeded) return false;

        var contatos = await _usuarioRepositorio.ListarContatos(usuarioId);
        await _hub.Clients.Users([.. contatos, usuarioId]).SendAsync("PerfilMudou");
        return true;
    }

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
        Bio = usuario.Bio,
        Pronomes = usuario.Pronomes,
        Cor = usuario.Cor,
        CorSecundaria = usuario.CorSecundaria,
        Estampa = usuario.Estampa
    };
}