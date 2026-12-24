using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NexusChat.DTOs.Request;
using NexusChat.Services;

namespace NexusChat.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ServidorController : ControllerBase
{
    private readonly ServidorService _servidorService;

    public ServidorController(ServidorService servidorService)
    {
        _servidorService = servidorService;
    }

    // Usuário vem do token.
    private string? MeuId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return Ok(await _servidorService.Listar(meuId));
    }

    [HttpPost]
    public async Task<IActionResult> Criar(CriarServidorRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var servidor = await _servidorService.Criar(meuId, request);
        if (servidor is null) return Unauthorized();

        return Ok(servidor);
    }
    
    [HttpPost("entrar/{codigo}")]
    public async Task<IActionResult> Entrar(string codigo)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var servidor = await _servidorService.Entrar(meuId, codigo);
        if (servidor is null) return NotFound(new { mensagem = "Convite inválido." });

        return Ok(servidor);
    }

    [HttpGet("{codigo}")]
    public async Task<IActionResult> ListarMembros(string codigo)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var membros = await _servidorService.ListarMembros(meuId, codigo);
        if (membros is null) return Forbid();

        return Ok(membros);
    }
}
