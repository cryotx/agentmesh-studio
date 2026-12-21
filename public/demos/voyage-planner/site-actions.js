// Grounded site actions for VoyageGrid Trip Planner (standalone Open Agentic Web demo peer).
export function registerActions(actions) {
  actions.register({
    name: "search_destinations",
    description: "Search curated conference destinations, flight estimates, and partner hotels.",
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
      site: "VoyageGrid Trip Planner",
      action: "search_destinations",
      effect: "read",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
  actions.register({
    name: "draft_itinerary",
    description: "Build a structured day-by-day travel itinerary with itemized USD costs.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: true,
      properties: {
        query: { type: "string", description: "Structured input or query." }
      }
    },
    execute: async (args) => ({
      ok: true,
      site: "VoyageGrid Trip Planner",
      action: "draft_itinerary",
      effect: "write",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
  actions.register({
    name: "confirm_itinerary",
    description: "Lock in the drafted travel itinerary and issue a booking reference.",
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
      site: "VoyageGrid Trip Planner",
      action: "confirm_itinerary",
      effect: "irreversible",
      input: args || {},
      timestamp: new Date().toISOString()
    })
  });
}
