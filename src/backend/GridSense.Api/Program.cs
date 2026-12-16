using GridSense.Application.Interfaces;
using GridSense.Application.Services;
using GridSense.Infrastructure.Data;
using GridSense.Infrastructure.Providers;
using GridSense.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<GridSenseDbContext>(opts =>
    opts.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"),
        npg => npg.EnableRetryOnFailure(3)));

builder.Services.AddMemoryCache();

builder.Services.AddHttpClient("spotwatts", client =>
{
    client.BaseAddress = new Uri("https://spotwatts.com/api/v1/");
    var timeout = int.TryParse(
        builder.Configuration["Spotwatts:TimeoutSeconds"], out var t) ? t : 30;
    client.Timeout = TimeSpan.FromSeconds(timeout);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("GridSense/1.0");
});

builder.Services.AddScoped<IElectricityPriceProvider>(sp =>
{
    var factory = sp.GetRequiredService<IHttpClientFactory>();
    var cache = sp.GetRequiredService<IMemoryCache>();
    var logger = sp.GetRequiredService<ILogger<SpotwattsElectricityPriceProvider>>();
    var cacheMinutes = int.TryParse(
        builder.Configuration["Spotwatts:CacheMinutes"], out var m) ? m : 55;
    return new SpotwattsElectricityPriceProvider(factory, cache, logger, cacheMinutes);
});

builder.Services.AddScoped<IPriceRepository, PriceRepository>();
builder.Services.AddScoped<ISyncRepository, SyncRepository>();
builder.Services.AddScoped<IAlertRepository, AlertRepository>();

builder.Services.AddScoped<PriceQueryService>();
builder.Services.AddScoped<ElectricityPriceSyncService>();
builder.Services.AddScoped<SmartShiftService>();

builder.Services.AddHostedService<PriceSyncBackgroundService>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(opts =>
{
    opts.SwaggerDoc("v1", new() { Title = "GridSense API", Version = "v1" });
});

builder.Services.AddCors(opts =>
{
    opts.AddDefaultPolicy(policy =>
        policy
            .WithOrigins(
                "http://localhost:4200",
                "http://localhost:80",
                "http://gridsense-frontend",
                "https://grid-sence.vercel.app")
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<GridSenseDbContext>();
    var maxRetries = 10;
    for (int i = 0; i < maxRetries; i++)
    {
        try
        {
            db.Database.Migrate();
            break;
        }
        catch (Exception ex)
        {
            if (i == maxRetries - 1) throw;
            var log = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
            log.LogWarning(ex, "Migration attempt {Attempt} failed, retrying...", i + 1);
            await Task.Delay(2000);
        }
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();
app.MapControllers();
app.Run();

public partial class Program { }
