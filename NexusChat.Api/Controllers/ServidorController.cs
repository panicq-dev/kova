using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusChat.Data;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Models;

namespace NexusChat.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ServidorController : ControllerBase
{
    private readonly AppDbContext _db;

    public ServidorController(AppDbContext db)
    {
        _db = db;
    }

    // Usuário vem do token.
    private string? MeuId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var servidores = await _db.Servidores
            .Where(s => s.Membros.Any(u => u.Id == meuId))
            .OrderBy(s => s.CriadoEm)
            .Select(s => new ServidorResponse { Id = s.Id, Nome = s.Nome })
            .ToListAsync();

        return Ok(servidores);
    }

    [HttpPost]
    public async Task<IActionResult> Criar(CriarServidorRequest request)
    {
        var usuario = MeuId is { } meuId ? await _db.Users.FindAsync(meuId) : null;
        if (usuario is null) return Unauthorized();

        var servidor = new Servidor { Nome = request.Nome.Trim(), DonoId = usuario.Id };
        servidor.Membros.Add(usuario);
        _db.Servidores.Add(servidor);
        // Todo servidor nasce com o chat geral; salvo junto, na mesma transação.
        _db.Chats.Add(new Chat { Nome = "geral", Servidor = servidor });
        await _db.SaveChangesAsync();

        return Ok(new ServidorResponse { Id = servidor.Id, Nome = servidor.Nome });
    }
}
