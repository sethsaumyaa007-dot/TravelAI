# Autonomous travel agent

TravelAI should stay useful from the first trip brief through the journey. The original planning roadmap in the README remains the foundation. This extension adds runtime monitoring, safe replanning, authorized transactions, and an expense record.

## Architecture and delivery

| Milestone | Behavior and acceptance criteria |
| --- | --- |
| Phase 2 onward · Source data | Store provider references, timestamps, and provenance for destinations and places. Treat stale hours, unpublished availability, and missing information as unknown. Add weather and disruption adapters only when their data can be used and attributed. |
| Phase 3 · Persistent travel memory | Store preferences and dislikes, dietary and accessibility needs, past trips and feedback, budget patterns, preferred carriers and accommodation, and important trip constraints. Make memory available across sessions with user controls to view, edit, and delete it. Associate reservations with the trip and enforce account ownership. |
| Phases 4–6 · Replanning and financial impact | When rain, storms, heat, poor visibility, closures, or delays affect a plan, retrieve suitable indoor or outdoor substitutes and consider moving activities between days. Protect confirmed reservations and respect cancellation terms. Recheck opening hours, route and travel time, expenses, and accessibility. Present the difference, why it matters, and the estimated cost impact. Let the traveler accept, reject, or edit significant changes. |
| Phases 7–8 · Background monitoring | Run durable jobs independently of the UI. Check relevant forecasts and severe-weather alerts, supported flight and train status, transport delays and cancellations, changes to hotel or activity availability, attractions and hours, advisories, local disruptions, bookings, and payment deadlines. Track job retries and timestamps. Deduplicate events and alerts. Start with in-app notifications and use channel adapters for email, push, and messaging. |
| Phase 9 · Booking integrations | Add legitimate provider adapters according to actual API coverage for flights, trains, buses, hotels and alternative accommodation, tours, activities, local transport and rentals, and restaurants. Compare total price, availability, suitability, and cancellation conditions. Refresh quotes before confirmation. Scope each approval to the quoted action and record provider confirmation before displaying a booking as confirmed. |
| Phase 9 · Payment and expense records | Evaluate Stripe, Razorpay, or another gateway per market and provider support. Use hosted checkout or tokenized methods. Confirm the final amount and currency with the user, then reconcile signed callbacks with provider status. Record pending, failed, completed, duplicate, and refunded transactions. Track deposits, balances, deadlines, expense categories, spending versus budget, and exchange rates where applicable. |

## Decisions and authorization

### Accommodation workflow

The dashboard can shortlist mapped accommodations against trip geography and traveler preferences. The reservation flow requires an authorized inventory provider. Fetch availability for the actual check-in, check-out, occupancy, and room requirements. Show the supplier's total, currency, taxes, cancellation conditions, payment schedule, and quote expiry before asking for approval. Refresh an expired offer. Submit an approved order at most once per idempotency key, use the provider's authorized payment flow, and reconcile uncertain results before retrying. Mark the booking confirmed only when the supplier returns an order identifier and confirmation. Booking.com Demand API is one candidate and requires Managed Affiliate Partner onboarding and the appropriate privileges. [Provider prerequisites](https://developers.booking.com/demand/docs/getting-started/prerequisites) · [Preview and create orders](https://developers.booking.com/demand/docs/orders-api/order-preview-create)

The orchestrator processes a source event against the current trip version. Its decision records the change, affected plans and reservations, urgency, alternatives, fit with preferences, financial impact, and required approvals. Apply recalculations to a proposed version with a readable change summary. Audit the inputs, action, authorization, and outcome. A model suggestion cannot grant authorization or bypass workflow validation.

- **Automatic** retrieval, monitoring, recalculation, route optimization, alerts, and recommendations within the user's settings.
- **Approval required** before reservation changes, paid or non-refundable bookings, purchases, payment initiation, cancellations, or refunds. Allow configurable permissions and spending limits. Spending limits constrain an action and payment still requires explicit confirmation of the final amount and transaction. Enforce these rules in server-side execution code.
- **Restricted** access to sensitive credentials and execution through unauthorized integrations. Keep API secrets in runtime configuration. TravelAI must never store raw card numbers, CVVs, passwords supplied to third parties, or banking credentials.

Use idempotency keys for external writes, persist transaction and booking states, and reconcile uncertain outcomes before attempting again. If a provider fails, preserve the active itinerary, confirmed reservations, and user data. Surface what could be verified, use a legitimate fallback if available, and provide a manual path. Live monitoring, availability, prices, bookings, and payments require genuine provider data.
