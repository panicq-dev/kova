using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;
using NexusChat.Services;

namespace NexusChat.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AmizadeController : ControllerBase
{
    private readonly AmizadeService _amizadeService;

    public AmizadeController(AmizadeService amizadeService)
    {
        _amizadeService = amizadeService;
    }

    [HttpPost("enviar-pedido")]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> EnviarPedido([FromBody] EnviarPedidoAmizadeRequest request)
    {
        var solicitanteId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                                 ?? User.FindFirst("sub")?.Value;
        
        if (string.IsNullOrEmpty(solicitanteId))
        {
            return Unauthorized(new { mensagem = "Usuário não autenticado ou token inválido." });
        }
        
        var resposta = await _amizadeService.EnviarPedido(solicitanteId, request.DestinatarioId);

        if (!resposta.Sucesso)
        {
            return resposta.Codigo switch
            {
                "USUARIO_NAO_ENCONTRADO" => NotFound(resposta),
                "SOLICITACAO_INVALIDA" or "DADOS_INVALIDOS" => BadRequest(resposta),
                "JA_SAO_AMIGOS" or "PEDIDO_JA_ENVIADO" or "PEDIDO_RECEBIDO_PENDENTE" => Conflict(resposta),
                "USUARIO_BLOQUEADO" => StatusCode(StatusCodes.Status403Forbidden, resposta),
                _ => BadRequest(resposta)
            };
        }

        return Ok(resposta);
    }

    [HttpPost("aceitar-pedido")]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AceitarPedido([FromBody] AceitarPedidoAmizadeRequest request)
    {
        var usuarioId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                            ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrEmpty(usuarioId))
        {
            return Unauthorized(new { mensagem = "Usuário não autenticado." });
        }

        var resposta = await _amizadeService.AceitarPedido(request.AmizadeId, usuarioId);

        if (!resposta.Sucesso)
        {
            return resposta.Codigo switch
            {
                "PEDIDO_NAO_ENCONTRADO" => NotFound(resposta),
                "DADOS_INVALIDOS" or "STATUS_INVALIDO" => BadRequest(resposta),
                "JA_ACEITO" => Conflict(resposta),
                "ACESSO_NEGADO" or "USUARIO_BLOQUEADO" => StatusCode(StatusCodes.Status403Forbidden, resposta),
                _ => BadRequest(resposta)
            };
        }

        return Ok(resposta);
    }

    [HttpDelete("recusar-pedido/{amizadeId}")]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(SolicitacaoAmizadeResponse), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RecusarPedido([FromRoute] string amizadeId)
    {
        var usuarioId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                            ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrEmpty(usuarioId))
        {
            return Unauthorized(new { mensagem = "Usuário não autenticado." });
        }

        var resposta = await _amizadeService.RecusarAmizade(amizadeId, usuarioId);

        if (!resposta.Sucesso)
        {
            return resposta.Codigo switch
            {
                "PEDIDO_NAO_ENCONTRADO" => NotFound(resposta),
                "DADOS_INVALIDOS" or "STATUS_INVALIDO" => BadRequest(resposta),
                "JA_ACEITO" => Conflict(resposta),
                "ACESSO_NEGADO" or "USUARIO_BLOQUEADO" => StatusCode(StatusCodes.Status403Forbidden, resposta),
                _ => BadRequest(resposta)
            };
        }

        return Ok(resposta);
    }

    [HttpDelete("{amigoId}")]
    public async Task<IActionResult> DesfazerAmizade(string amigoId)
    {
        var usuarioId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                            ?? User.FindFirst("sub")?.Value;
        if (string.IsNullOrEmpty(usuarioId)) return Unauthorized();

        return await _amizadeService.DesfazerAmizade(usuarioId, amigoId) ? NoContent() : NotFound();
    }

    [HttpGet("listar")]
    [ProducesResponseType(typeof(List<UsuarioResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListarAmigos()
    {
        var usuarioId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                            ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrEmpty(usuarioId))
        {
            return Unauthorized(new { mensagem = "Usuário não autenticado." });
        }

        var amigos = await _amizadeService.ListarAmigos(usuarioId);
        return Ok(amigos);
    }

    [HttpGet("pedidos-recebidos")]
    [ProducesResponseType(typeof(List<PedidoAmizadeResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListarPedidosRecebidos()
    {
        var usuarioId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                            ?? User.FindFirst("sub")?.Value;

        if (string.IsNullOrEmpty(usuarioId))
        {
            return Unauthorized(new { mensagem = "Usuário não autenticado." });
        }

        var pedidos = await _amizadeService.ListarPedidosRecebidos(usuarioId);
        return Ok(pedidos);
    }
}
