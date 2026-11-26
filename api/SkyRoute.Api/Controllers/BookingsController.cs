using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Application;
using SkyRoute.Api.Contracts;

namespace SkyRoute.Api.Controllers;

[ApiController]
[Route(ApiRoutes.Bookings)]
public class BookingsController(BookingService bookingService) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType<BookingConfirmationResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public ActionResult<BookingConfirmationResponse> Create([FromBody] BookingRequest request)
    {
        try
        {
            return Ok(bookingService.Create(request));
        }
        catch (ValidationException exception)
        {
            return BadRequest(new ProblemDetails { Status = StatusCodes.Status400BadRequest, Title = "Invalid booking", Detail = exception.Message });
        }
        catch (OfferNotFoundException exception)
        {
            return NotFound(new ProblemDetails { Status = StatusCodes.Status404NotFound, Title = "Offer unavailable", Detail = exception.Message });
        }
    }
}
