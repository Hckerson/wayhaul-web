export const MOCK_SERVICE = {
    latePickupEvery: 9,
    lateDeliveryEvery: 7,
    untrackedEvery: 6,
    coverageHours: [2, 5, 11, 3, 7, 4, 16],
    roadFactor: 1.2,
    periodDays: { week: 7, "30d": 30, quarter: 90 },
} as const;
