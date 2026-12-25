using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NexusChat.DTOs.Request;
using NexusChat.Services;

namespace NexusChat.Controllers;

[ApiController]
[Authorize]
[Route("api/servidor/{servidorId}/categorias")]
public class CategoriaController : ControllerBase
{
    private readonly ChatService _chatService;

    public CategoriaController(ChatService chatService)
    {
        _chatService = chatService;
    }

    // Usuário vem do token.
    private string? MeuId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");

    [HttpGet]
    public async Task<IActionResult> Listar(string servidorId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var categorias = await _chatService.ListarCategorias(meuId, servidorId);
        if (categorias is null) return Forbid();

        return Ok(categorias);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(string servidorId, SalvarCategoriaRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var categoria = await _chatService.CriarCategoria(meuId, servidorId, request);
        if (categoria is null) return Forbid();

        return Ok(categoria);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Renomear(string servidorId, string id, SalvarCategoriaRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var categoria = await _chatService.RenomearCategoria(meuId, servidorId, id, request);
        if (categoria is null) return Forbid();

        return Ok(categoria);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Excluir(string servidorId, string id)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _chatService.ExcluirCategoria(meuId, servidorId, id) ? NoContent() : Forbid();
    }
}
