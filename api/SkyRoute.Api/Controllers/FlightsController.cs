using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Binding;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Application;
using SkyRoute.Api.Contracts;

namespace SkyRoute.Api.Controllers;

[ApiController]
[Route(ApiRoutes.Flights)]
public class FlightsController(FlightSearchService flightSearchService) : ControllerBase
{
    [HttpGet(ApiRoutes.Search)]
    [ProducesResponseType<IReadOnlyList<FlightOfferResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public ActionResult<IReadOnlyList<FlightOfferResponse>> Search(
        [FromQuery] string? origin,
        [FromQuery] string? destination,
        [FromQuery] DateOnly departureDate,
        [FromQuery] int passengers,
        [FromQuery(Name = "cabinClass")] string? cabinClassValue)
    {
        if (!CabinClassQueryParser.TryParse(cabinClassValue, out var cabinClass))
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid search",
                Detail = "Choose Economy, Business, or FirstClass cabin."
            });

        var request = new FlightSearchRequest(origin, destination, departureDate, passengers, cabinClass);
        try
        {
            return Ok(flightSearchService.Search(request));
        }
        catch (ValidationException exception)
        {
            return BadRequest(new ProblemDetails { Status = StatusCodes.Status400BadRequest, Title = "Invalid search", Detail = exception.Message });
        }
    }
}
