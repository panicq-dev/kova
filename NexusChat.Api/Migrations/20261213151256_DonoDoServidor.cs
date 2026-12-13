using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class DonoDoServidor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DonoId",
                table: "Servidores",
                type: "text",
                nullable: false,
                defaultValue: "");

            // Servidores que já existem: o único membro é quem criou.
            migrationBuilder.Sql(
                """
                UPDATE "Servidores" s SET "DonoId" = su."MembrosId"
                FROM "ServidorUsuario" su WHERE su."ServidoresId" = s."Id";
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Servidores_DonoId",
                table: "Servidores",
                column: "DonoId");

            migrationBuilder.AddForeignKey(
                name: "FK_Servidores_AspNetUsers_DonoId",
                table: "Servidores",
                column: "DonoId",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Servidores_AspNetUsers_DonoId",
                table: "Servidores");

            migrationBuilder.DropIndex(
                name: "IX_Servidores_DonoId",
                table: "Servidores");

            migrationBuilder.DropColumn(
                name: "DonoId",
                table: "Servidores");
        }
    }
}
