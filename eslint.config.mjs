import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
// import globals from "globals"; // If we needed browser/node globals

export default tseslint.config(
    eslint.configs.recommended,
    ...tseslint.configs.recommended,
    {
        ignores: [
            "dist/**",
            "node_modules/**",
            "coverage/**",
            "downloads/**",
            "logs/**",
            "src/demos/**",
            "src/extras/**",
            "jest.config.js"
        ],
    },
    {
        rules: {
            "@typescript-eslint/no-explicit-any": "warn",
            "@typescript-eslint/no-empty-object-type": ["error", { allowInterfaces: "always" }],

            "@typescript-eslint/no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }],

            // Enforce Clock Usage
            "no-restricted-syntax": [
                "error",
                {
                    "selector": "NewExpression[callee.name='Date']",
                    "message": "Do not use 'new Date()'. Use 'RitaClock.now()' instead to ensure testability."
                },
                {
                    "selector": "CallExpression[callee.object.name='Date'][callee.property.name='now']",
                    "message": "Do not use 'Date.now()'. Use 'RitaClock.timestamp()' instead or 'RitaClock.now().getTime()'."
                },
                {
                    "selector": "NewExpression[callee.name=/^Strict(Entity|UseCase|Repository|UnitOfWork)/]",
                    "message": "Do not use 'new Strict...()'. Use the static '.create()' factory method or the UnitOfWorkFactory to ensure safety."
                }
            ],

            // Architectural Boundaries
            "no-restricted-imports": [
                "error",
                {
                    "paths": [
                        {
                            "name": "src/core/persistence/CommitScope",
                            "importNames": ["CommitScope"],
                            "message": "Do not import CommitScope directly. Use the CommitScope type definition if needed, but implementation details are restricted."
                        }
                    ]
                }
            ]
        }
    },
    // --- Overrides via Flat Config (just another object in the array) ---
    {
        // Policies should be PURE LOGIC.
        files: ["src/core/DecisionPolicy.ts", "src/**/policies/*.ts"],
        rules: {
            "no-restricted-imports": ["error", {
                "patterns": [{
                    "group": ["**/persistence/*", "**/BaseSecondaryAdapter"],
                    "message": "Policies must be pure. Do not import persistence or gateways."
                }]
            }]
        }
    },
    {
        // Queries should NOT write.
        files: ["src/core/cqrs/BaseQuery.ts", "src/**/queries/*.ts"],
        rules: {
            "no-restricted-imports": ["error", {
                "patterns": [{
                    "group": ["**/persistence/CommitScope"],
                    "message": "Queries cannot write. Do not import CommitScope."
                }]
            }]
        }
    },
    {
        // Clock is allowed to use Date
        files: [
            "src/core/domain/RitaClock.ts",
            "src/core/domain/SimulatedClock.ts"
        ],
        rules: {
            "no-restricted-syntax": "off"
        }
    },
    {
        // Tests intentionally exercise invalid paths and use plain dates as
        // fixtures. Keep production rules focused on framework source.
        files: ["src/**/*.test.ts", "src/**/*.spec.ts"],
        rules: {
            "no-restricted-syntax": "off",
            "@typescript-eslint/ban-ts-comment": "off",
            "@typescript-eslint/no-explicit-any": "off"
        }
    },
    {
        // Framework Base Classes need 'any' for generic defaulting
        files: [
            "src/core/execution/BaseUseCase.ts",
            "src/core/execution/BaseComponent.ts",
            "src/core/adapters/BaseSecondaryAdapter.ts",
            "src/core/telemetry/Logger.ts",
            "src/core/domain/DecisionPolicy.ts",
            "src/core/hexagon/HexagonSpec.ts",
            "src/patterns/strict/**/*.ts"
        ],
        rules: {
            "@typescript-eslint/no-explicit-any": "off"
        }
    }

);
