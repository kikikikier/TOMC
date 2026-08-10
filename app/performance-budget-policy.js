const STANDARD_BUDGETS = Object.freeze({
  heavySnapAvgMs: 1.5,
  heavyDragPreviewMs: 32,
  heavyCommitUpdateMs: 32,
  sourceEditAvgMs: 2,
  sourceEditP95Ms: 8,
  sourceEditMaxMs: 30,
});

const STRICT_BUDGETS = Object.freeze({
  heavySnapAvgMs: 0.25,
  heavyDragPreviewMs: 16.7,
  heavyCommitUpdateMs: 16.7,
  sourceEditAvgMs: 0.5,
  sourceEditP95Ms: 1.5,
  sourceEditMaxMs: 8,
});

const HOT_PATH_BUDGET_KEYS = Object.freeze([
  "heavySnapAvgMs",
  "heavyDragPreviewMs",
  "heavyCommitUpdateMs",
]);

const USER_READINESS_BUDGET_KEYS = Object.freeze([
  "sourceEditAvgMs",
  "sourceEditP95Ms",
  "sourceEditMaxMs",
  ...HOT_PATH_BUDGET_KEYS,
]);

function budgetProfile(options = {}) {
  const strict = options.strict === true;
  return {
    strict,
    budgets: { ...(strict ? STRICT_BUDGETS : STANDARD_BUDGETS) },
  };
}

function assertWithinBudget(key, value, budgets) {
  const budget = Number((budgets || {})[key]);
  if (!Number.isFinite(budget)) {
    throw new Error(`${key} should have a configured performance budget`);
  }
  if (!Number.isFinite(value)) {
    throw new Error(`${key} should be a finite number`);
  }
  if (value > budget) {
    throw new Error(`${key} ${value}ms exceeded budget ${budget}ms`);
  }
}

function hotPathBudgetKeys() {
  return [...HOT_PATH_BUDGET_KEYS];
}

function userReadinessBudgetKeys() {
  return [...USER_READINESS_BUDGET_KEYS];
}

module.exports = {
  STANDARD_BUDGETS,
  STRICT_BUDGETS,
  budgetProfile,
  assertWithinBudget,
  hotPathBudgetKeys,
  userReadinessBudgetKeys,
};
