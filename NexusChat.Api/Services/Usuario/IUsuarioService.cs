using Microsoft.AspNetCore.Identity;
using NexusChat.DTOs.Request;
using NexusChat.DTOs.Response;

namespace NexusChat.Services;

public interface IUsuarioService
{
    public Task<UsuarioResponse?> BuscarPorNome(string nomeDeUsuario);
    public Task<UsuarioResponse?> BuscarPorId(string id, string? meuId);
    public Task<bool> SalvarPerfil(string usuarioId, SalvarPerfilRequest request);
    public Task<bool> SalvarStatus(string usuarioId, SalvarStatusRequest request);
    public Task<JwtResponse?> RecriarRefreshToken(RefreshTokenRequest refreshRequest);
    public Task<JwtResponse?> Entrar(UsuarioSignRequest usuarioRequest);
    public Task EnviarCodigoDeSenha(string email);
    public Task<IdentityResult> RedefinirSenha(RedefinirSenhaRequest request);
    public Task<IdentityResult> Registrar(UsuarioSignRequest usuarioRequest);
}