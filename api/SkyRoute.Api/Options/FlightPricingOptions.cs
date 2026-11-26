using System.ComponentModel.DataAnnotations;

namespace SkyRoute.Api.Options;

public class FlightPricingOptions : IValidatableObject
{
    [Required]
    public decimal? GlobalAirMarkupRate { get; set; }

    [Required]
    public decimal? BudgetWingsDiscountRate { get; set; }

    [Required]
    public decimal? BudgetWingsMinimumFare { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (GlobalAirMarkupRate is < 0m or > 1m)
            yield return new ValidationResult("GlobalAirMarkupRate must be between 0 and 1.", [nameof(GlobalAirMarkupRate)]);

        if (BudgetWingsDiscountRate is < 0m or > 1m)
            yield return new ValidationResult("BudgetWingsDiscountRate must be between 0 and 1.", [nameof(BudgetWingsDiscountRate)]);

        if (BudgetWingsMinimumFare is < 0.01m or > 10000m)
            yield return new ValidationResult("BudgetWingsMinimumFare must be between 0.01 and 10000.", [nameof(BudgetWingsMinimumFare)]);
    }
}
