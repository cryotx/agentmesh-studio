// Grounded site actions for ChronoSync Schedule Coordinator (standalone Open Agentic Web demo peer).
export function registerActions(actions) {
  actions.register({
    name: "check_availability",
    description: "Inspect calendar slots for meetings, deadlines, and travel conflicts.",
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
      site: "ChronoSync Schedule Coordinator",
      action: "check_availability",
      effect: "read",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
  actions.register({
    name: "find_optimal_window",
    description: "Recommend the lowest-conflict multi-day travel window.",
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
      site: "ChronoSync Schedule Coordinator",
      action: "find_optimal_window",
      effect: "read",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
  actions.register({
    name: "reserve_calendar_block",
    description: "Hold a confirmed out-of-office travel block on the calendar.",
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
      site: "ChronoSync Schedule Coordinator",
      action: "reserve_calendar_block",
      effect: "irreversible",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
}
