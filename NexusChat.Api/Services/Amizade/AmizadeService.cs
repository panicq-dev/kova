using Microsoft.AspNetCore.SignalR;
using NexusChat.DTOs.Response;
using NexusChat.Enums;
using NexusChat.Hubs;
using NexusChat.Models;
using NexusChat.Repositorio;

namespace NexusChat.Services;

public class AmizadeService : IAmizadeService
{
    private readonly IUsuarioRepositorio _usuarioRepositorio;
    private readonly IAmizadeRepositorio _amizadeRepositorio;
    private readonly IHubContext<ChatHub> _hub;
    private readonly Presenca _presenca;

    public AmizadeService(IUsuarioRepositorio usuarioRepositorio, IAmizadeRepositorio amizadeRepositorio, IHubContext<ChatHub> hub, Presenca presenca)
    {
        _usuarioRepositorio = usuarioRepositorio;
        _amizadeRepositorio = amizadeRepositorio;
        _hub = hub;
        _presenca = presenca;
    }

    public async Task<SolicitacaoAmizadeResponse> EnviarPedido(string solicitanteId, string destinatarioId)
    {
        if (string.IsNullOrWhiteSpace(solicitanteId) || string.IsNullOrWhiteSpace(destinatarioId))
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "DADOS_INVALIDOS",
                Mensagem = "Os identificadores de solicitante e destinatário são obrigatórios."
            };
        }

        if (solicitanteId == destinatarioId)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "SOLICITACAO_INVALIDA",
                Mensagem = "Você não pode enviar uma solicitação para si mesmo."
            };
        }

        var solicitante = await _usuarioRepositorio.ObterPorId(solicitanteId);
        var destinatario = await _usuarioRepositorio.ObterPorId(destinatarioId);

        if (solicitante is null || destinatario is null)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "USUARIO_NAO_ENCONTRADO",
                Mensagem = "Um ou ambos os usuários não foram encontrados."
            };
        }

        var amizadeExistente = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(solicitanteId, destinatarioId);
        if (amizadeExistente is not null)
        {
            return amizadeExistente.Status switch
            {
                AmizadeStatus.Aceito => new SolicitacaoAmizadeResponse
                {
                    Sucesso = false,
                    Codigo = "JA_SAO_AMIGOS",
                    Mensagem = "Vocês já são amigos."
                },
                AmizadeStatus.Bloqueado => new SolicitacaoAmizadeResponse
                {
                    Sucesso = false,
                    Codigo = "USUARIO_BLOQUEADO",
                    Mensagem = "Não foi possível enviar a solicitação de amizade."
                },
                AmizadeStatus.Pendente when amizadeExistente.SolicitanteId == solicitanteId => new SolicitacaoAmizadeResponse
                {
                    Sucesso = false,
                    Codigo = "PEDIDO_JA_ENVIADO",
                    Mensagem = "Você já possui uma solicitação pendente para este usuário."
                },
                AmizadeStatus.Pendente => new SolicitacaoAmizadeResponse
                {
                    Sucesso = false,
                    Codigo = "PEDIDO_RECEBIDO_PENDENTE",
                    Mensagem = "Este usuário já enviou uma solicitação de amizade para você. Verifique seus pedidos recebidos."
                },
                _ => new SolicitacaoAmizadeResponse
                {
                    Sucesso = false,
                    Codigo = "STATUS_INVALIDO",
                    Mensagem = "Não foi possível processar a solicitação."
                }
            };
        }

        var novaAmizade = new Amizade
        {
            Id = Guid.NewGuid().ToString(),
            SolicitanteId = solicitanteId,
            DestinatarioId = destinatarioId,
            Status = AmizadeStatus.Pendente,
            CriadoEm = DateTime.UtcNow
        };

        await _amizadeRepositorio.CriarPedido(novaAmizade);
        await AvisarPedidos(novaAmizade);

        return new SolicitacaoAmizadeResponse
        {
            Sucesso = true,
            Codigo = "PEDIDO_ENVIADO",
            Mensagem = "O pedido de amizade foi enviado com sucesso!"
        };
    }

    public async Task<SolicitacaoAmizadeResponse> AceitarPedido(string amizadeId, string destinatarioId)
    {
        if (string.IsNullOrWhiteSpace(amizadeId))
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "DADOS_INVALIDOS",
                Mensagem = "O identificador da solicitação é obrigatório."
            };
        }

        var amizade = await _amizadeRepositorio.ObterAmizadePorId(amizadeId);
        if (amizade is null)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "PEDIDO_NAO_ENCONTRADO",
                Mensagem = "Solicitação de amizade não encontrada."
            };
        }

        if (amizade.DestinatarioId != destinatarioId)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "ACESSO_NEGADO",
                Mensagem = "Você não tem permissão para aceitar esta solicitação."
            };
        }

        if (amizade.Status == AmizadeStatus.Aceito)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "JA_ACEITO",
                Mensagem = "Esta solicitação de amizade já foi aceita anteriormente."
            };
        }

        if (amizade.Status == AmizadeStatus.Bloqueado)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "USUARIO_BLOQUEADO",
                Mensagem = "Não é possível aceitar a solicitação pois a relação está bloqueada."
            };
        }

        if (amizade.Status != AmizadeStatus.Pendente)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "STATUS_INVALIDO",
                Mensagem = "Apenas solicitações com status pendente podem ser aceitas."
            };
        }

        amizade.Status = AmizadeStatus.Aceito;
        amizade.AtualizadoEm = DateTime.UtcNow;

        await _amizadeRepositorio.Atualizar(amizade);

        await _hub.Clients.Users(amizade.SolicitanteId, amizade.DestinatarioId).SendAsync("AmizadeAceita");

        return new SolicitacaoAmizadeResponse
        {
            Sucesso = true,
            Codigo = "PEDIDO_ACEITO",
            Mensagem = "O pedido de amizade foi aceito com sucesso."
        };
    }

    public async Task<SolicitacaoAmizadeResponse> RecusarAmizade(string amizadeId, string usuarioId)
    {
        if (string.IsNullOrWhiteSpace(amizadeId) || string.IsNullOrWhiteSpace(usuarioId))
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "DADOS_INVALIDOS",
                Mensagem = "Os identificadores de usuarioId e amizadeId são obrigatórios."
            };
        }

        var amizade = await _amizadeRepositorio.ObterAmizadePorId(amizadeId);
        if (amizade is null)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "PEDIDO_NAO_ENCONTRADO",
                Mensagem = "Solicitação de amizade não encontrada."
            };
        }

        // quem recebeu recusa, quem enviou cancela
        if (amizade.DestinatarioId != usuarioId && amizade.SolicitanteId != usuarioId)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "ACESSO_NEGADO",
                Mensagem = "Você não tem permissão para recusar esta solicitação."
            };
        }

        if (amizade.Status == AmizadeStatus.Aceito)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "JA_ACEITO",
                Mensagem = "Esta solicitação já foi aceita anteriormente e não pode ser recusada."
            };
        }

        if (amizade.Status == AmizadeStatus.Bloqueado)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "USUARIO_BLOQUEADO",
                Mensagem = "Não é possível recusar uma solicitação com relação bloqueada."
            };
        }

        if (amizade.Status != AmizadeStatus.Pendente)
        {
            return new SolicitacaoAmizadeResponse
            {
                Sucesso = false,
                Codigo = "STATUS_INVALIDO",
                Mensagem = "Apenas solicitações com status pendente podem ser recusadas."
            };
        }

        await _amizadeRepositorio.Remover(amizade);
        await AvisarPedidos(amizade);

        return new SolicitacaoAmizadeResponse
        {
            Sucesso = true,
            Codigo = "PEDIDO_RECUSADO",
            Mensagem = "O pedido de amizade foi recusado com sucesso."
        };
    }

    public async Task<bool> DesfazerAmizade(string usuarioId, string amigoId)
    {
        var amizade = await _amizadeRepositorio.ObterAmizadeEntreUsuarios(usuarioId, amigoId);
        if (amizade?.Status != AmizadeStatus.Aceito) return false;

        await _amizadeRepositorio.Remover(amizade);
        await _hub.Clients.User(usuarioId).SendAsync("AmizadeDesfeita", amigoId);
        await _hub.Clients.User(amigoId).SendAsync("AmizadeDesfeita", usuarioId);
        return true;
    }

    public async Task<List<AmigosResponse>> ListarAmigos(string usuarioId)
    {
        var amizades = await _amizadeRepositorio.ObterAmizadesAceitasPorUsuario(usuarioId);
        var amigos = new List<AmigosResponse>();

        foreach (var amizade in amizades)
        {
            var amigoId = amizade.SolicitanteId == usuarioId ? amizade.DestinatarioId : amizade.SolicitanteId;
            var usuario = await _usuarioRepositorio.ObterPorId(amigoId);

            if (usuario is not null)
            {
                amigos.Add(new AmigosResponse()
                {
                    Id = usuario.Id,
                    Nome = usuario.UserName ?? string.Empty,
                    Status = _presenca.Visivel(usuario),
                    Recado = _presenca.RecadoVisivel(usuario),
                    Cor = usuario.Cor,
                    CorSecundaria = usuario.CorSecundaria
                });
            }
        }

        return amigos;
    }

    public async Task<List<PedidoAmizadeResponse>> ListarPedidos(string usuarioId)
    {
        return (await _amizadeRepositorio.ObterPedidosPendentes(usuarioId)).Select(amizade =>
        {
            var enviado = amizade.SolicitanteId == usuarioId;
            var outro = enviado ? amizade.Destinatario : amizade.Solicitante;
            return new PedidoAmizadeResponse
            {
                AmizadeId = amizade.Id,
                UsuarioId = outro.Id,
                Nome = outro.UserName ?? string.Empty,
                Cor = outro.Cor,
                CorSecundaria = outro.CorSecundaria,
                Enviado = enviado,
                CriadoEm = amizade.CriadoEm
            };
        }).ToList();
    }

    private Task AvisarPedidos(Amizade amizade) =>
        _hub.Clients.Users(amizade.SolicitanteId, amizade.DestinatarioId).SendAsync("PedidosMudaram");
}
