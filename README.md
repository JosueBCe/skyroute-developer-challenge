# SkyRoute flight search and booking

SkyRoute is a small local challenge app for comparing deterministic flight offers from GlobalAir and BudgetWings, then creating an in-memory booking.

## Run with Docker

Requirements: Docker Engine with Compose, plus network access to pull the .NET 10, Node 26, and Nginx base images and install the locked npm dependencies during the first build.

~~~sh
docker compose up --build
~~~

Open [http://localhost:8080](http://localhost:8080). Compose binds the web entry point to `127.0.0.1` by default; Nginx serves Angular and forwards `/api` requests to the API container over the Compose network. The API has no host-published port.

Choose another host port by setting SKYROUTE_PORT:

~~~sh
SKYROUTE_PORT=8090 docker compose up --build
~~~

To bind on other interfaces, explicitly set `SKYROUTE_BIND_ADDRESS=0.0.0.0`. This unauthenticated challenge app is intended for trusted local use.

Stop the app with:

~~~sh
docker compose down
~~~

## Architecture

- The Angular app is standalone and uses typed reactive forms. A root-provided typed HttpClient service calls the API. Signals hold feature state, and a computed signal sorts the returned offers locally without another request.
- The .NET 10 API uses thin controllers and scoped search/booking services. Airport and provider data are deterministic. Provider adapters supply base fares; separate pricing policies apply provider-specific rules.
- Stateless airport/provider/pricing implementations are singletons. Search, booking, and validators are registered with lifetimes suitable for their dependencies. The in-memory booking repository is a singleton backed by ConcurrentDictionary.
- The API owns route and DTO declarations in ApiRoutes.cs and Contracts/. The Angular client repeats the HTTP paths in its client service because the two builds use different languages. Compose smoke checks exercise those paths to catch drift.
- API results are returned as concrete read-only collections. The brief has no database, so the app does not expose IQueryable over a mock list. If persistence is added later, EF query composition should remain behind a repository with a request-scoped DbContext.
- The providers and repository perform deterministic in-process work and no external I/O, so the application methods are synchronous. No custom IDisposable implementation is needed; framework services and the DI container own their managed resources.

## Pricing and booking rules

- GlobalAir adds 15% to the provider base fare.
- BudgetWings discounts the provider base fare by 10%, with a USD 29.99 minimum fare per passenger.
- Both policies use decimal and round to two places with MidpointRounding.AwayFromZero. Passenger total is the rounded per-passenger fare multiplied by the requested passenger count.
- Search supports JFK, LAX, SFO, YYZ, YVR, and YUL. Same-airport routes, unsupported airports, past UTC departure dates, unsupported cabin classes, and passenger counts outside 1–9 are rejected.
- Offer IDs encode provider/flight identity and the route, date, and cabin needed for server-side resolution. Booking requests contain no price; the API rebuilds the offer and calculates the total again.
- Document validation depends on the resolved route: Passport Number is 6–12 letters or digits for different-country routes; National ID is 5–12 digits for same-country routes. These generic formats are challenge assumptions, not country-specific identity-document standards.
- Flight times are returned with the origin and destination airports' IANA time-zone offsets. Durations are deterministic approximations based on great-circle distance and a fixed speed/overhead.

## Trade-offs and limitations

- Flights, airport choices, and fares are mock data. Results are repeatable and do not represent availability or real airline inventory.
- There is one passenger contact/document form even when the booking contains multiple passengers; the fare breakdown still includes the full passenger count.
- Bookings live only in process memory and reset when the API restarts. There is no authentication, payment, cancellation, database, or external airline integration.
- The API has no database/ORM/SQL dependency or SQL execution path, so SQL injection does not apply. It validates request values, resolves offers and prices bookings server-side, and ignores client-supplied fare data. Authentication and rate limiting are outside this local challenge; keep the demo on a trusted network.
- The date boundary is evaluated in UTC. A future persistence layer, live fares, airport catalog, or payment workflow would require separate domain and operational design.
## Local development commands

The container workflow is the supported one-command run. The API can also run directly with the installed .NET 10 SDK:

~~~sh
dotnet run --project api/SkyRoute.Api/SkyRoute.Api.csproj --urls http://localhost:5080
~~~

API routes:

- GET /api/airports
- GET /api/flights/search?origin=JFK&destination=YYZ&departureDate=YYYY-MM-DD&passengers=2&cabinClass=Economy
- POST /api/bookings with offerId, passengerCount, and a nested passenger object

## Tests and runtime smoke check

Run the API unit and in-memory HTTP-pipeline tests:

~~~sh
dotnet test api/SkyRoute.Api.Tests/SkyRoute.Api.Tests.csproj --no-restore --verbosity minimal
~~~

Run the Angular component/state tests:

~~~sh
npm test --prefix web -- --watch=false
~~~

With Docker Compose running, run the dependency-free API/browser-entry smoke check:

~~~sh
node qa/smoke.mjs
~~~

The smoke check defaults to http://localhost:8080. Set `SKYROUTE_BASE_URL` if Compose publishes a different host and port.
