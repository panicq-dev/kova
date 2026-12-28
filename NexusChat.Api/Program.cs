using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;
using Livekit.Server.Sdk.Dotnet;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using NexusChat.Api.Models;
using NexusChat.Data;
using Microsoft.AspNetCore.SignalR;
using NexusChat.Hubs;
using NexusChat.Repositorio;
using NexusChat.Repositorio.Chats;
using NexusChat.Services;

var builder = WebApplication.CreateBuilder(args);


var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));


builder.Services.AddIdentity<Usuario, IdentityRole>(options =>
    {
        options.Password.RequireDigit = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireUppercase = false;
        options.Password.RequireNonAlphanumeric = false;
        options.Password.RequiredLength = 6;
        options.User.RequireUniqueEmail = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
        // código curto, que não depende de chaves guardadas no disco do servidor
        options.Tokens.PasswordResetTokenProvider = TokenOptions.DefaultEmailProvider;
    })
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();


var jwtKey = builder.Configuration["JWTKey:Key"]
    ?? throw new InvalidOperationException("Chave JWT (JWTKey:Key) não configurada: use dotnet user-secrets ou a variável JWTKey__Key.");

builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["JWTConfig:Issuer"],
            ValidAudience = builder.Configuration["JWTConfig:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.Zero
        };

        
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;

                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/chat"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();


builder.Services.AddScoped<IUsuarioRepositorio, UsuarioRepositorio>();
builder.Services.AddScoped<IAmizadeRepositorio, AmizadeRepositorio>();
builder.Services.AddScoped<UsuarioService>();
builder.Services.AddScoped<AmizadeService>();
builder.Services.AddScoped<AutenticacaoService>();
builder.Services.AddSingleton<EnviadorDeEmail>();
builder.Services.AddScoped<IChatRepositorio, ChatRepositorio>();
builder.Services.AddScoped<ChatService>();
builder.Services.AddScoped<ChamadaService>();
builder.Services.AddSingleton(sp =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    return new RoomServiceClient(config["LiveKit:Url"], config["LiveKit:Key"], config["LiveKit:Secret"]);
});
builder.Services.AddScoped<IServidorRepositorio, ServidorRepositorio>();
builder.Services.AddScoped<ServidorService>();
builder.Services.AddScoped<IMensagemRepositorio, MensagemRepositorio>();
builder.Services.AddScoped<MensagemService>();

builder.Services.AddSingleton<Presenca>();

builder.Services.AddSignalR();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddCors(options =>
{
    options.AddPolicy("NextJsPolicy", policy =>
    {
        policy.WithOrigins((builder.Configuration["Site:Origens"] ?? "http://localhost:3000").Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("conta", contexto => RateLimitPartition.GetFixedWindowLimiter(
        contexto.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
    options.AddPolicy("convite", contexto => RateLimitPartition.GetFixedWindowLimiter(
        contexto.User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? contexto.User.FindFirst("sub")?.Value ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();


if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("NextJsPolicy");
app.UseAuthentication();
// depois do login, porque o limite de convites é por pessoa
app.UseRateLimiter();
app.UseAuthorization();


app.MapHub<ChatHub>("/chat");
app.MapControllers();
app.MapGet("/saude", () => "ok");

app.Run();