import assert from 'node:assert/strict';

const baseUrl = new URL(process.env.SKYROUTE_BASE_URL ?? 'http://localhost:8080');
const apiBase = new URL('/api/', baseUrl);

function futureDepartureDate(daysAhead = 14) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

async function request(path, { method = 'GET', body } = {}, expectedStatus = 200) {
  const response = await fetch(new URL(path, apiBase), {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await response.text();
  let payload;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = raw;
  }

  assert.equal(
    response.status,
    expectedStatus,
    `${method} ${path}: expected HTTP ${expectedStatus}, got ${response.status}; response: ${raw}`,
  );
  return payload;
}

async function verifyAngularPageServed() {
  const response = await fetch(baseUrl);
  const html = await response.text();
  assert.equal(response.status, 200, `GET ${baseUrl} must return HTTP 200; body: ${html}`);
  assert.match(response.headers.get('content-type') ?? '', /text\/html/i, 'app entry point must serve HTML');
  assert.match(html, /<title>SkyRoute/i, 'app entry point must serve the SkyRoute title');
  assert.match(html, /<app-root\b/i, 'app entry point must contain the Angular root element');

  const scriptPaths = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(
    ([, path]) => path,
  );
  assert.ok(scriptPaths.length > 0, 'app entry point must reference an Angular JavaScript bundle');
  for (const path of scriptPaths) {
    const assetUrl = new URL(path, baseUrl);
    const asset = await fetch(assetUrl);
    assert.equal(asset.status, 200, `Angular bundle ${assetUrl} must return HTTP 200`);
    assert.match(
      asset.headers.get('content-type') ?? '',
      /javascript|ecmascript/i,
      `Angular bundle ${assetUrl} must be served as JavaScript`,
    );
  }
}

function searchUrl({ origin, destination, departureDate, passengers = 2, cabinClass = 'Economy' }) {
  const query = new URLSearchParams({
    origin,
    destination,
    departureDate,
    passengers: String(passengers),
    cabinClass,
  });
  return `flights/search?${query}`;
}

function assertOffsetTimestamp(value, field) {
  assert.equal(typeof value, 'string', `${field} must be a string`);
  assert.match(
    value,
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/,
    `${field} must be ISO 8601 with an explicit offset: ${value}`,
  );
  assert.ok(Number.isFinite(Date.parse(value)), `${field} must be a valid timestamp: ${value}`);
}

function toCents(amount, field) {
  assert.equal(typeof amount, 'number', `${field} must be a JSON number`);
  assert.ok(Number.isFinite(amount) && amount >= 0, `${field} must be a non-negative amount`);
  return Math.round(amount * 100);
}

function assertOffer(offer, { origin, destination, passengers, cabinClass = 'Economy' }) {
  for (const field of [
    'offerId',
    'provider',
    'flightNumber',
    'originCode',
    'destinationCode',
    'departureAt',
    'arrivalAt',
    'durationMinutes',
    'cabinClass',
    'pricePerPassenger',
    'totalPrice',
    'currency',
  ]) {
    assert.ok(Object.hasOwn(offer, field), `offer is missing ${field}`);
  }

  assert.equal(typeof offer.offerId, 'string');
  assert.equal(typeof offer.provider, 'string');
  assert.equal(typeof offer.flightNumber, 'string');
  assert.equal(offer.originCode, origin);
  assert.equal(offer.destinationCode, destination);
  assert.equal(typeof offer.durationMinutes, 'number');
  assert.ok(offer.durationMinutes > 0, 'durationMinutes must be positive');
  assert.equal(offer.cabinClass, cabinClass);
  assert.equal(offer.currency, 'USD');
  assertOffsetTimestamp(offer.departureAt, 'departureAt');
  assertOffsetTimestamp(offer.arrivalAt, 'arrivalAt');
  assert.equal(
    toCents(offer.totalPrice, 'totalPrice'),
    toCents(offer.pricePerPassenger, 'pricePerPassenger') * passengers,
    'totalPrice must equal pricePerPassenger multiplied by passenger count',
  );
}

function assertElapsedDuration(offer) {
  const elapsedMinutes = Math.round((Date.parse(offer.arrivalAt) - Date.parse(offer.departureAt)) / 60_000);
  assert.equal(
    elapsedMinutes,
    offer.durationMinutes,
    `${offer.offerId}: timestamp elapsed time (${elapsedMinutes}m) must match durationMinutes (${offer.durationMinutes}m)`,
  );
}

function bookingBody(offer, passengerCount, documentNumber, email = 'qa@example.test') {
  return {
    offerId: offer.offerId,
    passengerCount,
    passenger: {
      fullName: 'SkyRoute QA',
      email,
      documentNumber,
    },
  };
}

function assertBooking(booking, offer, passengerCount, documentLabel) {
  assert.equal(typeof booking.bookingReference, 'string');
  assert.match(booking.bookingReference, /^SKY-[A-F0-9]{8}$/);
  assert.equal(booking.passengerCount, passengerCount);
  assert.equal(booking.pricePerPassenger, offer.pricePerPassenger);
  assert.equal(
    toCents(booking.totalPrice, 'booking.totalPrice'),
    toCents(offer.pricePerPassenger, 'offer.pricePerPassenger') * passengerCount,
  );
  assert.equal(booking.currency, 'USD');
  assert.equal(booking.documentLabel, documentLabel);
}

const departureDate = futureDepartureDate();

await verifyAngularPageServed();

const airports = await request('airports');
assert.ok(Array.isArray(airports), 'GET /api/airports must return an array');
assert.ok(airports.length >= 6, `expected at least 6 airports, got ${airports.length}`);
assert.ok(
  new Set(airports.map((airport) => airport.countryCode)).size >= 2,
  'airports must span at least two countries',
);
for (const code of ['JFK', 'LAX', 'YYZ']) {
  assert.ok(airports.some((airport) => airport.code === code), `airport list must include ${code}`);
}

const internationalOffers = await request(
  searchUrl({ origin: 'JFK', destination: 'YYZ', departureDate, passengers: 2 }),
);
assert.ok(Array.isArray(internationalOffers) && internationalOffers.length > 0, 'international search must return offers');
for (const offer of internationalOffers) {
  assertOffer(offer, { origin: 'JFK', destination: 'YYZ', passengers: 2 });
  assertElapsedDuration(offer);
}
const providers = new Set(internationalOffers.map((offer) => offer.provider));
for (const provider of ['GlobalAir', 'BudgetWings']) {
  assert.ok(providers.has(provider), `JFK→YYZ fixture route must include ${provider}`);
}

const crossZoneOffers = await request(
  searchUrl({ origin: 'JFK', destination: 'LAX', departureDate, passengers: 2 }),
);
assert.ok(Array.isArray(crossZoneOffers) && crossZoneOffers.length > 0, 'cross-zone search must return offers');
for (const offer of crossZoneOffers) {
  assertOffer(offer, { origin: 'JFK', destination: 'LAX', passengers: 2 });
  assertElapsedDuration(offer);
}

const businessOffers = await request(
  searchUrl({ origin: 'JFK', destination: 'YYZ', departureDate, passengers: 1, cabinClass: 'Business' }),
);
assert.ok(Array.isArray(businessOffers) && businessOffers.length > 0, 'Business search must return offers');
for (const offer of businessOffers) {
  assertOffer(offer, { origin: 'JFK', destination: 'YYZ', passengers: 1, cabinClass: 'Business' });
}

for (const cabinClass of ['0', '1', '2']) {
  const query = new URLSearchParams({
    origin: 'JFK',
    destination: 'YYZ',
    departureDate,
    passengers: '1',
    cabinClass,
  });
  await request(`flights/search?${query}`, {}, 400);
}

const sameOrigin = new URLSearchParams({
  origin: 'JFK',
  destination: 'JFK',
  departureDate,
  passengers: '2',
  cabinClass: 'Economy',
});
await request(`flights/search?${sameOrigin}`, {}, 400);
for (const passengers of [0, 10]) {
  await request(
    searchUrl({ origin: 'JFK', destination: 'YYZ', departureDate, passengers }),
    {},
    400,
  );
}

const internationalOffer = internationalOffers[0];
await request(
  'bookings',
  {
    method: 'POST',
    body: bookingBody(internationalOffer, 2, '12345'),
  },
  400,
);
const internationalBooking = await request('bookings', {
  method: 'POST',
  body: bookingBody(internationalOffer, 2, 'XH72Q9P4'),
});
assertBooking(internationalBooking, internationalOffer, 2, 'Passport Number');
await request(
  'bookings',
  {
    method: 'POST',
    body: bookingBody(internationalOffer, 0, 'XH72Q9P4'),
  },
  400,
);

const domesticOffers = await request(
  searchUrl({ origin: 'JFK', destination: 'LAX', departureDate, passengers: 1 }),
);
assert.ok(Array.isArray(domesticOffers) && domesticOffers.length > 0, 'domestic search must return offers');
const domesticOffer = domesticOffers[0];
const email254 = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}`;
const email255 = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(62)}`;
assert.equal(email254.length, 254);
assert.equal(email255.length, 255);
const maxLengthEmailBooking = await request('bookings', {
  method: 'POST',
  body: bookingBody(domesticOffer, 1, '12345', email254),
});
assertBooking(maxLengthEmailBooking, domesticOffer, 1, 'National ID');
await request(
  'bookings',
  {
    method: 'POST',
    body: bookingBody(domesticOffer, 1, '12345', email255),
  },
  400,
);
const domesticBooking = await request('bookings', {
  method: 'POST',
  body: bookingBody(domesticOffer, 1, '12345'),
});
assertBooking(domesticBooking, domesticOffer, 1, 'National ID');
for (const documentNumber of ['1234', 'AB123456']) {
  await request(
    'bookings',
    {
      method: 'POST',
      body: bookingBody(domesticOffer, 1, documentNumber),
    },
    400,
  );
}

