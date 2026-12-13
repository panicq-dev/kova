using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusChat.Data;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Repositorio;

namespace NexusChat.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class MensagemController : ControllerBase
{
    private const int Limite = 50;

    private readonly AppDbContext _db;
    private readonly IAmizadeRepositorio _amizadeRepositorio;

    public MensagemController(AppDbContext db, IAmizadeRepositorio amizadeRepositorio)
    {
        _db = db;
        _amizadeRepositorio = amizadeRepositorio;
    }
    
    [HttpGet("{amigoId}")]
    public async Task<IActionResult> Historico(string amigoId)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(meuId, amigoId);
        if (amizade?.Status != AmizadeStatus.Aceito) return Forbid();

        var ultimas = await _db.Mensagens
            .Where(m => (m.RemetenteId == meuId && m.DestinatarioId == amigoId) ||
                        (m.RemetenteId == amigoId && m.DestinatarioId == meuId))
            .OrderByDescending(m => m.EnviadaEm)
            .Take(Limite)
            .Select(m => new MensagemResponse
            {
                Id = m.Id,
                RemetenteId = m.RemetenteId,
                DestinatarioId = m.DestinatarioId,
                RemetenteNome = m.Remetente.UserName ?? "",
                Texto = m.Texto,
                EnviadaEm = m.EnviadaEm
            })
            .ToListAsync();

        ultimas.Reverse(); 
        return Ok(ultimas);
    }
}
