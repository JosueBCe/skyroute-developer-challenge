using Microsoft.AspNetCore.Mvc;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Controllers;

[ApiController]
[Route(ApiRoutes.Airports)]
public class AirportsController(IAirportRepository airportRepository) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<AirportResponse>>(StatusCodes.Status200OK)]
    public ActionResult<IReadOnlyList<AirportResponse>> GetAll() =>
        Ok(airportRepository.GetAll()
            .Select(airport => new AirportResponse(airport.Code, airport.City, airport.CountryCode))
            .ToArray());
}
