using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using NexusChat.DTOs;
using NexusChat.DTOs.Request;
using NexusChat.Services;

namespace NexusChat.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsuarioController : ControllerBase
{
    private readonly UsuarioService _usuarioService;
    private readonly EnviadorDeEmail _email;

    public UsuarioController(UsuarioService usuarioService, EnviadorDeEmail email)
    {
        _email = email;
        _usuarioService = usuarioService;
    }

    [EnableRateLimiting("conta")]
    [HttpPost("registrar")]
    public async Task<IActionResult> Registrar(UsuarioSignRequest usuarioRequest)
    {
        var resultado = await _usuarioService.Registrar(usuarioRequest);
        if (!resultado.Succeeded)
        {
            return BadRequest(resultado.Errors);
        }
        return Ok(resultado);
        
    }

    [EnableRateLimiting("conta")]
    [HttpPost("esqueci-senha")]
    public async Task<IActionResult> EsqueciSenha(EsqueciSenhaRequest request)
    {
        if (!_email.Configurado) return StatusCode(StatusCodes.Status503ServiceUnavailable, new { mensagem = "A recuperação de senha ainda não está disponível." });

        await _usuarioService.EnviarCodigoDeSenha(request.Email);
        return NoContent();
    }

    [EnableRateLimiting("conta")]
    [HttpPost("redefinir-senha")]
    public async Task<IActionResult> RedefinirSenha(RedefinirSenhaRequest request)
    {
        var resultado = await _usuarioService.RedefinirSenha(request);
        return resultado.Succeeded ? NoContent() : BadRequest(resultado.Errors);
    }

    [EnableRateLimiting("conta")]
    [HttpPost("login")]
    public async Task<IActionResult> Login(UsuarioSignRequest usuarioRequest)
    {
        var resposta = await _usuarioService.Entrar(usuarioRequest);
        if (resposta is null)
        {
            return Unauthorized("O usuário ou senha são invalidos.");
        };
        return Ok(resposta);
    }

    [HttpPost("refresh-token")]
    public async Task<IActionResult> RecriarRefreshToken(RefreshTokenRequest refreshTokenRequest)
    {
        var resposta = await _usuarioService.RecriarRefreshToken(refreshTokenRequest);
        if (resposta is null)
        {
            return Unauthorized("Sem autorização. RefreshToken expirado ou nulo.");
        };
        return Ok(resposta);
    }

    [Authorize]
    [HttpGet("buscar-usuario")]
    public async Task<IActionResult> BuscarPorNome(string nomeDeUsuario)
    {
        var usuario = await _usuarioService.BuscarPorNome(nomeDeUsuario);
        if (usuario is null) return NotFound(new { mensagem = "Usuário não encontrado." });
        return Ok(usuario);
    }

    private string? MeuId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");

    [Authorize]
    [HttpPut("perfil")]
    public async Task<IActionResult> SalvarPerfil(SalvarPerfilRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _usuarioService.SalvarPerfil(meuId, request)
            ? NoContent()
            : BadRequest(new { mensagem = "Não foi possível salvar o perfil." });
    }

    [Authorize]
    [HttpPut("status")]
    public async Task<IActionResult> SalvarStatus(SalvarStatusRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _usuarioService.SalvarStatus(meuId, request)
            ? NoContent()
            : BadRequest(new { mensagem = "Não foi possível salvar o status." });
    }

    [Authorize]
    [HttpGet("{id}")]
    public async Task<IActionResult> BuscarPorId(string id)
    {
        var usuario = await _usuarioService.BuscarPorId(id, MeuId);
        if (usuario is null) return NotFound(new { mensagem = "Usuário não encontrado." });
        return Ok(usuario);
    }
}