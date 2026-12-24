using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NexusChat.Services;

namespace NexusChat.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class MensagemController : ControllerBase
{
    private readonly MensagemService _mensagemService;

    public MensagemController(MensagemService mensagemService)
    {
        _mensagemService = mensagemService;
    }

    [HttpGet("{amigoId}")]
    public async Task<IActionResult> Historico(string amigoId)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var mensagens = await _mensagemService.Historico(meuId, amigoId);
        if (mensagens is null) return Forbid();

        return Ok(mensagens);
    }

    [HttpGet("chat/{chatId}")]
    public async Task<IActionResult> HistoricoDoChat(string chatId)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var mensagens = await _mensagemService.HistoricoDoChat(meuId, chatId);
        if (mensagens is null) return Forbid();

        return Ok(mensagens);
    }
}
