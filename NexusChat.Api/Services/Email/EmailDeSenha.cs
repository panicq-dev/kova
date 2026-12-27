using System.Net;

namespace NexusChat.Services;

public static class EmailDeSenha
{
    public static string Assunto(string codigo) => $"{codigo} é o seu código do Kova 💜";

    public static string Texto(string nome, string codigo) => $"""
        Oi, {nome}!

        Esqueceu a senha? Acontece com todo mundo. Seu código para criar uma nova é:

        {codigo}

        Ele vale por alguns minutos. Não passe para ninguém: a gente nunca pede esse código.

        Não foi você que pediu? Pode ignorar este e-mail, a sua senha continua a mesma.

        Até já,
        Kova
        """;

    // Tabelas e estilos em cada elemento: é o que os programas de e-mail entendem.
    public static string Html(string nome, string codigo) => $"""
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="color-scheme" content="dark">
        <title>Seu código do Kova</title>
        </head>
        <body style="margin:0;padding:0;background-color:#111113;">
        <div style="display:none;max-height:0;overflow:hidden;">Use este código para criar uma nova senha. Ele vale por alguns minutos.</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#111113" style="background-color:#111113;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
        <tr><td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#17171a" style="max-width:480px;background-color:#17171a;border:1px solid #2b2b31;border-radius:20px;overflow:hidden;">
            <tr><td bgcolor="#7357d9" style="background-color:#7357d9;background-image:linear-gradient(135deg,#5b3fc4 0%,#7357d9 50%,#a690f5 100%);padding:36px 32px;">
              <p style="margin:0;font-size:26px;line-height:32px;font-weight:700;color:#ffffff;">Kova</p>
              <p style="margin:4px 0 0;font-size:15px;line-height:22px;color:#efeaff;">Vamos te colocar de volta na conversa</p>
            </td></tr>
            <tr><td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;line-height:30px;font-weight:600;color:#ececef;">Oi, {WebUtility.HtmlEncode(nome)}! 👋</h1>
              <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#b4b4bd;">Esqueceu a senha? Acontece com todo mundo. Use este código para criar uma nova:</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
                <td align="center" bgcolor="#241e3d" style="background-color:#241e3d;border:1px solid #7357d9;border-radius:14px;padding:22px 8px;font-family:Consolas,Menlo,monospace;font-size:36px;line-height:42px;font-weight:700;letter-spacing:8px;text-indent:8px;color:#cdbfff;">{codigo}</td>
              </tr></table>
              <p style="margin:24px 0 0;font-size:14px;line-height:22px;color:#b4b4bd;">Ele vale por alguns minutos. Não passe para ninguém: a gente <strong style="color:#ececef;">nunca</strong> pede esse código.</p>
            </td></tr>
            <tr><td style="padding:20px 32px 28px;border-top:1px solid #2b2b31;">
              <p style="margin:0;font-size:13px;line-height:20px;color:#8e8e99;">Não foi você que pediu? Pode ignorar este e-mail, a sua senha continua a mesma.</p>
              <p style="margin:12px 0 0;font-size:13px;line-height:20px;color:#a690f5;">Até já 💜</p>
            </td></tr>
          </table>
        </td></tr>
        </table>
        </body>
        </html>
        """;
}
