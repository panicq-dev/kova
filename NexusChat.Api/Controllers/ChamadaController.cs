using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NexusChat.Services;

namespace NexusChat.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]/{amigoId}")]
public class ChamadaController : ControllerBase
{
    private readonly ChamadaService _chamadaService;

    public ChamadaController(ChamadaService chamadaService)
    {
        _chamadaService = chamadaService;
    }

    [HttpPost]
    public async Task<IActionResult> Entrar(string amigoId)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        var nome = User.FindFirstValue("name");
        if (usuarioId is null || nome is null) return Unauthorized();

        var voz = await _chamadaService.Entrar(usuarioId, nome, amigoId);
        if (voz is null) return Forbid();

        return Ok(voz);
    }

    [HttpDelete]
    public async Task<IActionResult> Encerrar(string amigoId)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (usuarioId is null) return Unauthorized();

        await _chamadaService.Encerrar(usuarioId, amigoId);
        return NoContent();
    }
}
