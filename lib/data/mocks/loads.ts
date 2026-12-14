import { MOCK_LOAD_HISTORY } from "@/lib/data/mocks/load-history";
import { MOCK_POSTED_LOADS } from "@/lib/data/mocks/posted-loads";
import type { MockLoadSpec } from "@/lib/types";

export const MOCK_FREIGHT = {
    windowHours: 2,
    fuelShare: 0.18,
    quickPayShare: 0.02,
    reportEveryMinutes: 5,
    progressCap: 0.97,
    scanSeconds: 8,
    uploadHost: "/api/mock-storage",
    tonuCents: 25000,
} as const;

const ridgeway = { carrier: "ridgeway", driver: "usr_driver" } as const;
const northline = { shipper: "northline" } as const;

const CURRENT_LOADS: readonly MockLoadSpec[] = [
    {
        ...northline, ...ridgeway, driver: "usr_driver_dee", truck: "veh_101", id: "HL-7K2M9QXA", status: "InTransit", equipment: "dry-van", commodity: "Packaged beverages", weightLb: 41200, pallets: 22, poNumber: "PO-88213", bolNumber: "BOL-55120", priceCents: 241000, payCents: 205000, ageHours: 52,
        stops: [
            { facility: "chi", type: "pickup", opensIn: -10, arrived: 10.2, departed: 9, reference: "PU-44817", instructions: "Check in at gate 3 with the PO number. Live load, about two hours." },
            { facility: "dal", type: "delivery", opensIn: 10, reference: "DEL-90213", instructions: "Receiving closes at 15:00. Call ahead if arriving after 14:00." },
        ],
        track: { mph: 52, source: "eld", confidence: "high" },
    },
    {
        ...northline, ...ridgeway, driver: "usr_driver_marco", truck: "veh_105", id: "HL-3RW8TNPE", status: "InTransit", equipment: "reefer", commodity: "Fresh produce", weightLb: 38600, pallets: 20, tempF: [34, 38], poNumber: "PO-88240", priceCents: 128000, payCents: 109000, ageHours: 30,
        stops: [{ facility: "lax", type: "pickup", opensIn: -5, arrived: 5.1, departed: 4 }, { facility: "phx", type: "delivery", opensIn: 2 }],
        track: { mph: 55, silentMinutes: 72, source: "driverApp", confidence: "medium" },
    },
    {
        ...northline, carrier: "blueMesa", id: "HL-9DQ4ZB2M", status: "InTransit", equipment: "dry-van", commodity: "Home goods", weightLb: 33400, pallets: 18, poNumber: "PO-88251", priceCents: 176000, payCents: 151000, pendingCents: 7500, ageHours: 40,
        stops: [{ facility: "atl", type: "pickup", opensIn: -8, arrived: 8, departed: 7 }, { facility: "mia", type: "delivery", opensIn: 4 }],
        track: { mph: 50, silentMinutes: 110, source: "eld", confidence: "low" },
    },
    {
        ...northline, ...ridgeway, truck: "veh_103", id: "HL-5HJ2KX8C", status: "AtPickup", equipment: "flatbed", commodity: "Structural steel", weightLb: 44800, poNumber: "PO-88262", priceCents: 162000, payCents: 139000, ageHours: 26,
        stops: [{ facility: "den", type: "pickup", opensIn: -0.5, arrived: 0.4 }, { facility: "slc", type: "delivery", opensIn: 13 }],
        track: { mph: 50, source: "eld", confidence: "high" },
    },
    {
        ...northline, ...ridgeway, driver: "usr_driver_luis", truck: "veh_102", id: "HL-2PV7MW4R", status: "AtDelivery", equipment: "dry-van", commodity: "Canned goods", weightLb: 39900, pallets: 21, bolNumber: "BOL-55188", priceCents: 96000, payCents: 82000, ageHours: 34,
        stops: [{ facility: "hou", type: "pickup", opensIn: -8.5, arrived: 8.4, departed: 7.5 }, { facility: "nol", type: "delivery", opensIn: -1, arrived: 0.6 }],
        track: { mph: 50, source: "eld", confidence: "high" },
    },
    {
        ...northline, ...ridgeway, truck: "veh_106", id: "HL-8TB3QF6N", status: "Dispatched", equipment: "dry-van", commodity: "Paper products", weightLb: 28700, pallets: 24, poNumber: "PO-88277", priceCents: 198000, payCents: 168000, ageHours: 20,
        stops: [
            { facility: "dal", type: "pickup", opensIn: 14, reference: "PU-45102", instructions: "Drop trailer accepted. Seal number goes on the BOL." },
            { facility: "atl", type: "delivery", opensIn: 32, reference: "DEL-90388" },
        ],
    },
    {
        ...northline, ...ridgeway, driver: "usr_driver_kim", truck: "veh_104", id: "HL-4MC9RD7K", status: "InTransit", equipment: "dry-van", commodity: "Retail apparel", weightLb: 22100, pallets: 16, poNumber: "PO-88280", priceCents: 142000, payCents: 121000, ageHours: 36,
        stops: [
            { facility: "chi", type: "pickup", opensIn: -9.5, arrived: 9.6, departed: 9 },
            { facility: "ind", type: "delivery", opensIn: -5, arrived: 5, departed: 4 },
            { facility: "det", type: "delivery", opensIn: 2 },
        ],
        track: { mph: 50, source: "eld", confidence: "medium" },
    },
    {
        ...northline, carrier: "granite", id: "HL-6NX2HV9T", status: "Booked", equipment: "reefer", commodity: "Seafood", weightLb: 30200, pallets: 18, tempF: [28, 32], priceCents: 89000, payCents: 76000, ageHours: 18,
        stops: [{ facility: "sea", type: "pickup", opensIn: 20 }, { facility: "pdx", type: "delivery", opensIn: 26 }],
    },
    {
        ...northline, id: "HL-7QJ5LC3W", status: "Posted", equipment: "dry-van", commodity: "Office furniture", weightLb: 18500, pallets: 14, priceCents: 104000, payCents: 0, ageHours: 6,
        stops: [{ facility: "nyc", type: "pickup", opensIn: 30 }, { facility: "bos", type: "delivery", opensIn: 38 }],
    },
    {
        ...northline, id: "HL-3ZK8PE5D", status: "Draft", equipment: "dry-van", commodity: "Electronics", weightLb: 12400, pallets: 10, priceCents: 97000, payCents: 0, ageHours: 2,
        stops: [{ facility: "phl", type: "pickup", opensIn: 48 }, { facility: "pit", type: "delivery", opensIn: 56 }],
    },
    {
        ...northline, id: "HL-9WF6TA2B", status: "PendingApproval", equipment: "flatbed", commodity: "Farm equipment", weightLb: 36000, priceCents: 83000, payCents: 0, ageHours: 4,
        stops: [{ facility: "kci", type: "pickup", opensIn: 36 }, { facility: "oma", type: "delivery", opensIn: 42 }],
    },
    {
        ...northline, ...ridgeway, id: "HL-2GL4YN7S", status: "Delivered", equipment: "dry-van", commodity: "Small appliances", weightLb: 26800, pallets: 20, bolNumber: "BOL-55102", priceCents: 69000, payCents: 59000, ageHours: 80,
        stops: [{ facility: "mem", type: "pickup", opensIn: -50.5, arrived: 50.5, departed: 50 }, { facility: "nsh", type: "delivery", opensIn: -45, arrived: 45, departed: 44 }],
        track: { mph: 48, source: "eld", confidence: "high" },
    },
    {
        ...northline, ...ridgeway, id: "HL-5RT8VK3M", status: "Invoiced", equipment: "dry-van", commodity: "Packaging film", weightLb: 31500, pallets: 22, priceCents: 74000, payCents: 63000, ageHours: 240,
        stops: [{ facility: "stl", type: "pickup", opensIn: -222, arrived: 222, departed: 221 }, { facility: "chi", type: "delivery", opensIn: -216.5, arrived: 216.5, departed: 216 }],
        track: { mph: 55, source: "eld", confidence: "high" },
    },
    {
        ...northline, id: "HL-8EJ3MC6P", status: "Cancelled", equipment: "dry-van", commodity: "Building materials", weightLb: 40100, priceCents: 112000, payCents: 0, ageHours: 60,
        stops: [{ facility: "oak", type: "pickup", opensIn: 12 }, { facility: "las", type: "delivery", opensIn: 22 }],
    },
    {
        shipper: "harbor", carrier: "granite", id: "HL-4BX7NS9Q", status: "InTransit", equipment: "reefer", commodity: "Frozen meals", weightLb: 37800, pallets: 22, tempF: [-10, 0], priceCents: 131000, payCents: 112000, ageHours: 28,
        stops: [{ facility: "msp", type: "pickup", opensIn: -3.5, arrived: 3.6, departed: 3 }, { facility: "chiHarbor", type: "delivery", opensIn: 6 }],
        track: { mph: 54, source: "eld", confidence: "high" },
    },
    {
        ...northline, ...ridgeway, id: "HL-6HD3PW8R", status: "OnHold", heldFrom: "Booked", equipment: "dry-van", commodity: "Auto parts", weightLb: 29400, pallets: 18, poNumber: "PO-88302", priceCents: 118000, payCents: 101000, ageHours: 20,
        stops: [{ facility: "det", type: "pickup", opensIn: 18, reference: "PU-45230" }, { facility: "ind", type: "delivery", opensIn: 24 }],
    },
    {
        ...northline, ...ridgeway, id: "HL-3VP9KM2T", status: "PodVerified", equipment: "reefer", commodity: "Dairy", weightLb: 36100, pallets: 20, tempF: [33, 36], bolNumber: "BOL-55211", priceCents: 87000, payCents: 74000, ageHours: 60,
        stops: [{ facility: "msp", type: "pickup", opensIn: -38, arrived: 38, departed: 37 }, { facility: "chi", type: "delivery", opensIn: -30.5, arrived: 30.5, departed: 30 }],
    },
    {
        ...northline, ...ridgeway, id: "HL-7PA4XC8E", status: "Paid", equipment: "dry-van", commodity: "Housewares", weightLb: 24800, pallets: 19, bolNumber: "BOL-54977", priceCents: 102000, payCents: 87000, ageHours: 400,
        stops: [{ facility: "atl", type: "pickup", opensIn: -390, arrived: 390, departed: 389 }, { facility: "nsh", type: "delivery", opensIn: -384, arrived: 384, departed: 383 }],
    },
    {
        ...northline, id: "HL-5EX2RN7H", status: "Expired", equipment: "flatbed", commodity: "Lumber", weightLb: 42000, priceCents: 91000, payCents: 0, ageHours: 50,
        stops: [{ facility: "pdx", type: "pickup", opensIn: -6 }, { facility: "sea", type: "delivery", opensIn: 2 }],
    },
    {
        ...northline, ...ridgeway, id: "HL-8DS6WJ4L", status: "Disputed", equipment: "dry-van", commodity: "Pet food", weightLb: 38800, pallets: 22, bolNumber: "BOL-55034", priceCents: 79000, payCents: 67000, pendingCents: 12500, ageHours: 220,
        stops: [{ facility: "kci", type: "pickup", opensIn: -206, arrived: 206, departed: 205 }, { facility: "stl", type: "delivery", opensIn: -200.5, arrived: 200.5, departed: 200 }],
    },
    {
        ...northline, carrier: "ridgeway", id: "HL-6WB2KQ9D", status: "Booked", equipment: "dry-van", commodity: "Bottled water", weightLb: 42100, pallets: 24, poNumber: "PO-88311", priceCents: 88000, payCents: 75000, ageHours: 9,
        stops: [{ facility: "chi", type: "pickup", opensIn: 3, reference: "PU-45301" }, { facility: "ind", type: "delivery", opensIn: 9 }],
    },
    {
        ...northline, carrier: "ridgeway", id: "HL-2FR7LM4X", status: "Booked", equipment: "reefer", commodity: "Frozen berries", weightLb: 36400, pallets: 20, tempF: [-5, 0], priceCents: 131000, payCents: 112000, ageHours: 14,
        stops: [{ facility: "lax", type: "pickup", opensIn: 40 }, { facility: "phx", type: "delivery", opensIn: 50 }],
    },
    {
        ...northline, carrier: "ridgeway", id: "HL-9TQ3VD6J", status: "Booked", equipment: "flatbed", commodity: "Rebar", weightLb: 46000, priceCents: 154000, payCents: 132000, ageHours: 22,
        stops: [{ facility: "den", type: "pickup", opensIn: 1 }, { facility: "slc", type: "delivery", opensIn: 14 }],
    },
    {
        ...northline, ...ridgeway, id: "HL-1ZQ7WN3B", status: "Closed", equipment: "dry-van", commodity: "Garden supplies", weightLb: 27300, pallets: 18, bolNumber: "BOL-50418", priceCents: 93000, payCents: 79000, ageHours: 7340,
        stops: [{ facility: "atl", type: "pickup", opensIn: -7310, arrived: 7310, departed: 7309 }, { facility: "chi", type: "delivery", opensIn: -7300.5, arrived: 7300.5, departed: 7300 }],
    },
];

export const MOCK_LOADS: readonly MockLoadSpec[] = [...CURRENT_LOADS, ...MOCK_POSTED_LOADS, ...MOCK_LOAD_HISTORY];
