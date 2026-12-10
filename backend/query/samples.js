const statuses = [
  [1, 'Pending'],
  [2, 'In Warehouse'],
  [3, 'In Transit'],
  [4, 'Out for Delivery'],
  [5, 'Delivered'],
];

const firmBranches = [
  [1, 'Istanbul Central Warehouse', 'Istanbul', 'Fatih'],
  [2, 'Sisli Distribution Center', 'Istanbul', 'Sisli'],
  [3, 'Kadikoy Warehouse', 'Istanbul', 'Kadikoy'],
  [4, 'Bayrampasa Sorting Center', 'Istanbul', 'Bayrampasa'],
  [5, 'Esenyurt Mega Warehouse', 'Istanbul', 'Esenyurt'],
];

const delivers = [
  {
    deliver_id: '11111111-1111-4111-8111-111111111101',
    deliver_name: 'Emre Yildirim',
    deliver_number: '0530 100 2001',
    location: { step_index: 0, lat: 41.0082, lng: 28.9784 },
  },
  {
    deliver_id: '11111111-1111-4111-8111-111111111102',
    deliver_name: 'Murat Kaya',
    deliver_number: '0530 100 2002',
    location: { step_index: 0, lat: 41.0620, lng: 28.9900 },
  },
  {
    deliver_id: '11111111-1111-4111-8111-111111111103',
    deliver_name: 'Kemal Demir',
    deliver_number: '0530 100 2003',
    location: { step_index: 0, lat: 41.0050, lng: 29.0300 },
  },
];

// ─── Sample Orders ────────────────────────────────────────────────────────
const sampleOrders = [
  {
    order_id: '22222222-2222-4222-8222-222222222201',
    sender_name: 'Ahmet Yilmaz',
    receiver_name: 'Mehmet Demir',
    receiver_phone: '0532 111 2233',
    descrpt: 'Electronics package',
    weight_kg: 2.5,
    status_id: 3, // In Transit
    deliver_id: '11111111-1111-4111-8111-111111111101',
    location: { lat: 41.0461, lng: 28.8976 },
    history: [
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  },
  {
    order_id: '22222222-2222-4222-8222-222222222202',
    sender_name: 'Fatma Kaya',
    receiver_name: 'Ali Celik',
    receiver_phone: '0542 444 5566',
    descrpt: 'Clothing & accessories',
    weight_kg: 1.2,
    status_id: 4, // Out for Delivery
    deliver_id: '11111111-1111-4111-8111-111111111102',
    location: { lat: 41.0340, lng: 29.0620 },
    history: [
      [1, 2],
      [2, 2],
      [3, 2],
      [4, null],
    ],
  },
  {
    order_id: '22222222-2222-4222-8222-222222222203',
    sender_name: 'Zeynep Arslan',
    receiver_name: 'Hasan Ozturk',
    receiver_phone: '0505 777 8899',
    descrpt: 'Books & stationery',
    weight_kg: 3.8,
    status_id: 5, // Delivered
    deliver_id: '11111111-1111-4111-8111-111111111103',
    location: { lat: 41.0230, lng: 29.0720 },
    history: [
      [1, 3],
      [2, 3],
      [3, 3],
      [4, null],
      [5, null],
    ],
  },
  {
    order_id: '22222222-2222-4222-8222-222222222204',
    sender_name: 'Can Yildiz',
    receiver_name: 'Selin Koc',
    receiver_phone: '0533 222 3344',
    descrpt: 'Medical supplies',
    weight_kg: 0.8,
    status_id: 2, // In Warehouse
    deliver_id: '11111111-1111-4111-8111-111111111101',
    location: { lat: 41.0510, lng: 28.9700 },
    history: [
      [1, 4],
      [2, 4],
    ],
  },
  {
    order_id: '22222222-2222-4222-8222-222222222205',
    sender_name: 'Burak Sen',
    receiver_name: 'Nur Polat',
    receiver_phone: '0555 666 7788',
    descrpt: 'Furniture parts',
    weight_kg: 15.0,
    status_id: 1, // Pending
    deliver_id: null,
    location: { lat: 41.0700, lng: 28.9300 },
    history: [
      [1, 5],
    ],
  },
];

module.exports = {
  statuses,
  firmBranches,
  delivers,
  sampleOrders,
};
