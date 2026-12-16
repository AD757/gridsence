using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace GridSense.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "electricity_prices",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Area = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    StartUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EndUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Price = table.Column<decimal>(type: "numeric(10,6)", precision: 10, scale: 6, nullable: false),
                    PriceVat = table.Column<decimal>(type: "numeric(10,6)", precision: 10, scale: 6, nullable: false),
                    EurMwh = table.Column<decimal>(type: "numeric(10,4)", precision: 10, scale: 4, nullable: false),
                    Resolution = table.Column<string>(type: "text", nullable: false),
                    Source = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_electricity_prices", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "price_alerts",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Area = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    ThresholdOre = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    AlertBelow = table.Column<bool>(type: "boolean", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    Label = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_price_alerts", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "price_synchronizations",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Area = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    Date = table.Column<DateOnly>(type: "date", nullable: false),
                    Source = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false),
                    RecordsFetched = table.Column<int>(type: "integer", nullable: false),
                    RecordsInserted = table.Column<int>(type: "integer", nullable: false),
                    ErrorMessage = table.Column<string>(type: "text", nullable: true),
                    StartedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CompletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_price_synchronizations", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "smart_shift_activities",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Area = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    EnergyKwh = table.Column<decimal>(type: "numeric(10,3)", precision: 10, scale: 3, nullable: false),
                    DurationMinutes = table.Column<int>(type: "integer", nullable: false),
                    EarliestStart = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LatestEnd = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RecommendedStartUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    EstimatedCostSek = table.Column<decimal>(type: "numeric(10,4)", precision: 10, scale: 4, nullable: true),
                    ImmediateCostSek = table.Column<decimal>(type: "numeric(10,4)", precision: 10, scale: 4, nullable: true),
                    EstimatedSavingsSek = table.Column<decimal>(type: "numeric(10,4)", precision: 10, scale: 4, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_smart_shift_activities", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "price_alert_events",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PriceAlertId = table.Column<long>(type: "bigint", nullable: false),
                    TriggeredPriceOre = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    TriggeredAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    IntervalStartUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_price_alert_events", x => x.Id);
                    table.ForeignKey(
                        name: "FK_price_alert_events_price_alerts_PriceAlertId",
                        column: x => x.PriceAlertId,
                        principalTable: "price_alerts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_electricity_prices_Area_StartUtc",
                table: "electricity_prices",
                columns: new[] { "Area", "StartUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_electricity_prices_Area_StartUtc_Resolution_Source",
                table: "electricity_prices",
                columns: new[] { "Area", "StartUtc", "Resolution", "Source" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_price_alert_events_PriceAlertId",
                table: "price_alert_events",
                column: "PriceAlertId");

            migrationBuilder.CreateIndex(
                name: "IX_price_synchronizations_Area_Date_Source",
                table: "price_synchronizations",
                columns: new[] { "Area", "Date", "Source" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "electricity_prices");

            migrationBuilder.DropTable(
                name: "price_alert_events");

            migrationBuilder.DropTable(
                name: "price_synchronizations");

            migrationBuilder.DropTable(
                name: "smart_shift_activities");

            migrationBuilder.DropTable(
                name: "price_alerts");
        }
    }
}
