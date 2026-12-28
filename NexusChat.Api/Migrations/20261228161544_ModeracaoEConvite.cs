using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class ModeracaoEConvite : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Restricoes",
                columns: table => new
                {
                    ServidorId = table.Column<string>(type: "text", nullable: false),
                    UsuarioId = table.Column<string>(type: "text", nullable: false),
                    Banido = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Restricoes", x => new { x.ServidorId, x.UsuarioId });
                    table.ForeignKey(
                        name: "FK_Restricoes_AspNetUsers_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Restricoes_Servidores_ServidorId",
                        column: x => x.ServidorId,
                        principalTable: "Servidores",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Restricoes_UsuarioId",
                table: "Restricoes",
                column: "UsuarioId");

            // os códigos curtos antigos podiam ser adivinhados: os links já enviados param de funcionar
            migrationBuilder.Sql("""UPDATE "Servidores" SET "CodigoConvite" = replace(gen_random_uuid()::text, '-', '') WHERE length("CodigoConvite") < 32;""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Restricoes");
        }
    }
}
