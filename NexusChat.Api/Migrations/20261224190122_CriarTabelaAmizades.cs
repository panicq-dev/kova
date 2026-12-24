using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NexusChat.Migrations
{
    /// <inheritdoc />
    public partial class CriarTabelaAmizades : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // A AmigosMigrations foi gerada vazia. IF NOT EXISTS preserva bancos onde a tabela foi criada por fora.
            migrationBuilder.Sql(
                """
                CREATE TABLE IF NOT EXISTS "Amizades" (
                    "Id" text NOT NULL,
                    "SolicitanteId" text NOT NULL,
                    "DestinatarioId" text NOT NULL,
                    "Status" integer NOT NULL,
                    "CriadoEm" timestamp with time zone NOT NULL,
                    "AtualizadoEm" timestamp with time zone,
                    CONSTRAINT "PK_Amizades" PRIMARY KEY ("Id"),
                    CONSTRAINT "FK_Amizades_AspNetUsers_DestinatarioId" FOREIGN KEY ("DestinatarioId") REFERENCES "AspNetUsers" ("Id") ON DELETE RESTRICT,
                    CONSTRAINT "FK_Amizades_AspNetUsers_SolicitanteId" FOREIGN KEY ("SolicitanteId") REFERENCES "AspNetUsers" ("Id") ON DELETE RESTRICT
                );

                CREATE UNIQUE INDEX IF NOT EXISTS "IX_Amizades_DestinatarioId_SolicitanteId" ON "Amizades" ("DestinatarioId", "SolicitanteId");
                CREATE INDEX IF NOT EXISTS "IX_Amizades_SolicitanteId" ON "Amizades" ("SolicitanteId");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Não apaga a tabela: ela pode ser anterior a esta migration e ter dados.
        }
    }
}
