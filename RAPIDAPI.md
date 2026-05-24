# Scammercheck API - RapidAPI Documentation

## Overview

Scammercheck checks whether a phone number, email address, website, or IBAN appears in the Dutch police suspicious trading party check.

The API returns a normalized status:

- `REPORTED` - the value is known as reported by police.
- `BONAFIDE` - the value is known as bonafide by police.
- `UNKNOWN` - the value is not known, could not be classified, or the upstream response was unavailable for that value.

All endpoints are read-only and use `GET`.

## Authentication

When published on RapidAPI, callers authenticate through RapidAPI. RapidAPI sends the required proxy headers to the API.

Required RapidAPI request headers:

```http
X-RapidAPI-Key: <your-rapidapi-key>
X-RapidAPI-Host: <your-rapidapi-host>
```

The backend also verifies RapidAPI proxy traffic with `X-RapidAPI-Proxy-Secret`. End users do not set this header manually; RapidAPI provides it when the API is configured with a proxy secret.

## Base URL

Use the base URL shown in RapidAPI for your subscription.

Example:

```text
https://scammercheck-api.p.rapidapi.com
```

## Status Codes

- `200` - request completed.
- `400` - missing or invalid input.
- `401` - request was not verified as RapidAPI proxy traffic.
- `404` - endpoint not found.
- `405` - HTTP method is not allowed.
- `503` - police endpoint is unreachable.

## Endpoints

### Health Check

Checks whether the API can reach the upstream police endpoint.

```http
GET /api/health
```

#### Example Request

```bash
curl --request GET \
  --url 'https://scammercheck-api.p.rapidapi.com/api/health' \
  --header 'X-RapidAPI-Key: YOUR_RAPIDAPI_KEY' \
  --header 'X-RapidAPI-Host: scammercheck-api.p.rapidapi.com'
```

#### Example Response

```json
{
  "status": "ok",
  "police": {
    "reachable": true,
    "status": 200
  }
}
```

### Check Phone Number

Checks a phone number. The value is normalized to digits only before lookup.

```http
GET /api/check-phone/{pnumber}
GET /api/check-phone?pnumber={pnumber}
```

#### Parameters

| Name | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `pnumber` | path or query | yes | string | Phone number with 10 to 15 digits. Non-digit characters are removed before validation. |

#### Example Request

```bash
curl --request GET \
  --url 'https://scammercheck-api.p.rapidapi.com/api/check-phone/0612345678' \
  --header 'X-RapidAPI-Key: YOUR_RAPIDAPI_KEY' \
  --header 'X-RapidAPI-Host: scammercheck-api.p.rapidapi.com'
```

#### Example Response

```json
{
  "phone": "0612345678",
  "status": "UNKNOWN"
}
```

#### Validation Error

```json
{
  "error": "Invalid phone number format. Provide only digits, between 10 and 15 characters."
}
```

### Check Email Address

Checks an email address. The value is trimmed and lowercased before lookup.

```http
GET /api/check-email/{email}
GET /api/check-email?email={email}
```

#### Parameters

| Name | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `email` | path or query | yes | string | Email address to check. |

#### Example Request

```bash
curl --request GET \
  --url 'https://scammercheck-api.p.rapidapi.com/api/check-email/test@example.com' \
  --header 'X-RapidAPI-Key: YOUR_RAPIDAPI_KEY' \
  --header 'X-RapidAPI-Host: scammercheck-api.p.rapidapi.com'
```

#### Example Response

```json
{
  "email": "test@example.com",
  "status": "UNKNOWN"
}
```

#### Validation Error

```json
{
  "error": "Invalid email format."
}
```

### Check Website

Checks a website hostname. The value is lowercased, protocol is removed, `www.` is removed, and only the hostname is checked.

```http
GET /api/check-website/{website}
GET /api/check-website?website={website}
```

#### Parameters

| Name | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `website` | path or query | yes | string | Domain or URL to check, for example `example.com` or `https://example.com`. |

#### Example Request

```bash
curl --request GET \
  --url 'https://scammercheck-api.p.rapidapi.com/api/check-website/example.com' \
  --header 'X-RapidAPI-Key: YOUR_RAPIDAPI_KEY' \
  --header 'X-RapidAPI-Host: scammercheck-api.p.rapidapi.com'
```

#### Example Response

```json
{
  "website": "example.com",
  "status": "UNKNOWN"
}
```

#### Validation Error

```json
{
  "error": "Invalid website format."
}
```

### Check IBAN

Checks an IBAN. Spaces are removed and letters are uppercased before lookup.

```http
GET /api/check-iban/{iban}
GET /api/check-iban?iban={iban}
```

#### Parameters

| Name | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `iban` | path or query | yes | string | IBAN to check. Must start with a two-letter country code and contain 15 to 34 total alphanumeric characters. |

#### Example Request

```bash
curl --request GET \
  --url 'https://scammercheck-api.p.rapidapi.com/api/check-iban/NL00BANK0123456789' \
  --header 'X-RapidAPI-Key: YOUR_RAPIDAPI_KEY' \
  --header 'X-RapidAPI-Host: scammercheck-api.p.rapidapi.com'
```

#### Example Response

```json
{
  "iban": "NL00BANK0123456789",
  "status": "UNKNOWN"
}
```

#### Validation Error

```json
{
  "error": "Invalid IBAN format."
}
```

## Error Response Format

Errors are returned as JSON:

```json
{
  "error": "Error message."
}
```

If the upstream police endpoint cannot be reached, the API returns:

```json
{
  "status": "error",
  "error": "police endpoint is unreachable."
}
```

## Notes for RapidAPI Listing

Suggested short description:

```text
Check phone numbers, email addresses, websites, and IBANs against the Dutch police suspicious trading party check.
```

Suggested long description:

```text
Scammercheck provides a simple read-only API for checking whether a phone number, email address, website, or IBAN appears in the Dutch police suspicious trading party check. Responses are normalized to REPORTED, BONAFIDE, or UNKNOWN so applications can handle results consistently.
```

Suggested category:

```text
Security
```

Suggested tags:

```text
fraud, scam, phone, email, iban, website, police, security
```
