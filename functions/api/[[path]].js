const POLITIE_CHECK_URL =
  "https://www.politie.nl/bags/isVerdachteHandelspartij/v4/json.do";
const POLITIE_REFERRER =
  "https://www.politie.nl/aangifte-of-melding-doen/controleer-handelspartij.html";

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store"
    }
  });
}

function checkRapidApiRequest(headers, proxySecret, expectedHost) {
  if (process.env.NODE_ENV === "development") {
    return { ok: true };
  }
  

  const requestHost = headerValue(headers, "x-rapidapi-host");

  if (expectedHost && (!requestHost || !sameValue(requestHost, expectedHost))) {
    return {
      ok: false,
      message: "Request used an unexpected RapidAPI host."
    };
  }
  const requestSecret = headerValue(headers, "x-rapidapi-proxy-secret");

  if (!requestSecret || !sameValue(requestSecret, proxySecret)) {
    return {
      ok: false,
      message: "Request was not verified as RapidAPI proxy traffic."
    };
  }
  

  return { ok: true };
}

function normalizeIban(value) {
  return String(value || "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

function isValidPhoneShape(phone) {
  return /^\d{10,15}$/.test(phone);
}

function isValidIbanShape(iban) {
  return /^[A-Z]{2}[0-9A-Z]{13,32}$/.test(iban);
}

function normalizeEmail(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function isValidEmailShape(email) {
  return email.includes("@") && email.includes(".") && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizeWebsite(value) {
  const website = String(value || "")
    .trim()
    .toLowerCase();

  if (!website) {
    return "";
  }

  try {
    const url = new URL(website.includes("://") ? website : `https://${website}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return website.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  }
}

function isValidWebsiteShape(website) {
  return website.includes(".") && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(website);
}

function normalizePolitieStatus(data) {
  const status = String(data || "")
    .trim()
    .toUpperCase();

  return ["UNKNOWN", "REPORTED", "BONAFIDE"].includes(status) ? status : null;
}

async function checkPolitieSearchTerm(searchTerm) {
  const response = await fetch(POLITIE_CHECK_URL, {
    method: "GET",
    headers: {
      accept: "application/json, text/plain, */*",
      "accept-language": "nl-NL,nl;q=0.9,en-US;q=0.8,en;q=0.7",
      referer: POLITIE_REFERRER,
      zoekterm: searchTerm
    }
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return {
    ok: response.ok,
    status: response.status,
    data
  };
}

async function checkValue(type, value) {
  const result = await checkPolitieSearchTerm(value);
  const status = normalizePolitieStatus(result.data);

  if (!result.ok || !status) {
    return json({
      [type]: value,
      status: "UNKNOWN"
    });
  }

  return json({
    [type]: value,
    status
  });
}

export async function onRequestGet({ request, params, env }) {
  const validationError = checkRapidApiRequest(request.headers, env.RAPIDAPI_PROXY_SECRET, env.RAPIDAPI_HOST);

  if (validationError && !validationError.ok) {
    return json({ error: validationError.message }, 401);
  }

  const url = new URL(request.url);
  const path = Array.isArray(params.path) ? params.path : [];
  const route = path[0] || "";
  const pathValue = path.slice(1).join("/");

  try {
    if (route === "health") {
      const result = await checkPolitieSearchTerm("healthcheck");

      return json({
        status: "ok",
        politie: {
          reachable: true,
          status: result.status
        }
      });
    }

    if (route === "check-phone") {
      const phone = String(pathValue || url.searchParams.get("pnumber") || "")
        .trim()
        .replace(/\D/g, "");

      if (!phone) {
        return json({ error: "Missing phone number. Use /api/check-phone/0612345678" }, 400);
      }

      if (!isValidPhoneShape(phone)) {
        return json({
          error: "Invalid phone number format. Provide only digits, between 10 and 15 characters."
        }, 400);
      }

      return checkValue("phone", phone);
    }

    if (route === "check-email") {
      const email = normalizeEmail(pathValue || url.searchParams.get("email"));

      if (!email) {
        return json({
          error: "Missing email. Use /api/check-email/test@example.com or /api/check-email?email=test@example.com"
        }, 400);
      }

      if (!isValidEmailShape(email)) {
        return json({ error: "Invalid email format." }, 400);
      }

      return checkValue("email", email);
    }

    if (route === "check-website") {
      const website = normalizeWebsite(pathValue || url.searchParams.get("website"));

      if (!website) {
        return json({
          error: "Missing website. Use /api/check-website/example.com or /api/check-website?website=https://example.com"
        }, 400);
      }

      if (!isValidWebsiteShape(website)) {
        return json({ error: "Invalid website format." }, 400);
      }

      return checkValue("website", website);
    }

    if (route === "check-iban") {
      const iban = normalizeIban(pathValue || url.searchParams.get("iban"));

      if (!iban) {
        return json({
          error: "Missing iban. Use /api/check-iban/NL00BANK0123456789 or /api/check-iban?iban=NL00BANK0123456789"
        }, 400);
      }

      if (!isValidIbanShape(iban)) {
        return json({ error: "Invalid IBAN format." }, 400);
      }

      return checkValue("iban", iban);
    }

    return json({ error: "Not found." }, 404);
  } catch (error) {
    return json({
      status: "error",
      error: "Politie endpoint is unreachable."
    }, 503);
  }
}

export function onRequest() {
  return json({ error: "Method not allowed." }, 405);
}
