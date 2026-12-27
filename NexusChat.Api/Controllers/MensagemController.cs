using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using NexusChat.DTOs.Request;
using NexusChat.Hubs;
using NexusChat.Models;
using NexusChat.Services;

namespace NexusChat.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class MensagemController : ControllerBase
{
    private readonly MensagemService _mensagemService;
    private readonly IHubContext<ChatHub> _hub;

    public MensagemController(MensagemService mensagemService, IHubContext<ChatHub> hub)
    {
        _mensagemService = mensagemService;
        _hub = hub;
    }

    [HttpGet("{amigoId}")]
    public async Task<IActionResult> Historico(string amigoId, string? antesDe)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var mensagens = await _mensagemService.Historico(meuId, amigoId, antesDe);
        if (mensagens is null) return Forbid();

        return Ok(mensagens);
    }

    [HttpGet("{amigoId}/buscar")]
    public async Task<IActionResult> Buscar(string amigoId, [FromQuery, Required, MaxLength(100)] string texto)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var mensagens = await _mensagemService.Buscar(meuId, amigoId, texto.Trim());
        return mensagens is null ? Forbid() : Ok(mensagens);
    }

    [HttpGet("{amigoId}/fixadas")]
    public async Task<IActionResult> Fixadas(string amigoId)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var mensagens = await _mensagemService.Fixadas(meuId, amigoId);
        return mensagens is null ? Forbid() : Ok(mensagens);
    }

    [HttpGet("chat/{chatId}")]
    public async Task<IActionResult> HistoricoDoChat(string chatId, string? antesDe)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var mensagens = await _mensagemService.HistoricoDoChat(meuId, chatId, antesDe);
        if (mensagens is null) return Forbid();

        return Ok(mensagens);
    }

    [HttpPost("anexos")]
    [RequestSizeLimit(Anexo.TamanhoMaximo + 1024 * 1024)]
    public async Task<IActionResult> EnviarAnexos([FromForm] EnviarAnexosRequest pedido)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        var nome = User.FindFirstValue("name");
        if (meuId is null || nome is null) return Unauthorized();
        if (pedido.ChatId is null == pedido.DestinatarioId is null) return BadRequest("Informe o chat ou o destinatário.");
        if (pedido.Arquivos.Sum(a => a.Length) > Anexo.TamanhoMaximo) return BadRequest("Os arquivos passam de 10 MB.");

        var anexos = new List<Anexo>();
        foreach (var arquivo in pedido.Arquivos)
        {
            using var dados = new MemoryStream();
            await arquivo.CopyToAsync(dados);
            var nomeDoArquivo = Path.GetFileName(arquivo.FileName);
            anexos.Add(new Anexo
            {
                Nome = nomeDoArquivo.Length > 255 ? nomeDoArquivo[^255..] : nomeDoArquivo,
                Tipo = Anexo.Imagens.Contains(arquivo.ContentType) ? arquivo.ContentType : "application/octet-stream",
                Tamanho = (int)arquivo.Length,
                Dados = dados.ToArray()
            });
        }

        var texto = pedido.Texto?.Trim() ?? "";
        if (pedido.ChatId is { } chatId)
        {
            var noChat = await _mensagemService.EnviarNoChat(meuId, nome, chatId, texto, pedido.RespostaAId, anexos);
            if (noChat is null) return Forbid();
            await _hub.Clients.Group(chatId).SendAsync("ReceberMensagemGeral", noChat);
            return Ok(noChat);
        }

        var privada = await _mensagemService.EnviarPrivada(meuId, nome, pedido.DestinatarioId!, texto, pedido.RespostaAId, anexos);
        if (privada is null) return Forbid();
        await _hub.Clients.Users(pedido.DestinatarioId!, meuId).SendAsync("ReceberMensagem", privada);
        return Ok(privada);
    }

    [HttpGet("anexo/{anexoId}")]
    public async Task<IActionResult> BaixarAnexo(string anexoId)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        var anexo = await _mensagemService.ObterAnexo(meuId, anexoId);
        if (anexo is null) return NotFound();

        Response.Headers.XContentTypeOptions = "nosniff";
        Response.Headers.CacheControl = "private, max-age=86400";
        Response.Headers.Vary = "Authorization, Origin";
        return File(anexo.Dados, anexo.Tipo, anexo.Nome);
    }

    [HttpGet("nao-lidas")]
    public async Task<IActionResult> ListarNaoLidas()
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        return Ok(await _mensagemService.ListarNaoLidas(meuId));
    }

    [HttpDelete("nao-lidas/{conversaId}")]
    public async Task<IActionResult> Ler(string conversaId)
    {
        var meuId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (meuId is null) return Unauthorized();

        return await _mensagemService.Ler(meuId, conversaId) ? NoContent() : Forbid();
    }
}
