namespace NexusChat.DTOs.Response;

public class MembroResponse
{
    public string Id { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public bool Online { get; set; }
    public List<CargoResponse> Cargos { get; set; } = new();
}
