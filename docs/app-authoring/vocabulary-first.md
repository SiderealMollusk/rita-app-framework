# Vocabulary-First Rita App Design

Rita apps start by naming the domain. The names are not decoration; they become
the types, schemas, entities, events, policies, use cases, repositories, and
read models that enforce the app's boundaries.

## Process

1. Define the local vocabulary in the app repo.
2. Map each term to a Rita construct.
3. Write the smallest use case that moves one term through the system.
4. Add enforcement tests around the boundaries.
5. Promote only repeated, generic shapes back into Rita.

## Local First

Keep domain-specific terms local until multiple apps need the same invariant.

Examples:

- `TopicWindow`, `TranscriptSpan`, and `IdeaCase` belong in a meeting digest app.
- `Packet`, `Artifact`, `QualityGate`, and `Projection` may become shared flow
  app vocabulary if several flow-style apps need the same lifecycle.
- `OperationScope`, `PolicyToken`, and `StrictUseCase` belong in Rita because
  they govern all authored apps.

## Promotion Rule

Promote vocabulary upstream only when the concept stops being app language and
becomes framework language.

Use this test:

- one app uses a term: keep it local
- two apps use similar terms: compare their shape
- three apps need the same invariant: consider a shared pattern
- repeated enforcement is needed: consider a Rita primitive

## Mapping Terms

| Vocabulary kind | Rita construct |
| --- | --- |
| Durable state with identity | `StrictEntity` |
| Immutable descriptive state | `StrictValueObject` |
| State transition rule | `StrictPolicy` or `DecisionPolicy` |
| User or system action | `StrictUseCase` |
| External request boundary | `StrictPrimaryAdapter` |
| External system boundary | `StrictSecondaryAdapter` |
| Persistence boundary | `StrictRepository` through `UnitOfWork` |
| Published fact | domain event |
| Monitoring/read surface | projector/read model |

## Design Constraint

Do not let the first product over-shape the framework. The app teaches Rita, but
Rita should only absorb the parts that are reusable, enforceable, and named
without product-specific shorthand.

