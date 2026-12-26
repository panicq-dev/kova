using System.Security.Claims;
using Livekit.Server.Sdk.Dotnet;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NexusChat.DTOs.Request;
using NexusChat.Services;

namespace NexusChat.Controllers;

// "api/" evita colidir com o hub do SignalR, que já usa /chat.
[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ChatController : ControllerBase
{
    private readonly ChatService _chatService;

    public ChatController(ChatService chatService)
    {
        _chatService = chatService;
    }

    [HttpGet]
    public async Task<IActionResult> ListarChats([FromQuery] string servidorId)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (usuarioId is null) return Unauthorized();

        var chats = await _chatService.ListarChats(usuarioId, servidorId);
        if (chats is null) return Forbid();

        return Ok(chats);
    }

    [HttpPost]
    public async Task<IActionResult> CriarChat(CriarChatRequest request)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (usuarioId is null) return Unauthorized();

        var chat = await _chatService.CriarChat(usuarioId, request);
        if (chat is null) return Forbid();

        return Ok(chat);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> EditarChat(string id, EditarChatRequest request)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (usuarioId is null) return Unauthorized();

        var chat = await _chatService.EditarChat(usuarioId, id, request);
        if (chat is null) return Forbid();

        return Ok(chat);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> ExcluirChat(string id)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (usuarioId is null) return Unauthorized();

        return await _chatService.ExcluirChat(usuarioId, id) ? NoContent() : Forbid();
    }

    [HttpGet("voz")]
    public async Task<IActionResult> ListarNaVoz([FromQuery] string servidorId, [FromServices] RoomServiceClient salas)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (usuarioId is null) return Unauthorized();

        var naVoz = await _chatService.ListarNaVoz(usuarioId, servidorId, salas);
        if (naVoz is null) return Forbid();

        return Ok(naVoz);
    }

    [HttpPost("voz/{chatId}")]
    public async Task<IActionResult> EntrarChatDeVoz(string chatId)
    {
        var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        var nome = User.FindFirstValue("name");
        if (usuarioId is null || nome is null) return Unauthorized();
        
        var voz = await _chatService.EntrarNaVoz(usuarioId, nome, chatId);
        if (voz is null) return Forbid();

        return Ok(voz);
    }
}
