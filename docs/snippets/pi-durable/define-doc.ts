export const PlanDoc = defineDoc<PlanState>({
  kind: "app.plan",
  version: 2,
  scope: "conversation",    // "session" | "conversation" | "task"
  history: "rewindable",    // "latest" | "rewindable" (conversation docs only)
  fork: "asOf",             // "asOf" | "current" | "initial"
  initial: () => ({ steps: [] }),
  migrate: (old, fromVersion) => ({ ...old, steps: old.steps ?? [] }),
  // REQUIRED in v1.11.0: controls Base vs Delta compaction!
  checkpointWhen: (_value, _ops, { deltasSinceBase }) => deltasSinceBase >= 50,
});
