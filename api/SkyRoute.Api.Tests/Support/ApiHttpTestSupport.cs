using System.Text.Json;
using System.Text.Json.Serialization;

namespace SkyRoute.Api.Tests.Support;

internal static class ApiHttpTestSupport
{
    public static readonly JsonSerializerOptions ResponseJsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };
}
