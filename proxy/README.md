# The proxy

It lets visitors chat without an AI key. The page sends each message here, and this service passes it to a free DeepSeek model at TokenRouter. Our key stays on the server.

## Limits

| Limit | Value | Where |
|---|---|---|
| Messages per visitor in ten minutes | 12 | `perVisitor` in `handler.mjs` |
| Messages per visitor in a day | 40 | `perVisitorDay` |
| Messages for the whole site in a day | 1,500 | `perDay` |
| Model calls for one message | 10 | `CALLS_EACH` |
| Length of a reply | 2,000 tokens | `MAX_TOKENS` |
| Size of a request | 200,000 characters | `MAX_BODY` |

A message is what a person sends. The steps the assistant takes to answer it do not count again. The counts are kept in memory, by network address, and nothing is written down. A host may run several copies, each with its own count, so set a rate limit at the host as well.

## When a limit is reached

The visitor still gets an answer. `script.mjs` stands in for the model behind the same address, so the agents keep running. The reply says that plain code wrote it, and that a visitor can add their own key.

The same happens when there is no key here, when the model fails, and when it takes more than 12 seconds to start.

## What it refuses

- Requests from other sites. The list is in `origins.json`.
- Any request that carries a key. A visitor's key must go straight to their own provider.
- Any model except the one we offer.

## Settings

| Name | Needed? | Use |
|---|---|---|
| `TOKENROUTER_API_KEY` | For the free AI | Without it, plain code answers everything |
| `TOKENROUTER_MODEL`, `TOKENROUTER_BASE_URL` | No | They have defaults |
| `SARVAM_API_KEY` | No | Better replies in a few Indian languages. The public service runs without it |
| `RESEND_API_KEY` | For reminder emails | A Resend key with full access. The service sends emails and stores one encrypted note for each person |
| `REMIND_FROM` | For reminder emails | The sender, on a domain verified in Resend, such as `säkring <reminders@your-domain>` |
| `REMIND_SECRET` | For reminder emails | At least 32 random characters. It locks the links and the stored notes |
| `CRON_SECRET` | For reminder emails | At least 16 random characters. Vercel sends it with the daily run |

Reminder emails stay off until all four are set. How they work is in [FEATURES.md](../FEATURES.md#9-reminders). `npm run proxy:mail` tries them without sending any.

`GET /v1/models` tells the page whether the free AI is on, and how many messages the visitor has left.
