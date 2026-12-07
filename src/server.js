import express from "express";

const app = express();
const port = process.env.PORT || 3000;

const police_CHECK_URL =
  "https://www.police.nl/bags/isVerdachteHandelspartij/v4/json.do";
const police_REFERRER =
  "https://www.police.nl/aangifte-of-melding-doen/controleer-handelspartij.html";

app.use(express.json());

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

app.use("/api", (req, res, next) => {
  const validationError = checkRapidApiRequest(req.headers, env.RAPIDAPI_PROXY_SECRET, env.RAPIDAPI_HOST);

  if (validationError && !validationError.ok) {
    return json({ error: validationError.message }, 401);
  }

  return next();
});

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

function normalizepoliceStatus(data) {
  const status = String(data || "")
    .trim()
    .toUpperCase();
  return ["UNKNOWN", "REPORTED", "BONAFIDE"].includes(status) ? status : null;
}

async function checkpoliceSearchTerm(searchTerm) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(police_CHECK_URL, {
      method: "GET",
      headers: {
        accept: "application/json, text/plain, */*",
        "accept-language": "nl-NL,nl;q=0.9,en-US;q=0.8,en;q=0.7",
        referer: police_REFERRER,
        zoekterm: searchTerm
      },
      signal: controller.signal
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
  } finally {
    clearTimeout(timeout);
  }
}
app.get("/api/health", async (req, res) => {
  try {
    const result = await checkpoliceSearchTerm("healthcheck");

    return res.status(200).json({
      status: "ok",
      police: {
        reachable: true,
        status: result.status
      }
    });
  } catch (error) {
    const isTimeout = error.name === "AbortError";

    return res.status(isTimeout ? 504 : 503).json({
      status: "error",
      police: {
        reachable: false
      },
      error: isTimeout ? "police check timed out." : "police endpoint is unreachable."
    });
  }
});

app.get("/api/check-phone/:pnumber?", async (req, res) => {
  console.log(`Received request to check phone number with params: ${JSON.stringify(req.params)}, query: ${JSON.stringify(req.query)}`);
  const phone = String(req.params.pnumber || req.query.pnumber || "").trim().replace(/\D/g, "");

if (!isValidPhoneShape(phone)) {
  return res.status(400).json({
    error: "Invalid phone number format. Provide only digits, between 10 and 15 characters."
  });
}

if (!phone) {
  return res.status(400).json({
    error: "Missing phone number. Use /api/check-phone/0612345678"
  });
}

try {
  const result = await checkpoliceSearchTerm(phone);
  const status = normalizepoliceStatus(result.data);

  console.log(`Checked phone ${phone}: police response status ${result.status}, normalized status ${status}`);
  if(!result.ok || !status) {
    return res.status(200).json({
      phone,
      status: "UNKNOWN"
    });
  }
  return res.status(200).json({
    phone,
    status: status
  });
}
  catch (error) {
    const isTimeout = error.name === "AbortError";

    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout
        ? "police check timed out."
        : "Failed to check phone number with police endpoint."
    });
  }

});

app.get("/api/check-email/:email?", async (req, res) => {
  const email = normalizeEmail(req.params.email || req.query.email);

  if (!email) {
    return res.status(400).json({
      error: "Missing email. Use /api/check-email/test@example.com or /api/check-email?email=test@example.com"
    });
  }

  if (!isValidEmailShape(email)) {
    return res.status(400).json({
      error: "Invalid email format."
    });
  }

  try {
    const result = await checkpoliceSearchTerm(email);
    const status = normalizepoliceStatus(result.data);

    console.log(`Checked email ${email}: police response status ${result.status}, normalized status ${status}`);
    if (!result.ok || !status) {
      return res.status(200).json({
        email,
        status: "UNKNOWN"
      });
    }

    return res.status(200).json({
      email,
      status
    });
  } catch (error) {
    const isTimeout = error.name === "AbortError";

    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout
        ? "police check timed out."
        : "Failed to check email with police endpoint."
    });
  }
});

app.get("/api/check-website/:website?", async (req, res) => {
  const website = normalizeWebsite(req.params.website || req.query.website);

  if (!website) {
    return res.status(400).json({
      error: "Missing website. Use /api/check-website/example.com or /api/check-website?website=https://example.com"
    });
  }

  if (!isValidWebsiteShape(website)) {
    return res.status(400).json({
      error: "Invalid website format."
    });
  }

  try {
    const result = await checkpoliceSearchTerm(website);
    const status = normalizepoliceStatus(result.data);

    console.log(`Checked website ${website}: police response status ${result.status}, normalized status ${status}`);
    if (!result.ok || !status) {
      return res.status(200).json({
        website,
        status: "UNKNOWN"
      });
    }

    return res.status(200).json({
      website,
      status
    });
  } catch (error) {
    const isTimeout = error.name === "AbortError";

    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout
        ? "police check timed out."
        : "Failed to check website with police endpoint."
    });
  }
});
app.get("/", async (req, res) => {
  return res.status(200).json({
    message: "Welcome to the Dutch Scammers database lookup API. Use /api/check-phone, /api/check-email, /api/check-website, or /api/check-iban endpoints to check for reported scammers."
  });
});
app.get("/api/check-iban/:iban?", async (req, res) => {
  const iban = normalizeIban(req.params.iban || req.query.iban);

  if (!iban) {
    return res.status(400).json({
      error: "Missing iban. Use /api/check-iban/NL00BANK0123456789 or /api/check-iban?iban=NL00BANK0123456789"
    });
  }

  if (!isValidIbanShape(iban)) {
    return res.status(400).json({
      error: "Invalid IBAN format."
    });
  }

  try {
    const result = await checkpoliceSearchTerm(iban);
    const status = normalizepoliceStatus(result.data);

    console.log(`Checked IBAN ${iban}: police response status ${result.status}, normalized status ${status}`);
    if(!result.ok || !status) {
      return res.status(200).json({
        iban,
        status: "UNKNOWN"
      });
    }
    return res.status(200).json({
      iban,
      status: status
    });


    
  } catch (error) {
    const isTimeout = error.name === "AbortError";

    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout
        ? "police check timed out."
        : "Failed to check IBAN with police endpoint."
    });
  }
});

app.listen(port, () => {
  console.log(`Dutch Scammers database lookup API listening on http://localhost:${port}`);
});
