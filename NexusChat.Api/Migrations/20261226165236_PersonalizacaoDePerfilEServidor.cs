using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class PersonalizacaoDePerfilEServidor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CorSecundaria",
                table: "Servidores",
                type: "character varying(7)",
                maxLength: 7,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Estampa",
                table: "Servidores",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Cor",
                table: "AspNetUsers",
                type: "character varying(7)",
                maxLength: 7,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CorSecundaria",
                table: "AspNetUsers",
                type: "character varying(7)",
                maxLength: 7,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Estampa",
                table: "AspNetUsers",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Icone",
                table: "AspNetUsers",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CorSecundaria",
                table: "Servidores");

            migrationBuilder.DropColumn(
                name: "Estampa",
                table: "Servidores");

            migrationBuilder.DropColumn(
                name: "Cor",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "CorSecundaria",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "Estampa",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "Icone",
                table: "AspNetUsers");
        }
    }
}
