using System.Net;
using System.Net.Mail;

namespace NexusChat.Services;

public class EnviadorDeEmail
{
    private readonly IConfiguration _config;

    public EnviadorDeEmail(IConfiguration config)
    {
        _config = config;
    }

    public bool Configurado => !string.IsNullOrEmpty(_config["Email:Servidor"]) && !string.IsNullOrEmpty(_config["Email:Remetente"]) && !string.IsNullOrEmpty(_config["Email:Senha"]);

    public async Task Enviar(string para, string assunto, string texto)
    {
        using var cliente = new SmtpClient(_config["Email:Servidor"], _config.GetValue("Email:Porta", 587))
        {
            EnableSsl = _config.GetValue("Email:Ssl", true),
            Credentials = new NetworkCredential(_config["Email:Usuario"], _config["Email:Senha"])
        };
        using var mensagem = new MailMessage(new MailAddress(_config["Email:Remetente"]!, "Kova"), new MailAddress(para)) { Subject = assunto, Body = texto };
        await cliente.SendMailAsync(mensagem);
    }
}