const firstClassOffers = await request(
  searchUrl({
    origin: 'JFK',
    destination: 'LAX',
    departureDate,
    passengers: 1,
    cabinClass: 'FirstClass',
  }),
);
assert.ok(Array.isArray(firstClassOffers) && firstClassOffers.length > 0, 'FirstClass search must return offers');
for (const offer of firstClassOffers) {
  assertOffer(offer, {
    origin: 'JFK',
    destination: 'LAX',
    passengers: 1,
    cabinClass: 'FirstClass',
  });
  assert.equal(offer.offerId.length, 36, 'FirstClass offerId must fit the supported 36-character limit');
  assertElapsedDuration(offer);
}
const firstClassOffer = firstClassOffers.find((offer) => offer.provider === 'GlobalAir');
assert.ok(firstClassOffer, 'FirstClass result must include the GlobalAir fixture');
const firstClassBooking = await request('bookings', {
  method: 'POST',
  body: bookingBody(firstClassOffer, 1, '12345'),
});
assertBooking(firstClassBooking, firstClassOffer, 1, 'National ID');
await request(
  'bookings',
  {
    method: 'POST',
    body: bookingBody({ ...firstClassOffer, offerId: firstClassOffer.offerId + 'X' }, 1, '12345'),
  },
  404,
);
await request(
  'bookings',
  {
    method: 'POST',
    body: bookingBody(firstClassOffer, 1, '١٢٣٤٥'),
  },
  400,
);

console.log(
  'SKYROUTE smoke passed at ' +
    baseUrl.origin +
    '; verified ' +
    airports.length +
    ' airports, ' +
    internationalOffers.length +
    ' international offers, ' +
    businessOffers.length +
    ' Business offers, ' +
    crossZoneOffers.length +
    ' cross-zone offers, and ' +
    firstClassOffers.length +
    ' FirstClass offers; named cabin queries, numeric cabin 400s, 254/255-character email boundary, valid 36-character FirstClass booking, 37-character offer 404, Unicode National ID 400, and ASCII National ID acceptance passed.',
);
