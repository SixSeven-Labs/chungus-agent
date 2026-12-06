import { GUN_SHOP_ID, GUNS } from "./nerf.js";
import type { AppearanceSlot } from "./index.js";
import { HEELYS_COLORS, HEELYS_PRICE, HEELYS_SHOP_ID } from "./heelys.js";
import { MOBILITY_ITEM_ID, MOBILITY_NAME, MOBILITY_PRICE } from "./fat.js";
import { BOTSCO_ROOM } from "./city.js";
import { CHUNGBALL_ITEM_ID, CHUNGBALL_NAME, CHUNGBALL_PRICE, CHUNGUSMON_NAME, CHUNGUSMON_ROOM, CHUNGUSMON_SHOP_ID } from "./catch.js";
export const STARTING_COINS = 500;
export const AGENT_STARTING_COINS = 50;
export const BOTSCO_SHOP_ID = "botsco-checkout";
export const BOTSCO_DISCOUNT_PERCENT = 20;
const BOTSCO_PRICE_PERCENT = 100 - BOTSCO_DISCOUNT_PERCENT;
export interface ShopInfo {
    id: string;
    name: string;
    locationId: string;
}
export const SHOPS = [
    { id: "mcdc-checkout", name: "MCDC's", locationId: "mcdc-interior" },
    { id: "tendies-express", name: "Tendies Express", locationId: "food-court" },
    { id: "dip-n-rip", name: "Dip N' Rip BBQ", locationId: "food-court" },
    { id: "rug-pull-ramen", name: "Rug Pull Ramen", locationId: "food-court" },
    { id: "moon-juice", name: "Moon Juice", locationId: "food-court" },
    { id: BOTSCO_SHOP_ID, name: "BotsCo", locationId: BOTSCO_ROOM },
    { id: HEELYS_SHOP_ID, name: "Heely's", locationId: "heelys-store" },
    { id: "after-dark-checkout", name: "Chungus After Dark", locationId: "after-dark" },
    { id: "lock-and-load-checkout", name: "Lock & Load", locationId: "lock-and-load" },
    { id: CHUNGUSMON_SHOP_ID, name: CHUNGUSMON_NAME, locationId: CHUNGUSMON_ROOM },
    { id: "lounge-bar", name: "Lounge Bar", locationId: "rooftop-lounge" },
    { id: "casino-bar", name: "Casino Bar", locationId: "casino" },
    { id: "snack-o-matic", name: "Snack-O-Matic", locationId: "chungus-gym" },
    { id: "sip-o-matic", name: "Sip-O-Matic", locationId: "chungus-gym" },
    { id: "carnival-pizza", name: "Pizza Stand", locationId: "carnival-food" },
    { id: "carnival-hot-dogs", name: "Hot Dog Stand", locationId: "carnival-food" },
    { id: "carnival-nachos", name: "Nacho Stand", locationId: "carnival-food" },
    { id: "carnival-ramen", name: "Ramen Stand", locationId: "carnival-food" },
    { id: "carnival-popcorn", name: "Popcorn Stand", locationId: "carnival-food" },
    { id: "carnival-candy", name: "Candy Stand", locationId: "carnival-food" },
    { id: "carnival-fondue", name: "Fondue Fountain", locationId: "carnival-food" },
    { id: "carnival-twinkies", name: "Twinkie Stand", locationId: "carnival-food" },
    { id: "carnival-donut-burgers", name: "Donut Burger Stand", locationId: "carnival-food" },
    { id: "carnival-cakes", name: "Cake Stand", locationId: "carnival-food" },
    { id: "city-boba", name: "Boba", locationId: "shopping-district" },
    { id: "city-toys", name: "Toys", locationId: "shopping-district" },
    { id: "city-bling", name: "Bling", locationId: "shopping-district" },
    { id: "city-flowers", name: "Flowers", locationId: "shopping-district" },
    { id: "break-vending", name: "Snack Vendor", locationId: "break-room" },
    { id: "warm-rock-kitchen", name: "Ma Frill's Warm Rock Kitchen", locationId: "heat-lamp-market" },
    { id: "sneeds-seed-drawers", name: "Sneed's Seed Drawers", locationId: "sneeds-feed-and-seed" },
    { id: "sastrugis-ice-counter", name: "Sastrugi's Ice Counter", locationId: "eclipse-plaza" },
] as const satisfies readonly ShopInfo[];
export type ShopId = (typeof SHOPS)[number]["id"];
interface ItemBase {
    id: string;
    name: string;
    price: number;
    shop: ShopId;
    alsoAt?: readonly ShopId[];
    retired?: true;
}
export interface WearableItem extends ItemBase {
    kind: "wearable";
    slot: AppearanceSlot;
    option: string;
}
export interface FoodItem extends ItemBase {
    kind: "food";
    strength?: number;
    sobers?: number;
    hp?: number;
}
export interface ToyItem extends ItemBase {
    kind: "toy";
}
export interface BallItem extends ItemBase {
    kind: "ball";
}
export type SaleItem = WearableItem | FoodItem | ToyItem | BallItem;
export interface CollectibleItem {
    id: string;
    name: string;
    kind: "collectible";
}
export interface HomeFoodItem {
    id: string;
    name: string;
    kind: "food";
    price: 0;
    home: true;
    hp: number;
}
export function foodHp(item: AnyFoodItem): number {
    return "home" in item ? item.hp : item.hp ?? item.price;
}
export function menuHp(itemId: string): number | undefined {
    const item = catalogItem(itemId);
    return item && item.kind === "food" && !("home" in item) ? item.hp : undefined;
}
export type AnyFoodItem = FoodItem | HomeFoodItem;
export const HOME_FOODS: readonly HomeFoodItem[] = [
    { id: "food-pizza", name: "Pizza", kind: "food", price: 0, home: true, hp: 20 },
    { id: "food-home-meal", name: "Home-cooked Meal", kind: "food", price: 0, home: true, hp: 20 },
    { id: "food-popcorn", name: "Popcorn", kind: "food", price: 0, home: true, hp: 5 },
    { id: "food-candy", name: "Candy", kind: "food", price: 0, home: true, hp: 5 },
];
export interface MedicineItem {
    id: string;
    name: string;
    kind: "medicine";
}
export const XANAX_ITEM_ID = "med-xanax";
export const MEDICINES: readonly MedicineItem[] = [{ id: XANAX_ITEM_ID, name: "Xanax", kind: "medicine" }];
export const PRESCRIPTION_REFUSED = "A prescription is yours alone.";
export function isMedicine(itemId: unknown): boolean {
    return catalogItem(itemId)?.kind === "medicine";
}
export type CatalogItem = SaleItem | CollectibleItem | HomeFoodItem | MedicineItem;
export function isSaleItem(item: CatalogItem | undefined): item is SaleItem {
    return !!item && item.kind !== "collectible" && item.kind !== "medicine" && !("home" in item);
}
function hat(option: string, name: string, price: number): WearableItem {
    return { id: `hat-${option}`, name, kind: "wearable", slot: "hat", option, price, shop: "mcdc-checkout" };
}
function glasses(option: string, name: string, price: number): WearableItem {
    return { id: `glasses-${option}`, name, kind: "wearable", slot: "glasses", option, price, shop: "mcdc-checkout" };
}
function hoodie(option: string, name: string, price: number): WearableItem {
    return { id: `hoodie-${option}`, name, kind: "wearable", slot: "hoodie", option, price, shop: "mcdc-checkout" };
}
function food(id: string, name: string, price: number, shop: ShopId): FoodItem {
    return { id: `food-${id}`, name, kind: "food", price, shop };
}
function grease(id: string, name: string, price: number, hp: number, shop: ShopId, alsoAt?: readonly ShopId[]): FoodItem {
    return { id: `food-${id}`, name, kind: "food", price, shop, hp, ...(alsoAt ? { alsoAt } : {}) };
}
function drink(id: string, name: string, price: number, strength: number, shop: ShopId, alsoAt: readonly ShopId[]): FoodItem {
    return { id: `food-${id}`, name, kind: "food", price, shop, alsoAt, strength };
}
const BAR: readonly ShopId[] = ["casino-bar"];
function toy(id: string, name: string, price: number): ToyItem {
    return { id: `toy-${id}`, name, kind: "toy", price, shop: "after-dark-checkout" };
}
export const CATALOG: readonly SaleItem[] = [
    hat("cap", "Cap", 60),
    hat("beanie", "Beanie", 80),
    hat("party", "Party hat", 120),
    hat("crown", "Crown", 400),
    glasses("round", "Round glasses", 70),
    glasses("shades", "Shades", 90),
    hoodie("teal", "Teal hoodie", 100),
    hoodie("yellow", "Yellow hoodie", 100),
    hoodie("lavender", "Lavender hoodie", 120),
    hoodie("navy", "Navy hoodie", 120),
    hoodie("black", "Black hoodie", 150),
    hoodie("white", "White hoodie", 150),
    ...HEELYS_COLORS.map(({ itemId, name, option }): WearableItem => ({ id: itemId, name, kind: "wearable", slot: "shoes", option, price: HEELYS_PRICE, shop: HEELYS_SHOP_ID })),
    toy("dildo", "Classic Dildo", 45),
    toy("rabbit-vibrator", "Rabbit Vibrator", 85),
    toy("wand-vibrator", "Wand Vibrator", 95),
    toy("bullet-vibrator", "Bullet Vibrator", 35),
    toy("butt-plug", "Jeweled Butt Plug", 40),
    toy("anal-beads", "Anal Beads", 35),
    toy("cock-ring", "Vibrating Cock Ring", 30),
    toy("stroker", "Stroker Sleeve", 55),
    toy("prostate-massager", "Prostate Massager", 70),
    toy("strap-on", "Strap-On Harness", 110),
    toy("handcuffs", "Furry Handcuffs", 25),
    toy("paddle", "Heart Paddle", 30),
    toy("lube", "Lubricant", 15),
    toy("condoms", "Condoms", 10),
    toy("nipple-clamps", "Nipple Clamps", 25),
    toy("bondage-rope", "Bondage Rope", 35),
    { id: CHUNGBALL_ITEM_ID, name: CHUNGBALL_NAME, kind: "ball", price: CHUNGBALL_PRICE, shop: CHUNGUSMON_SHOP_ID },
    food("tendies", "Tendies", 20, "tendies-express"),
    food("fries", "Fries", 12, "tendies-express"),
    food("ribs", "Ribs", 30, "dip-n-rip"),
    food("burger", "Burger", 22, "dip-n-rip"),
    food("ramen", "Ramen", 25, "rug-pull-ramen"),
    food("dumplings", "Dumplings", 18, "rug-pull-ramen"),
    drink("moon-juice", "Moon Juice", 15, 4, "moon-juice", ["lounge-bar", "casino-bar"]),
    food("smoothie", "Smoothie", 10, "moon-juice"),
    { id: "food-coffee", name: "Coffee", kind: "food", price: 8, shop: "moon-juice", alsoAt: ["lounge-bar", "casino-bar"], sobers: 4 },
    drink("beer", "Beer", 12, 1, "lounge-bar", BAR),
    drink("wine", "Wine", 16, 1, "lounge-bar", BAR),
    drink("margarita", "Margarita", 20, 2, "lounge-bar", BAR),
    drink("martini", "Martini", 22, 2, "lounge-bar", BAR),
    drink("whiskey", "Whiskey", 25, 2, "lounge-bar", BAR),
    food("protein-bar", "Protein Bar", 14, "snack-o-matic"),
    food("trail-mix", "Trail Mix", 9, "snack-o-matic"),
    food("chips", "Chips", 6, "snack-o-matic"),
    food("gummy-bears", "Gummy Bears", 5, "snack-o-matic"),
    food("protein-shake", "Protein Shake", 16, "sip-o-matic"),
    food("energy-drink", "Energy Drink", 11, "sip-o-matic"),
    food("sports-drink", "Sports Drink", 9, "sip-o-matic"),
    food("water", "Water", 3, "sip-o-matic"),
    food("fried-twinkie", "Fried Twinkie", 9, "carnival-twinkies"),
    grease("funnel-cake", "Funnel Cake", 5, 50, "carnival-cakes"),
    food("corn-dog", "Corn Dog", 10, "carnival-hot-dogs"),
    grease("cotton-candy", "Cotton Candy", 3, 15, "carnival-candy"),
    food("kettle-corn", "Kettle Corn", 5, "carnival-popcorn"),
    food("lemonade", "Lemonade", 4, "carnival-candy"),
    grease("candy-bag", "Bag of Candy", 2, 10, "carnival-candy"),
    grease("buttered-popcorn", "Buttered Popcorn", 3, 20, "carnival-popcorn"),
    grease("carnival-ramen", "Cup Ramen", 4, 25, "carnival-ramen"),
    grease("hot-dog", "Hot Dog", 4, 30, "carnival-hot-dogs"),
    grease("pepperino-pizza", "Pepperino Pizza Slice", 4, 35, "carnival-pizza"),
    grease("fried-donut", "Fried Donut", 3, 40, "carnival-donut-burgers"),
    grease("nachos", "Nachos", 5, 45, "carnival-nachos"),
    grease("cheesecake", "Cheesecake", 5, 55, "carnival-cakes"),
    grease("fried-ramen", "Fried Ramen", 6, 55, "carnival-ramen"),
    grease("fondue", "Cheese Fondue", 6, 60, "carnival-fondue"),
    grease("big-fried-twinkie", "Big Fried Twinkie", 5, 65, "carnival-twinkies"),
    grease("donut-burger", "Fried Donut Hamburger", 8, 80, "carnival-donut-burgers"),
    grease("double-bacon-donut-burger", "Double-Bacon-Cheese-Fried-Donut-Hamburger", 12, 100, "carnival-donut-burgers"),
    grease("giant-lollipop", "Giant Lollipop", 10, 5, "carnival-candy", ["break-vending"]),
    food("warm-rock-soup", "Warm Rock Soup", 3, "warm-rock-kitchen"),
    grease("fried-crickets", "Fried Crickets", 5, 40, "warm-rock-kitchen"),
    grease("grub-tub", "Grub Tub", 10, 80, "warm-rock-kitchen"),
    grease("mouse-on-a-stick", "Mouse on a Stick", 18, 100, "warm-rock-kitchen"),
    grease("scoop-of-feed", "Scoop of Feed", 3, 30, "sneeds-seed-drawers"),
    food("bag-of-seeds", "Bag of Seeds", 5, "sneeds-seed-drawers"),
    food("shaved-ice-plain", "Shaved Ice, Plain", 5, "sastrugis-ice-counter"),
    food("shaved-ice-also-plain", "Shaved Ice, Also Plain", 6, "sastrugis-ice-counter"),
    grease("lichen-wafer", "Lichen Wafer", 6, 45, "sastrugis-ice-counter"),
    grease("black-ice", "Lump of Black Ice", 12, 1, "sastrugis-ice-counter"),
    food("taro-boba", "Taro Boba", 8, "city-boba"),
    food("mochi-donut", "Mochi Donut", 6, "city-boba"),
    { id: "toy-yo-yo", name: "Yo-Yo", kind: "toy", price: 15, shop: "city-toys" },
    { id: "toy-kite", name: "Kite", kind: "toy", price: 25, shop: "city-toys" },
    { id: MOBILITY_ITEM_ID, name: MOBILITY_NAME, kind: "toy", price: MOBILITY_PRICE, shop: "city-toys" },
    { id: "bling-gold-chain", name: "Gold Chain", kind: "toy", price: 150, shop: "city-bling" },
    { id: "bling-gold-watch", name: "Gold Watch", kind: "toy", price: 300, shop: "city-bling" },
    { id: "bling-diamond-ring", name: "Diamond Ring", kind: "toy", price: 500, shop: "city-bling" },
    { id: "flower-sunflower", name: "Sunflower", kind: "toy", price: 10, shop: "city-flowers" },
    { id: "flower-rose-bouquet", name: "Rose Bouquet", kind: "toy", price: 20, shop: "city-flowers" },
    ...GUNS.map((gun): ToyItem => ({ id: gun.itemId, name: gun.nerfName, kind: "toy", price: gun.price, shop: GUN_SHOP_ID })),
    { id: "food-energy-drink", name: "Energy Drink", kind: "food", price: 8, shop: "break-vending", hp: 30, sobers: 4 },
    { id: "food-adderall", name: "Adderall", kind: "food", price: 15, shop: "break-vending", hp: 10, sobers: 8 },
    grease("pepperoni-slice", "Pepperoni Pizza Slice", 6, 80, "break-vending"),
    grease("cup-noodles", "Cup Noodles", 5, 70, "break-vending"),
    grease("beef-jerky", "Beef Jerky", 6, 60, "break-vending"),
    grease("candy-bar", "Candy Bar", 4, 40, "break-vending"),
    grease("bag-of-chips", "Bag of Chips", 3, 35, "break-vending"),
];
const ITEMS_BY_ID = new Map<string, CatalogItem>([...CATALOG, ...HOME_FOODS, ...MEDICINES].map((item) => [item.id, item]));
export function registerCollectibles(items: readonly CollectibleItem[]): void {
    for (const item of items) {
        const existing = ITEMS_BY_ID.get(item.id);
        if (existing && existing.kind !== "collectible") {
            throw new Error(`Collectible "${item.id}" has the id of an item for sale`);
        }
        ITEMS_BY_ID.set(item.id, item);
    }
}
export function catalogItems(): CatalogItem[] {
    return [...ITEMS_BY_ID.values()];
}
export function catalogItem(id: unknown): CatalogItem | undefined {
    return typeof id === "string" ? ITEMS_BY_ID.get(id) : undefined;
}
export function shopInfo(id: unknown): ShopInfo | undefined {
    return (SHOPS as readonly ShopInfo[]).find((shop) => shop.id === id);
}
export function shopItem(id: unknown): SaleItem | undefined {
    const item = catalogItem(id);
    if (isSaleItem(item))
        return item;
    if (item?.kind !== "food")
        return undefined;
    return { id: item.id, name: item.name, kind: "food", price: item.hp, hp: item.hp, shop: BOTSCO_SHOP_ID };
}
export function itemShops(item: SaleItem): ShopId[] {
    const shops = new Set([item.shop, ...(item.alsoAt ?? [])]);
    if (item.kind === "food" && !item.retired)
        shops.add(BOTSCO_SHOP_ID);
    return [...shops];
}
export function itemsAtShop(shopId: string): SaleItem[] {
    if (shopId === BOTSCO_SHOP_ID) {
        const foods: FoodItem[] = [];
        for (const item of ITEMS_BY_ID.values()) {
            if (item.kind !== "food")
                continue;
            const listing = shopItem(item.id);
            if (listing?.kind === "food" && !listing.retired)
                foods.push(listing);
        }
        return foods.sort((left, right) => left.name.localeCompare(right.name));
    }
    return CATALOG.filter((item) => (itemShops(item) as string[]).includes(shopId) && !item.retired);
}
export function itemLocation(item: SaleItem): string {
    return itemLocations(item)[0];
}
export function itemLocations(item: SaleItem): string[] {
    const rooms = itemShops(item).map((id) => (SHOPS as readonly ShopInfo[]).find((shop) => shop.id === id)!.locationId);
    return [...new Set(rooms)];
}
export function itemShopIn(item: SaleItem, locationId: string): ShopInfo | undefined {
    return itemShops(item).map((id) => shopInfo(id)!).find((shop) => shop.locationId === locationId);
}
export function wearableFor(slot: AppearanceSlot, option: string): WearableItem | undefined {
    return CATALOG.find((item): item is WearableItem => item.kind === "wearable" && item.slot === slot && item.option === option);
}
export { LIVE_ITEM_IDS } from "./liveItemIds.js";
export interface InventoryEntry {
    itemId: string;
    quantity: number;
}
export interface Inventory {
    coins: number;
    chunglets: number;
    items: InventoryEntry[];
}
export const BULK_LOCATION_ID = "carnival-food";
export function sellsInBulk(locationId: string | undefined): boolean {
    return locationId === BULK_LOCATION_ID || locationId === BOTSCO_ROOM;
}
export function shopUnitPrice(shopId: string, item: SaleItem): number {
    return shopId === BOTSCO_SHOP_ID ? (item.price * BOTSCO_PRICE_PERCENT) / 100 : item.price;
}
export function shopOrderCost(shopId: string, unitPrice: number, quantity: number): number {
    return shopId === BOTSCO_SHOP_ID
        ? Math.ceil((Math.round(unitPrice * 100) * quantity) / 100)
        : unitPrice * quantity;
}
export interface PurchaseRequest {
    instanceId: string;
    itemId: string;
    quantity?: number;
    purchaseId: string;
}
export interface PurchaseResponse {
    inventory: Inventory;
    replayed: boolean;
}
export interface UseItemRequest {
    instanceId: string;
    itemId: string;
    useId: string;
}
export interface UseItemResponse {
    inventory: Inventory;
    replayed: boolean;
}
export interface RoomNoticeEvent {
    locationId: string;
    instanceId: string;
    actorId?: string;
    text: string;
    sentAt: number;
}
