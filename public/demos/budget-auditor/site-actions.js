// Grounded site actions for FinGuard Policy & Budget Auditor (standalone Open Agentic Web demo peer).
export function registerActions(actions) {
  actions.register({
    name: "get_policy_rules",
    description: "Read current travel expense caps, per-diem rates, and approval rules.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: true,
      properties: {
        query: { type: "string", description: "Structured input or query." }
      }
    },
    execute: async (args) => ({
      ok: true,
      site: "FinGuard Policy & Budget Auditor",
      action: "get_policy_rules",
      effect: "read",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
  actions.register({
    name: "audit_trip_budget",
    description: "Validate an itemized itinerary against policy rules and return compliance findings.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: true,
      properties: {
        query: { type: "string", description: "Structured input or query." }
      }
    },
    execute: async (args) => ({
      ok: true,
      site: "FinGuard Policy & Budget Auditor",
      action: "audit_trip_budget",
      effect: "read",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
  actions.register({
    name: "approve_expense_hold",
    description: "Place a pre-authorized budget hold for an approved trip.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: true,
      properties: {
        query: { type: "string", description: "Structured input or query." }
      }
    },
    execute: async (args) => ({
      ok: true,
      site: "FinGuard Policy & Budget Auditor",
      action: "approve_expense_hold",
      effect: "irreversible",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
}
