/**
 * Authority tokens that grant access to privileged operations.
 * Capabilities are designed to be unforgeable.
 */
export abstract class Capability {
    /**
     * Marker to ensure that even structurally identical classes
     * are treated as distinct capability types.
     */
    protected readonly _capabilityKind: string;

    constructor() {
        this._capabilityKind = this.constructor.name;
    }
}

type CapabilityType<T extends Capability> = {
    readonly prototype: T;
    readonly name: string;
    isAuthorized?: (cap: unknown) => cap is T;
};

/**
 * A container for unforgeable authority tokens.
 */
export class CapabilityBag {
    private readonly capabilities = new Set<Capability>();

    constructor(capabilities: Capability[] = []) {
        capabilities.forEach(cap => this.capabilities.add(cap));
    }

    /**
     * Checks if the bag contains a capability of the given type.
     */
    public has<T extends Capability>(type: CapabilityType<T>): boolean {
        for (const cap of this.capabilities) {
            if (Object.prototype.isPrototypeOf.call(type.prototype, cap)) {
                if (type.isAuthorized && !type.isAuthorized(cap)) continue;
                return true;
            }
        }
        return false;
    }

    /**
     * Returns the capability of the given type, or throws if missing.
     */
    public require<T extends Capability>(type: CapabilityType<T>): T {
        for (const cap of this.capabilities) {
            if (Object.prototype.isPrototypeOf.call(type.prototype, cap)) {
                if (type.isAuthorized && !type.isAuthorized(cap)) continue;
                return cap as T;
            }
        }
        throw new Error(`Missing required capability: ${type.name}`);
    }
}
