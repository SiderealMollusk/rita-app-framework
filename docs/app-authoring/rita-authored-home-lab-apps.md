# Rita-Authored Home-Lab Apps

Rita can author apps that satisfy the home-lab app contract, but Rita should not
depend on home-lab internals.

The home lab deploys and validates apps through `WorkloadApp v1alpha1`. Rita
helps authored apps naturally satisfy that contract by making important
behavior structured, traceable, and testable.

## Mapping

| Home-lab expectation | Rita support |
| --- | --- |
| request IDs and traceability | `OperationScope`, `Tracer`, `Logger` |
| schema validation | `StrictUseCase` request/response schemas |
| audit events | policy-mediated evolution and domain events |
| consistent boundary handling | strict primary and secondary adapters |
| write safety | `UnitOfWork` through `OperationScope` |
| structured logs | Rita logger entries with trace metadata |
| clear operations boundaries | vocabulary-first contexts and use cases |

## Contract Boundary

Rita does not own:

- Kubernetes manifests
- Argo CD application resources
- Vault paths
- ingress route generation
- backup scheduling
- restore-drill execution
- Plane or AFFiNE publishing policy

The app repo or home-lab repo owns those. Rita-authored apps should expose the
health, logs, schemas, and audit behavior that make the `WorkloadApp` contract
honest.

## Draft-To-Live Flow

1. Build the Rita app locally with in-memory adapters.
2. Add durable adapters and health endpoints.
3. Scaffold a draft `WorkloadApp`.
4. Validate the draft with the home-lab workload-app integrity check.
5. Promote only when route, data, backup, restore, observability, and
   maintenance intent are explicit.

