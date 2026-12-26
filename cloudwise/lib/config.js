// Every system parameter and price lives here (problem statement, page 1).
export const PARAMS = {
  targetUtilisation: 0.7,
  minInstances: 1,
  scaleUpDelayHours: 1, // a new instance serves from the next hour (the simulator models exactly 1)
  daysPerMonth: 30,
};

export const RATES = {
  iaas: {
    small: { label: 'VM Small', price: 4, capacity: 100 },
    medium: { label: 'VM Medium', price: 8, capacity: 200 },
    large: { label: 'VM Large', price: 16, capacity: 400 },
  },
  reservedDiscount: 0.4,
  paas: { price: 6, capacity: 150, maxStepPerHour: 1 },
  saasPerUser: 150,
  onPrem: { capex: 240000, months: 36, upkeep: 3000, capacity: 400 },
  storagePerGb: 2,
  transferPerGb: 5,
};

// Our own choices where the brief does not say. Explained in the README.
export const ASSUMPTIONS = {
  saasPaysStorageAndTransfer: true,
  onPremPaysStorageAndTransfer: false,
  paasPremiumAllowed: 1.25, // accept PaaS if it costs at most 25% more than IaaS
  peakyRatio: 2, // peak / average at or above this counts as bursty
};
