import type { Inventory } from "./catalog.js";
export const COIN_PUSHER_LOCATION_ID = "retro-arcade";
export const COIN_PUSHER_HANDLER = "coin-pusher";
export const PUSHER_DROP_PRICE = 1;
export const PUSHER_EDGE_PAYS = 1;
export const PUSHER_HOUSE_COINS = 60;
export const PUSHER_SAVED_SPOTS = 220;
export type PusherCoinSpot = [
    number,
    number,
    number,
    number,
    number,
    number,
    number
];
export interface PusherStateRequest {
    instanceId: string;
}
export interface PusherState {
    onShelf: number;
    spots: PusherCoinSpot[];
    dropped: number;
    paid: number;
    inventory: Inventory;
}
export interface PusherDropRequest {
    instanceId: string;
    dropId: string;
}
export interface PusherDropResponse {
    onShelf: number;
    inventory: Inventory;
    replayed: boolean;
}
export interface PusherSettleRequest {
    instanceId: string;
    front: number;
    sides: number;
    spots: PusherCoinSpot[];
}
export interface PusherSettleResponse {
    paid: number;
    onShelf: number;
    inventory: Inventory;
}
