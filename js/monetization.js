const plan = (id, price, durationDays) => Object.freeze({ id, labelKey: `plan.${id}`, price, durationDays });

export const MONETIZATION_CONFIG = Object.freeze({
  enabled: false,
  currency: "IDR",
  perSavePrice: 100,
  plans: Object.freeze([
    plan("single_save", 100, 0),
    plan("daily", 2000, 1),
    plan("weekly", 7000, 7),
    plan("monthly", 19000, 30)
  ])
});

export function canSaveFree() {
  return true; // gratis 100%: export tidak pernah diblokir
}

export function getPricingPlans() {
  return MONETIZATION_CONFIG.plans.map((p) => ({ ...p }));
}

export function requestCheckoutHook(planId) {
  const found = getPricingPlans().find((p) => p.id === planId) || null;
  return Promise.resolve({ ok: true, mode: "free-preview", plan: found });
}
