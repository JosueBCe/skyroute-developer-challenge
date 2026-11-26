using System.Text.Json.Serialization;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Application;
using SkyRoute.Api.ErrorHandling;
using SkyRoute.Api.Infrastructure.FlightProviders;
using SkyRoute.Api.Options;
using SkyRoute.Api.Pricing.Policies;
using SkyRoute.Api.Repositories.Implementations;
using SkyRoute.Api.Repositories.Interfaces;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
});
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddOptions<FlightPricingOptions>()
    .BindConfiguration(ConfigurationNames.FlightPricingSection)
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddSingleton<IAirportRepository, InMemoryAirportRepository>();
builder.Services.AddSingleton<IFlightProvider, GlobalAirProvider>();
builder.Services.AddSingleton<IFlightProvider, BudgetWingsProvider>();
builder.Services.AddSingleton<IProviderPricingPolicy, GlobalAirPricingPolicy>();
builder.Services.AddSingleton<IProviderPricingPolicy, BudgetWingsPricingPolicy>();
builder.Services.AddScoped<FlightSearchService>();
builder.Services.AddScoped<BookingService>();
builder.Services.AddSingleton<FlightSearchValidator>();
builder.Services.AddSingleton<BookingValidator>();
builder.Services.AddSingleton<IBookingRepository, InMemoryBookingRepository>();
builder.Services.AddSingleton(TimeProvider.System);

var app = builder.Build();

app.UseExceptionHandler();
app.MapControllers();

app.Run();
