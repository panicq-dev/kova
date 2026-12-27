using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using NexusChat.Api.Models;
using NexusChat.Enums;

namespace NexusChat.Repositorio;

public class UsuarioRepositorio : IUsuarioRepositorio
{
    private readonly UserManager<Usuario> _userManager;

    public UsuarioRepositorio(UserManager<Usuario> userManager)
    {
        _userManager = userManager;
    }

    public Task<IdentityResult> Registrar(Usuario usuario, string senha)
    {
        return _userManager.CreateAsync(usuario, senha);
    }

    public Task<Usuario?> ObterPorId(string id)
    {
        return _userManager.FindByIdAsync(id);
    }

    public Task<Usuario?> ObterPorNomeDeUsuario(string nomeDeUsuario)
    {
        return _userManager.FindByNameAsync(nomeDeUsuario);
    }

    public Task<Usuario?> ObterPorEmail(string email)
    {
        return _userManager.FindByEmailAsync(email);
    }

    public async Task<bool> VerificarSenha(Usuario usuario, string senha)
    {
        if (await _userManager.IsLockedOutAsync(usuario)) return false;
        if (await _userManager.CheckPasswordAsync(usuario, senha))
        {
            await _userManager.ResetAccessFailedCountAsync(usuario);
            return true;
        }
        await _userManager.AccessFailedAsync(usuario);
        return false;
    }

    public Task<string> GerarCodigoDeSenha(Usuario usuario)
    {
        return _userManager.GeneratePasswordResetTokenAsync(usuario);
    }

    public async Task<IdentityResult> RedefinirSenha(Usuario usuario, string codigo, string senha)
    {
        // o código tem 6 números: sem o mesmo limite do login daria para adivinhar
        if (await _userManager.IsLockedOutAsync(usuario)) return IdentityResult.Failed(_userManager.ErrorDescriber.InvalidToken());

        var resultado = await _userManager.ResetPasswordAsync(usuario, codigo, senha);
        if (resultado.Succeeded) await _userManager.ResetAccessFailedCountAsync(usuario);
        else if (resultado.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken))) await _userManager.AccessFailedAsync(usuario);
        return resultado;
    }

    public Task<IdentityResult> Atualizar(Usuario usuario)
    {
        return _userManager.UpdateAsync(usuario);
    }

    public Task<List<string>> ListarContatos(string id)
    {
        return _userManager.Users
            .Where(u => u.Id != id && (
                u.Servidores.Any(s => s.Membros.Any(m => m.Id == id)) ||
                u.PedidosEnviados.Any(a => a.DestinatarioId == id && a.Status == AmizadeStatus.Aceito) ||
                u.PedidosRecebidos.Any(a => a.SolicitanteId == id && a.Status == AmizadeStatus.Aceito)))
            .Select(u => u.Id)
            .ToListAsync();
    }
}