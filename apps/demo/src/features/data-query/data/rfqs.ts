/**
 * Mock RFQ (request-for-quote) records for the Data Query example. Trimmed to
 * the fields the `list_rfqs` tool filters on and displays — no secrets, just
 * sample procurement data so the agent has something real to query.
 */
export type Rfq = {
  id: string;
  title: string;
  region: string;
  status: "draft" | "rfq_sent" | "in_negotiation" | "awarded";
  created_at: string;
  updated_at: string;
  bidding_start_date: string;
  bidding_end_date: string;
  delivery_terms: string;
  payment_terms: string;
  bid: { supplier: { name: string; website: string } };
  items: { name: string; quantity: string; unit: string; category: string }[];
};

export const RFQS: Rfq[] = [
  {
    id: "58L6FFM-NwTWP-Sa7XPbc",
    title: "Laptops, Monitors, Mouse, Keyboards · 4 items",
    region: "",
    status: "rfq_sent",
    created_at: "2026-07-02T10:24:40.642000Z",
    updated_at: "2026-07-11T09:00:13.773000Z",
    bidding_start_date: "2026-07-02T10:30:00Z",
    bidding_end_date: "2026-07-29T23:30:00Z",
    delivery_terms: "First terms",
    payment_terms: "First terms",
    bid: { supplier: { name: "Discount Computer Depot", website: "https://discountcomputerdepot.com" } },
    items: [
      { name: "Laptops", quantity: "120", unit: "units", category: "IT Hardware" },
      { name: "Monitors", quantity: "110", unit: "units", category: "IT Hardware" },
      { name: "Mouse", quantity: "20", unit: "units", category: "IT Hardware" },
      { name: "Keyboards", quantity: "30", unit: "units", category: "IT Hardware" },
    ],
  },
  {
    id: "86eW424ilvJLU82HaSU1k",
    title: "LED TV (88 inch), Monitor, Mouse · 3 items",
    region: "",
    status: "in_negotiation",
    created_at: "2026-06-29T11:54:30.219000Z",
    updated_at: "2026-06-29T12:04:35.475000Z",
    bidding_start_date: "2026-06-29T12:30:00Z",
    bidding_end_date: "2026-07-05T23:30:00Z",
    delivery_terms: "Delivery to warehouse",
    payment_terms: "net-20",
    bid: { supplier: { name: "IT Outlet", website: "https://www.itoutlet.com" } },
    items: [
      { name: "LED TV (88 inch)", quantity: "88", unit: "units", category: "LED televisions" },
      { name: "Monitor", quantity: "88", unit: "units", category: "Computer Equipment and Accessories" },
      { name: "Mouse", quantity: "88", unit: "units", category: "Computer Equipment and Accessories" },
    ],
  },
  {
    id: "IxGYWs_QrxDae2ZXDGMHX",
    title: "LED TV, Monitor, Mouse, Keyboard · 4 items",
    region: "",
    status: "awarded",
    created_at: "2026-06-29T08:40:12.131000Z",
    updated_at: "2026-06-29T10:40:06.254000Z",
    bidding_start_date: "2026-06-29T10:30:00Z",
    bidding_end_date: "2026-07-05T23:30:00Z",
    delivery_terms: "Delivery to Bangalore Warehouse",
    payment_terms: "Net-20",
    bid: { supplier: { name: "IT Outlet", website: "https://www.itoutlet.com" } },
    items: [
      { name: "LED TV", quantity: "200", unit: "units", category: "IT Hardware" },
      { name: "Monitor", quantity: "200", unit: "units", category: "IT Hardware" },
      { name: "Mouse", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
      { name: "Keyboard", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
    ],
  },
  {
    id: "3ID92zhnFyh80OXnaE33f",
    title: "LED TV, Monitor, Mouse, Keyboard · 4 items",
    region: "",
    status: "rfq_sent",
    created_at: "2026-06-29T08:37:30.504000Z",
    updated_at: "2026-07-11T09:00:10.233000Z",
    bidding_start_date: "2026-06-29T10:30:00Z",
    bidding_end_date: "2026-07-05T23:30:00Z",
    delivery_terms: "Delivery to Bangalore Warehouse",
    payment_terms: "Net-20",
    bid: { supplier: { name: "IT Outlet", website: "https://www.itoutlet.com" } },
    items: [
      { name: "LED TV", quantity: "200", unit: "units", category: "IT Hardware" },
      { name: "Monitor", quantity: "200", unit: "units", category: "IT Hardware" },
      { name: "Mouse", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
      { name: "Keyboard", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
    ],
  },
  {
    id: "l5WRT_-dR1W5ldNDXQk6b",
    title: "Laptop, Monitor, Mouse, Keyboard · 4 items",
    region: "",
    status: "rfq_sent",
    created_at: "2026-06-29T07:18:22.563000Z",
    updated_at: "2026-07-11T09:00:09.258000Z",
    bidding_start_date: "2026-06-29T07:30:00Z",
    bidding_end_date: "2026-07-05T23:30:00Z",
    delivery_terms: "delivery to warehouse",
    payment_terms: "net 30",
    bid: { supplier: { name: "eyo it llc", website: "https://eyoit.com/" } },
    items: [
      { name: "Laptop", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
      { name: "Monitor", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
      { name: "Mouse", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
      { name: "Keyboard", quantity: "200", unit: "units", category: "Computer Equipment and Accessories" },
    ],
  },
  {
    id: "u5-FuRUtNkHyKI2BmaaaX",
    title: "Laptop, Keyboard, Monitor · 3 items",
    region: "",
    status: "in_negotiation",
    created_at: "2026-06-26T06:10:13.611000Z",
    updated_at: "2026-06-26T08:36:54.721000Z",
    bidding_start_date: "2026-06-26T06:30:00Z",
    bidding_end_date: "2026-07-02T23:30:00Z",
    delivery_terms: "Deliver to bangalore warehouse",
    payment_terms: "keep it net 30",
    bid: { supplier: { name: "IT Outlet", website: "https://www.itoutlet.com" } },
    items: [
      { name: "Laptop", quantity: "120", unit: "units", category: "IT Hardware" },
      { name: "Keyboard", quantity: "20", unit: "units", category: "IT Hardware" },
      { name: "Monitor", quantity: "20", unit: "units", category: "IT Hardware" },
    ],
  },
  {
    id: "XHWCTMMuhCmL8Gg56ZOAg",
    title: "Laptops, Mouse · 2 items",
    region: "India",
    status: "rfq_sent",
    created_at: "2026-06-24T10:20:07.351000Z",
    updated_at: "2026-07-11T09:00:04.975000Z",
    bidding_start_date: "2026-06-24T10:30:00Z",
    bidding_end_date: "2026-06-30T23:30:00Z",
    delivery_terms: "delivery to warehouse",
    payment_terms: "net 30",
    bid: { supplier: { name: "Iris Global", website: "https://technobind.com" } },
    items: [
      { name: "Laptops", quantity: "120", unit: "units", category: "Information Technology" },
      { name: "Mouse", quantity: "100", unit: "units", category: "Information Technology" },
    ],
  },
  {
    id: "FfG1uBR8NhtqHVVrMvUA7",
    title: "Dell Laptops · 1 item",
    region: "India",
    status: "in_negotiation",
    created_at: "2026-06-24T09:36:16.630000Z",
    updated_at: "2026-06-24T11:50:08.724000Z",
    bidding_start_date: "2026-06-24T10:30:00Z",
    bidding_end_date: "2026-06-30T23:30:00Z",
    delivery_terms: "Delivery to warehouse",
    payment_terms: "Net 20",
    bid: { supplier: { name: "Unipolar", website: "https://www.unipolar.in" } },
    items: [{ name: "Dell Laptops", quantity: "120", unit: "piece", category: "IT Hardware" }],
  },
];

/** Simulate an async data source (as a real API call would be). */
export async function getRfqs(): Promise<Rfq[]> {
  return RFQS;
}
