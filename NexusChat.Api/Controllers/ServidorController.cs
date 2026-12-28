using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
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

    private string? MeuId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return Ok(await _servidorService.Listar(meuId));
    }

    [HttpGet("em-comum/{usuarioId}")]
    public async Task<IActionResult> ContarEmComum(string usuarioId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return Ok(await _servidorService.ContarEmComum(meuId, usuarioId));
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
    [EnableRateLimiting("convite")]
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

    [HttpPut("{id}")]
    public async Task<IActionResult> Editar(string id, EditarServidorRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var servidor = await _servidorService.Editar(meuId, id, request);
        if (servidor is null) return Forbid();

        return Ok(servidor);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Excluir(string id)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.Excluir(meuId, id) ? NoContent() : Forbid();
    }

    [HttpPost("{id}/convite")]
    public async Task<IActionResult> TrocarConvite(string id)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var servidor = await _servidorService.TrocarConvite(meuId, id);
        if (servidor is null) return Forbid();

        return Ok(servidor);
    }

    [HttpPost("{id}/sair")]
    public async Task<IActionResult> Sair(string id)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.Sair(meuId, id) ? NoContent() : Forbid();
    }

    [HttpDelete("{id}/membros/{membroId}")]
    public async Task<IActionResult> ExpulsarMembro(string id, string membroId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.ExpulsarMembro(meuId, id, membroId) ? NoContent() : Forbid();
    }

    [HttpGet("{id}/banidos")]
    public async Task<IActionResult> ListarBanidos(string id)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var banidos = await _servidorService.ListarBanidos(meuId, id);
        if (banidos is null) return Forbid();

        return Ok(banidos);
    }

    [HttpPut("{id}/banidos/{membroId}")]
    public async Task<IActionResult> Banir(string id, string membroId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.Banir(meuId, id, membroId) ? NoContent() : Forbid();
    }

    [HttpDelete("{id}/banidos/{membroId}")]
    public async Task<IActionResult> Desbanir(string id, string membroId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.Desbanir(meuId, id, membroId) ? NoContent() : Forbid();
    }

    [HttpPut("{id}/silenciados/{membroId}")]
    [HttpDelete("{id}/silenciados/{membroId}")]
    public async Task<IActionResult> Silenciar(string id, string membroId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.Silenciar(meuId, id, membroId, HttpMethods.IsPut(Request.Method)) ? NoContent() : Forbid();
    }

    [HttpGet("{id}/cargos")]
    public async Task<IActionResult> ListarCargos(string id)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var cargos = await _servidorService.ListarCargos(meuId, id);
        if (cargos is null) return Forbid();

        return Ok(cargos);
    }

    [HttpPost("{id}/cargos")]
    public async Task<IActionResult> CriarCargo(string id, SalvarCargoRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var cargo = await _servidorService.CriarCargo(meuId, id, request);
        if (cargo is null) return Forbid();

        return Ok(cargo);
    }

    [HttpPut("{id}/cargos/{cargoId}")]
    public async Task<IActionResult> EditarCargo(string id, string cargoId, SalvarCargoRequest request)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        var cargo = await _servidorService.EditarCargo(meuId, id, cargoId, request);
        if (cargo is null) return Forbid();

        return Ok(cargo);
    }

    [HttpPut("{id}/cargos/ordem")]
    public async Task<IActionResult> OrdenarCargos(string id, List<string> cargoIds)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.OrdenarCargos(meuId, id, cargoIds) ? NoContent() : Forbid();
    }

    [HttpDelete("{id}/cargos/{cargoId}")]
    public async Task<IActionResult> ExcluirCargo(string id, string cargoId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.ExcluirCargo(meuId, id, cargoId) ? NoContent() : Forbid();
    }

    [HttpPut("{id}/cargos/{cargoId}/membros/{membroId}")]
    public async Task<IActionResult> AtribuirCargo(string id, string cargoId, string membroId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.AtribuirCargo(meuId, id, cargoId, membroId) ? NoContent() : Forbid();
    }

    [HttpDelete("{id}/cargos/{cargoId}/membros/{membroId}")]
    public async Task<IActionResult> RemoverCargo(string id, string cargoId, string membroId)
    {
        var meuId = MeuId;
        if (meuId is null) return Unauthorized();

        return await _servidorService.RemoverCargo(meuId, id, cargoId, membroId) ? NoContent() : Forbid();
    }
}
