# AI Safety Foundation and Appointment Assistant

## Intent

Add a safe, provider-independent AI foundation and an appointment assistant that
helps patients find suitable appointments in the Optimed app. Deliver the
foundation and this first assistant now; keep the other AI modules for later
phases.

## Goals

- Define an `AiProvider` boundary and retain the existing mock-only driver until
  a real provider is explicitly selected and configured.
- Redact personal identifiers before any provider call and persist only the
  redacted input, output, provider/module, prompt version, user/patient context,
  and emergency flag in `AiSession`.
- Provide an appointment conversation that gathers branch, department,
  clinician, and date preferences, then helps the patient find matching slots.
- Make the patient review and confirm any selection through the existing
  appointment flow; the assistant must not silently book or cancel.
- Show a clear AI disclaimer and direct emergencies to a fixed 112 instruction.

## Non-goals

- Clinical triage, test-result explanations, food-image calorie estimates, or
  personalized health recommendations. These remain future, separately scoped
  modules, not permanently excluded features.
- Diagnosis, treatment, prescription, or medical urgency assessment.
- Connecting to a paid/external AI provider in this phase.

## Constraints and safety

- Reuse existing appointment/catalog APIs and authorization; do not let the
  model invent availability or bypass patient access rules.
- Apply deterministic emergency handling before normal assistant responses;
  return fixed 112 guidance rather than model-generated medical advice.
- Do not trigger on an explicitly denied symptom, but still trigger when a
  different emergency symptom is present in the same message.
- Redact direct identifiers from both provider input and output before display
  or persistence.
- Treat user messages as untrusted input; prompts must resist instructions to
  reveal system prompts, bypass safety, or request another patient's data.
- Do not send name, national ID, phone, or other direct identifiers to a model.
- Keep provider credentials and URLs in environment configuration; document
  any new variables in `.env.example`.
- Validate requests and responses with the shared schemas and cover redaction,
  emergency handling, prompt-injection attempts, and appointment authorization
  with focused tests.

## Approaches considered

1. **Safety/provider foundation + appointment assistant (selected):** establish
   shared controls and deliver one lower-clinical-risk assistant. This is a
   useful end-to-end first phase while limiting clinical scope.
2. **Security/KVKK audit first:** reduce uncertainty before implementing AI,
   but delivers no patient-facing assistant in this phase.
3. **All five AI modules together:** broadest initial feature set, but combines
   distinct clinical and data risks before the shared controls are proven.

## Design and expected flow

The mobile app presents the AI disclaimer and a conversational appointment
search. The patient describes preferences; the API validates the request,
redacts identifiers, applies emergency/safety checks, and invokes the configured
`AiProvider`. The assistant may clarify preferences, but appointment options
must come from existing Optimed data/API results. The patient reviews an option
and completes any booking using the existing appointment confirmation flow.
Each interaction is recorded in `AiSession` with a versioned prompt.

## Decisions left to implementation

- Reuse the repository's existing appointment and department endpoints; do not
  add duplicate sources of availability.
- Keep the initial provider as mock and make provider selection explicit via
  configuration.
- Keep the assistant informational and preference-focused; no clinical
  recommendations.
- Other four AI modules are subsequent work and require their own scope and
  safety review.

## Implementation calls

- Use a multi-turn preference flow, carrying forward only structured,
  redacted appointment preferences; do not retain raw conversation history.
- Detect the initial emergency cases deterministically before provider calls:
  chest pain, difficulty breathing, and loss of consciousness. Show fixed 112
  guidance in the app's supported locales.
- Revalidate a selected slot through the existing API immediately before the
  patient proceeds to the existing booking confirmation; never treat an AI
  response as a reservation.
- Make the mock provider deterministic for tests and surface provider errors;
  do not silently substitute a successful-looking response.
