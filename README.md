
# Dutch scam database loopup

Search by phone number, email, website or bank account to see if this a known scammer in the dutch police database.

# Nederlands oplichting databank lookup

Zoek met telefoon nummer, email, website of rekening nummer om te checken of deze bekend is in de databank van de politie nederland




## API Reference


```http
  GET /api/check-phone/:pnumber?
```

| Parameter | Type     | Description                | Note |
| :-------- | :------- | :------------------------- |:-----|
| `phone` | `number` | **Required**. phone number | Returns unknown if they are not found

```http
  GET /api/check-email/:email?
```

| Parameter | Type     | Description                | Note |
| :-------- | :------- | :------------------------- |:-----|
| `email` | `string` | **Required**. email| Returns unknown if they are not found

```http
  GET /api/check-website/:website?
```

| Parameter | Type     | Description                | Note |
| :-------- | :------- | :------------------------- |:-----|
| `website` | `string` | **Required**. website| Returns unknown if they are not found

```http
  GET /api/check-iban/:iban?
```

| Parameter | Type     | Description                | Note |
| :-------- | :------- | :------------------------- |:-----|
| `iban` | `string` | **Required**. iban| Returns unknown if they are not found

```http
  GET /api/health
```
returns if the endpoint is live



