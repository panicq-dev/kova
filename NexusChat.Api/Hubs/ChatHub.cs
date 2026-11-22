using Microsoft.AspNetCore.SignalR;

namespace NexusChat.Hubs; 

public class ChatHub : Hub
{
    public async Task EnviarMensagem(string usuario, string mensagem)
    {
        await Clients.All.SendAsync("ReceberMensagem", usuario, mensagem);     
    }
}