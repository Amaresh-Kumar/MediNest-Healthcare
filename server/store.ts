import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditLogRecord,
  BrandRecord,
  CategoryRecord,
  CouponRecord,
  MedicineBatchRecord,
  OrderRecord,
  PaymentRecord,
  ProductRecord,
  StoreSchema,
  UserRecord,
  UserRole,
} from './types.ts';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const PRESCRIPTIONS_DIR = path.resolve(DATA_DIR, 'prescriptions');
const STORE_FILE = path.resolve(DATA_DIR, 'medinest-store.json');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PRESCRIPTIONS_DIR)) {
    fs.mkdirSync(PRESCRIPTIONS_DIR, { recursive: true });
  }
}

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function buildInitialSeed(): StoreSchema {
  const now = new Date().toISOString();

  const categories: CategoryRecord[] = [
    { id: 'cat-rx', name: 'Prescription Medicines', slug: 'prescription-medicines', description: 'Licensed physician-prescribed therapies dispensed after review.', sortOrder: 1, isActive: true },
    { id: 'cat-otc', name: 'OTC Medicines', slug: 'otc-medicines', description: 'Everyday relief for fever, pain, cold, allergy, and digestion.', sortOrder: 2, isActive: true },
    { id: 'cat-vit', name: 'Vitamins and Supplements', slug: 'vitamins-supplements', description: 'Daily micronutrients, omega-3, and targeted wellness formulas.', sortOrder: 3, isActive: true },
    { id: 'cat-dia', name: 'Diabetes Care', slug: 'diabetes-care', description: 'Glucose monitors, test strips, and glycemic support essentials.', sortOrder: 4, isActive: true },
    { id: 'cat-per', name: 'Personal Care', slug: 'personal-care', description: 'Dermatologist-tested cleansers, moisturizers, and oral hygiene.', sortOrder: 5, isActive: true },
    { id: 'cat-bab', name: 'Baby Care', slug: 'baby-care', description: 'Gentle lotions, wipes, and pediatric essentials for sensitive skin.', sortOrder: 6, isActive: true },
    { id: 'cat-dev', name: 'Medical Devices', slug: 'medical-devices', description: 'Accurate home diagnostics: BP monitors, oximeters, thermometers.', sortOrder: 7, isActive: true },
    { id: 'cat-aid', name: 'First Aid', slug: 'first-aid', description: 'Sterile dressings, antiseptics, bandages, and emergency kits.', sortOrder: 8, isActive: true },
    { id: 'cat-nut', name: 'Nutrition', slug: 'nutrition', description: 'Electrolytes, clinical protein blends, and recovery nutrition.', sortOrder: 9, isActive: true },
    { id: 'cat-ayu', name: 'Ayurvedic Products', slug: 'ayurvedic-products', description: 'Standardized botanical extracts and traditional herbal care.', sortOrder: 10, isActive: true },
  ];

  const brands: BrandRecord[] = [
    { id: 'brd-cipla', name: 'Cipla Health', slug: 'cipla-health', country: 'India', isFeatured: true },
    { id: 'brd-sun', name: 'Sun Pharma', slug: 'sun-pharma', country: 'India', isFeatured: true },
    { id: 'brd-drl', name: 'Dr. Reddy’s', slug: 'dr-reddys', country: 'India', isFeatured: true },
    { id: 'brd-omron', name: 'Omron Care', slug: 'omron-care', country: 'Japan', isFeatured: true },
    { id: 'brd-abbott', name: 'Abbott Nutrition', slug: 'abbott-nutrition', country: 'USA', isFeatured: true },
    { id: 'brd-cetaphil', name: 'Cetaphil Derma', slug: 'cetaphil-derma', country: 'Switzerland', isFeatured: true },
    { id: 'brd-himalaya', name: 'Himalaya Wellness', slug: 'himalaya-wellness', country: 'India', isFeatured: true },
    { id: 'brd-accu', name: 'Accu-Chek', slug: 'accu-chek', country: 'Germany', isFeatured: false },
  ];

  const products: ProductRecord[] = [
    {
      id: 'prod-1',
      sku: 'MN-VIT-001',
      name: 'Omega-3 Triple Strength 1000mg',
      slug: 'omega-3-triple-strength-1000mg',
      genericName: 'EPA & DHA Fish Oil Softgels',
      description: 'Molecularly distilled deep-sea omega-3 concentrate supporting cardiovascular function, joint comfort, and cognitive focus without fishy aftertaste.',
      composition: 'EPA 360mg, DHA 240mg, Natural Vitamin E 5 IU',
      manufacturer: 'Abbott Nutrition Labs',
      packSize: 'Bottle of 60 softgels',
      dosageForm: 'Softgel Capsule',
      mrp: 899,
      discountPercent: 15,
      sellingPrice: 764,
      rxRequired: false,
      isPopular: true,
      isBestSeller: true,
      isEssential: true,
      minStockThreshold: 25,
      imageKey: 'vitamins',
      categoryId: 'cat-vit',
      brandId: 'brd-abbott',
      isArchived: false,
      createdAt: isoDaysAgo(60),
      updatedAt: now,
    },
    {
      id: 'prod-2',
      sku: 'MN-DEV-002',
      name: 'Digital Upper-Arm Blood Pressure Monitor',
      slug: 'digital-upper-arm-bp-monitor',
      genericName: 'Oscillometric Sphygmomanometer',
      description: 'Clinically validated home blood pressure monitor with wide-range soft cuff, irregular heartbeat detection, and 60-reading dual-user memory.',
      composition: 'Device + Medium/Large Cuff (22–42 cm) + Storage Pouch',
      manufacturer: 'Omron Healthcare Co.',
      packSize: '1 complete kit',
      dosageForm: 'Diagnostic Device',
      mrp: 2990,
      discountPercent: 18,
      sellingPrice: 2452,
      rxRequired: false,
      isPopular: true,
      isBestSeller: true,
      isEssential: false,
      minStockThreshold: 15,
      imageKey: 'bp_monitor',
      categoryId: 'cat-dev',
      brandId: 'brd-omron',
      isArchived: false,
      createdAt: isoDaysAgo(55),
      updatedAt: now,
    },
    {
      id: 'prod-3',
      sku: 'MN-PER-003',
      name: 'Barrier Repair Derma Cleanser & Cream Duo',
      slug: 'barrier-repair-derma-duo',
      genericName: 'Ceramide & Niacinamide Gentle Formula',
      description: 'Fragrance-free dermatologist-formulated cleanser and hydrating cream designed to calm reactive skin and restore lipid barrier strength.',
      composition: 'Ceramides NP/AP/EOP, Niacinamide 2%, Glycerin, Panthenol',
      manufacturer: 'Cetaphil Derma Science',
      packSize: '250ml Cleanser + 100g Cream',
      dosageForm: 'Topical Lotion & Cream',
      mrp: 1150,
      discountPercent: 12,
      sellingPrice: 1012,
      rxRequired: false,
      isPopular: true,
      isBestSeller: false,
      isEssential: true,
      minStockThreshold: 20,
      imageKey: 'skincare',
      categoryId: 'cat-per',
      brandId: 'brd-cetaphil',
      isArchived: false,
      createdAt: isoDaysAgo(50),
      updatedAt: now,
    },
    {
      id: 'prod-4',
      sku: 'MN-AYU-004',
      name: 'Ashwagandha KSM-66 Standardized Extract',
      slug: 'ashwagandha-ksm-66-extract',
      genericName: 'Withania somnifera Root Extract 600mg',
      description: 'Full-spectrum organic root extract standardized to 5% withanolides to promote calm stress response, restful sleep, and daily vitality.',
      composition: 'Withania somnifera Root Extract 600mg (5% Withanolides)',
      manufacturer: 'Himalaya Wellness Co.',
      packSize: 'Jar of 60 veggie capsules',
      dosageForm: 'Capsule',
      mrp: 680,
      discountPercent: 10,
      sellingPrice: 612,
      rxRequired: false,
      isPopular: true,
      isBestSeller: true,
      isEssential: false,
      minStockThreshold: 20,
      imageKey: 'ayurvedic',
      categoryId: 'cat-ayu',
      brandId: 'brd-himalaya',
      isArchived: false,
      createdAt: isoDaysAgo(48),
      updatedAt: now,
    },
    {
      id: 'prod-5',
      sku: 'MN-BAB-005',
      name: 'Gentle Daily Baby Moisture Lotion',
      slug: 'gentle-daily-baby-lotion',
      genericName: 'Oat & Calendula Hypoallergenic Lotion',
      description: 'Pediatrician-approved moisture barrier lotion formulated without parabens, dyes, or harsh sulfates for delicate newborn skin.',
      composition: 'Colloidal Oatmeal, Calendula Extract, Shea Butter',
      manufacturer: 'Cetaphil Baby Care',
      packSize: '400ml Pump Bottle',
      dosageForm: 'Lotion',
      mrp: 540,
      discountPercent: 8,
      sellingPrice: 497,
      rxRequired: false,
      isPopular: false,
      isBestSeller: true,
      isEssential: true,
      minStockThreshold: 25,
      imageKey: 'baby_care',
      categoryId: 'cat-bab',
      brandId: 'brd-cetaphil',
      isArchived: false,
      createdAt: isoDaysAgo(45),
      updatedAt: now,
    },
    {
      id: 'prod-6',
      sku: 'MN-RX-006',
      name: 'AtorvaCare 10mg Tablets',
      slug: 'atorvacare-10mg-tablets',
      genericName: 'Atorvastatin Calcium 10mg',
      description: 'Prescription lipid-lowering statin tablet indicated for managing elevated LDL cholesterol alongside dietary adjustments.',
      composition: 'Atorvastatin Calcium IP equivalent to Atorvastatin 10mg',
      manufacturer: 'Sun Pharma Laboratories',
      packSize: 'Strip of 15 tablets',
      dosageForm: 'Film-coated Tablet',
      mrp: 145,
      discountPercent: 10,
      sellingPrice: 131,
      rxRequired: true,
      isPopular: true,
      isBestSeller: true,
      isEssential: true,
      minStockThreshold: 40,
      imageKey: 'rx_tablet',
      categoryId: 'cat-rx',
      brandId: 'brd-sun',
      isArchived: false,
      createdAt: isoDaysAgo(42),
      updatedAt: now,
    },
    {
      id: 'prod-7',
      sku: 'MN-RX-007',
      name: 'Amoxyclav Duo 625mg',
      slug: 'amoxyclav-duo-625mg',
      genericName: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
      description: 'Broad-spectrum prescription antibiotic combination requiring verified physician supervision prior to dispensing.',
      composition: 'Amoxycillin Trihydrate 500mg, Potassium Clavulanate 125mg',
      manufacturer: 'Cipla Health Ltd.',
      packSize: 'Strip of 10 tablets',
      dosageForm: 'Tablet',
      mrp: 224,
      discountPercent: 12,
      sellingPrice: 197,
      rxRequired: true,
      isPopular: true,
      isBestSeller: false,
      isEssential: false,
      minStockThreshold: 30,
      imageKey: 'rx_capsule',
      categoryId: 'cat-rx',
      brandId: 'brd-cipla',
      isArchived: false,
      createdAt: isoDaysAgo(40),
      updatedAt: now,
    },
    {
      id: 'prod-8',
      sku: 'MN-OTC-008',
      name: 'DoloRelief Extra 650mg',
      slug: 'dolorelief-extra-650mg',
      genericName: 'Paracetamol 650mg',
      description: 'Fast-acting antipyretic and analgesic tablets for mild-to-moderate fever, headache, body ache, and post-vaccination discomfort.',
      composition: 'Paracetamol IP 650mg',
      manufacturer: 'Dr. Reddy’s Laboratories',
      packSize: 'Strip of 15 tablets',
      dosageForm: 'Tablet',
      mrp: 42,
      discountPercent: 5,
      sellingPrice: 40,
      rxRequired: false,
      isPopular: true,
      isBestSeller: true,
      isEssential: true,
      minStockThreshold: 50,
      imageKey: 'otc_tablet',
      categoryId: 'cat-otc',
      brandId: 'brd-drl',
      isArchived: false,
      createdAt: isoDaysAgo(38),
      updatedAt: now,
    },
    {
      id: 'prod-9',
      sku: 'MN-DIA-009',
      name: 'Accu-Chek Active Test Strips',
      slug: 'accu-chek-active-test-strips',
      genericName: 'Blood Glucose Test Strips (50s)',
      description: 'High-accuracy optical blood glucose test strips delivering results in 5 seconds with small capillary sample volume.',
      composition: '50 single-use diagnostic reagent strips',
      manufacturer: 'Roche Diabetes Care / Accu-Chek',
      packSize: 'Box of 50 strips',
      dosageForm: 'Diagnostic Strip',
      mrp: 1099,
      discountPercent: 14,
      sellingPrice: 945,
      rxRequired: false,
      isPopular: true,
      isBestSeller: true,
      isEssential: true,
      minStockThreshold: 30,
      imageKey: 'diabetes',
      categoryId: 'cat-dia',
      brandId: 'brd-accu',
      isArchived: false,
      createdAt: isoDaysAgo(35),
      updatedAt: now,
    },
    {
      id: 'prod-10',
      sku: 'MN-AID-010',
      name: 'Complete Home First Aid Kit (42 Pieces)',
      slug: 'complete-home-first-aid-kit',
      genericName: 'Sterile Wound Care & Emergency Pack',
      description: 'Compact hard-shell clinical organizer stocked with sterile gauze pads, antiseptic wipes, waterproof bandages, medical tape, and shears.',
      composition: '42 sterile & disposable wound care items',
      manufacturer: 'Cipla Health Ltd.',
      packSize: '1 Kit (42 Pieces)',
      dosageForm: 'First Aid Kit',
      mrp: 699,
      discountPercent: 16,
      sellingPrice: 587,
      rxRequired: false,
      isPopular: false,
      isBestSeller: false,
      isEssential: true,
      minStockThreshold: 15,
      imageKey: 'first_aid',
      categoryId: 'cat-aid',
      brandId: 'brd-cipla',
      isArchived: false,
      createdAt: isoDaysAgo(30),
      updatedAt: now,
    },
    {
      id: 'prod-11',
      sku: 'MN-NUT-011',
      name: 'Clinical Electrolyte Hydration Sachets',
      slug: 'clinical-electrolyte-hydration-sachets',
      genericName: 'WHO-Formula ORS Powder (Orange)',
      description: 'Balanced oral rehydration salts engineered to restore sodium, potassium, and fluid balance during heat fatigue or recovery.',
      composition: 'Sodium Chloride 2.6g, Potassium Chloride 1.5g, Dextrose 13.5g',
      manufacturer: 'Abbott Nutrition Labs',
      packSize: 'Box of 10 sachets',
      dosageForm: 'Oral Powder Sachet',
      mrp: 210,
      discountPercent: 10,
      sellingPrice: 189,
      rxRequired: false,
      isPopular: false,
      isBestSeller: true,
      isEssential: true,
      minStockThreshold: 40,
      imageKey: 'nutrition',
      categoryId: 'cat-nut',
      brandId: 'brd-abbott',
      isArchived: false,
      createdAt: isoDaysAgo(25),
      updatedAt: now,
    },
    {
      id: 'prod-12',
      sku: 'MN-RX-012',
      name: 'GlucoNorm SR 500mg Tablets',
      slug: 'gluconorm-sr-500mg-tablets',
      genericName: 'Metformin Hydrochloride SR 500mg',
      description: 'Sustained-release prescription antihyperglycemic tablet used under physician care for Type 2 diabetes glycemic control.',
      composition: 'Metformin Hydrochloride IP 500mg (Sustained Release)',
      manufacturer: 'Sun Pharma Laboratories',
      packSize: 'Strip of 15 tablets',
      dosageForm: 'SR Tablet',
      mrp: 68,
      discountPercent: 10,
      sellingPrice: 61,
      rxRequired: true,
      isPopular: false,
      isBestSeller: false,
      isEssential: true,
      minStockThreshold: 35,
      imageKey: 'rx_tablet',
      categoryId: 'cat-rx',
      brandId: 'brd-sun',
      isArchived: false,
      createdAt: isoDaysAgo(20),
      updatedAt: now,
    },
  ];

  // Batch-aware inventory (intentionally includes 2 low-stock and 2 near-expiry batches for real admin alerts)
  const batches: MedicineBatchRecord[] = [
    { id: 'bat-1', productId: 'prod-1', batchNumber: 'OM-2409A', manufacturingDate: daysFromNow(-120), expiryDate: daysFromNow(380), purchasePrice: 490, sellingPrice: 764, availableStock: 86, createdAt: isoDaysAgo(40), updatedAt: now },
    { id: 'bat-2', productId: 'prod-2', batchNumber: 'BP-2501B', manufacturingDate: daysFromNow(-90), expiryDate: daysFromNow(720), purchasePrice: 1750, sellingPrice: 2452, availableStock: 24, createdAt: isoDaysAgo(40), updatedAt: now },
    { id: 'bat-3', productId: 'prod-3', batchNumber: 'CD-2411C', manufacturingDate: daysFromNow(-100), expiryDate: daysFromNow(280), purchasePrice: 690, sellingPrice: 1012, availableStock: 42, createdAt: isoDaysAgo(35), updatedAt: now },
    { id: 'bat-4', productId: 'prod-4', batchNumber: 'HW-2406D', manufacturingDate: daysFromNow(-240), expiryDate: daysFromNow(42), purchasePrice: 380, sellingPrice: 612, availableStock: 31, createdAt: isoDaysAgo(35), updatedAt: now },
    { id: 'bat-5', productId: 'prod-5', batchNumber: 'CB-2410E', manufacturingDate: daysFromNow(-80), expiryDate: daysFromNow(310), purchasePrice: 310, sellingPrice: 497, availableStock: 58, createdAt: isoDaysAgo(30), updatedAt: now },
    { id: 'bat-6', productId: 'prod-6', batchNumber: 'SP-2412F', manufacturingDate: daysFromNow(-60), expiryDate: daysFromNow(410), purchasePrice: 78, sellingPrice: 131, availableStock: 112, createdAt: isoDaysAgo(30), updatedAt: now },
    { id: 'bat-7', productId: 'prod-7', batchNumber: 'CP-2408G', manufacturingDate: daysFromNow(-200), expiryDate: daysFromNow(34), purchasePrice: 120, sellingPrice: 197, availableStock: 14, createdAt: isoDaysAgo(28), updatedAt: now },
    { id: 'bat-8', productId: 'prod-8', batchNumber: 'DR-2502H', manufacturingDate: daysFromNow(-40), expiryDate: daysFromNow(520), purchasePrice: 21, sellingPrice: 40, availableStock: 185, createdAt: isoDaysAgo(25), updatedAt: now },
    { id: 'bat-9', productId: 'prod-9', batchNumber: 'AC-2411J', manufacturingDate: daysFromNow(-75), expiryDate: daysFromNow(220), purchasePrice: 680, sellingPrice: 945, availableStock: 12, createdAt: isoDaysAgo(25), updatedAt: now },
    { id: 'bat-10', productId: 'prod-10', batchNumber: 'FA-2410K', manufacturingDate: daysFromNow(-110), expiryDate: daysFromNow(640), purchasePrice: 350, sellingPrice: 587, availableStock: 39, createdAt: isoDaysAgo(20), updatedAt: now },
    { id: 'bat-11', productId: 'prod-11', batchNumber: 'OR-2501L', manufacturingDate: daysFromNow(-50), expiryDate: daysFromNow(350), purchasePrice: 112, sellingPrice: 189, availableStock: 94, createdAt: isoDaysAgo(18), updatedAt: now },
    { id: 'bat-12', productId: 'prod-12', batchNumber: 'GN-2502M', manufacturingDate: daysFromNow(-30), expiryDate: daysFromNow(460), purchasePrice: 34, sellingPrice: 61, availableStock: 128, createdAt: isoDaysAgo(15), updatedAt: now },
  ];

  const coupons: CouponRecord[] = [
    {
      id: 'cpn-1',
      code: 'CARE10',
      description: '10% off orders above ₹499',
      discountType: 'PERCENT',
      discountValue: 10,
      minOrderValue: 499,
      maxDiscount: 250,
      usageLimit: 500,
      usedCount: 42,
      expiresAt: daysFromNow(120),
      isActive: true,
    },
    {
      id: 'cpn-2',
      code: 'WELCOME150',
      description: 'Flat ₹150 off on orders above ₹999',
      discountType: 'FLAT',
      discountValue: 150,
      minOrderValue: 999,
      usageLimit: 300,
      usedCount: 19,
      expiresAt: daysFromNow(90),
      isActive: true,
    },
    {
      id: 'cpn-3',
      code: 'WELLNESS15',
      description: '15% off orders above ₹1,499',
      discountType: 'PERCENT',
      discountValue: 15,
      minOrderValue: 1499,
      maxDiscount: 400,
      usageLimit: 200,
      usedCount: 11,
      expiresAt: daysFromNow(60),
      isActive: true,
    },
  ];

  // Historical non-login sample order records so dashboard charts/reports are immediately informative
  const sampleUsers: UserRecord[] = [
    {
      id: 'cust-sample-1',
      email: 'ananya.rao@example.com',
      passwordHash: '', // Sample record cannot be logged into
      role: 'CUSTOMER',
      fullName: 'Ananya Rao',
      phone: '+91 98450 21104',
      isActive: true,
      isSample: true,
      loyaltyPoints: 240,
      createdAt: isoDaysAgo(32),
      updatedAt: isoDaysAgo(4),
    },
    {
      id: 'cust-sample-2',
      email: 'rohan.mehta@example.com',
      passwordHash: '',
      role: 'CUSTOMER',
      fullName: 'Rohan Mehta',
      phone: '+91 98201 77412',
      isActive: true,
      isSample: true,
      loyaltyPoints: 180,
      createdAt: isoDaysAgo(18),
      updatedAt: isoDaysAgo(2),
    },
    {
      id: 'cust-sample-3',
      email: 'priya.nair@example.com',
      passwordHash: '',
      role: 'CUSTOMER',
      fullName: 'Priya Nair',
      phone: '+91 97412 55398',
      isActive: true,
      isSample: true,
      loyaltyPoints: 320,
      createdAt: isoDaysAgo(12),
      updatedAt: isoDaysAgo(1),
    },
  ];

  const orders: OrderRecord[] = [
    {
      id: 'ord-sample-1',
      orderNumber: 'MN-2026-1001',
      userId: 'cust-sample-1',
      customerName: 'Ananya Rao',
      customerEmail: 'ananya.rao@example.com',
      status: 'DELIVERED',
      items: [
        { productId: 'prod-2', productName: 'Digital Upper-Arm Blood Pressure Monitor', sku: 'MN-DEV-002', packSize: '1 complete kit', batchNumber: 'BP-2501B', quantity: 1, unitPrice: 2452, totalPrice: 2452, rxRequired: false },
        { productId: 'prod-1', productName: 'Omega-3 Triple Strength 1000mg', sku: 'MN-VIT-001', packSize: 'Bottle of 60 softgels', batchNumber: 'OM-2409A', quantity: 1, unitPrice: 764, totalPrice: 764, rxRequired: false },
      ],
      subtotal: 3216,
      discountAmount: 250,
      deliveryFee: 0,
      taxAmount: 356,
      totalAmount: 3322,
      couponCode: 'CARE10',
      paymentMethod: 'UPI',
      paymentStatus: 'CAPTURED',
      shippingAddress: { recipientName: 'Ananya Rao', phone: '+91 98450 21104', line1: '42 Indiranagar 100ft Rd', city: 'Bengaluru', state: 'Karnataka', postalCode: '560038' },
      timeline: [
        { status: 'PENDING', note: 'Order placed online.', timestamp: isoDaysAgo(28), actor: 'System' },
        { status: 'CONFIRMED', note: 'UPI payment confirmed.', timestamp: isoDaysAgo(28), actor: 'System' },
        { status: 'PACKED', note: 'Packed with cold-chain seal.', timestamp: isoDaysAgo(27), actor: 'Pharmacy Team' },
        { status: 'DELIVERED', note: 'Delivered to recipient.', timestamp: isoDaysAgo(26), actor: 'Logistics' },
      ],
      createdAt: isoDaysAgo(28),
      updatedAt: isoDaysAgo(26),
    },
    {
      id: 'ord-sample-2',
      orderNumber: 'MN-2026-1002',
      userId: 'cust-sample-2',
      customerName: 'Rohan Mehta',
      customerEmail: 'rohan.mehta@example.com',
      status: 'DELIVERED',
      items: [
        { productId: 'prod-3', productName: 'Barrier Repair Derma Cleanser & Cream Duo', sku: 'MN-PER-003', packSize: '250ml Cleanser + 100g Cream', batchNumber: 'CD-2411C', quantity: 2, unitPrice: 1012, totalPrice: 2024, rxRequired: false },
      ],
      subtotal: 2024,
      discountAmount: 150,
      deliveryFee: 0,
      taxAmount: 225,
      totalAmount: 2099,
      couponCode: 'WELCOME150',
      paymentMethod: 'CARD',
      paymentStatus: 'CAPTURED',
      shippingAddress: { recipientName: 'Rohan Mehta', phone: '+91 98201 77412', line1: '18 Bandra West Hill Rd', city: 'Mumbai', state: 'Maharashtra', postalCode: '400050' },
      timeline: [
        { status: 'PENDING', note: 'Order placed.', timestamp: isoDaysAgo(16), actor: 'System' },
        { status: 'CONFIRMED', note: 'Card payment verified.', timestamp: isoDaysAgo(16), actor: 'System' },
        { status: 'DELIVERED', note: 'Delivered successfully.', timestamp: isoDaysAgo(14), actor: 'Logistics' },
      ],
      createdAt: isoDaysAgo(16),
      updatedAt: isoDaysAgo(14),
    },
    {
      id: 'ord-sample-3',
      orderNumber: 'MN-2026-1003',
      userId: 'cust-sample-3',
      customerName: 'Priya Nair',
      customerEmail: 'priya.nair@example.com',
      status: 'SHIPPED',
      items: [
        { productId: 'prod-9', productName: 'Accu-Chek Active Test Strips', sku: 'MN-DIA-009', packSize: 'Box of 50 strips', batchNumber: 'AC-2411J', quantity: 2, unitPrice: 945, totalPrice: 1890, rxRequired: false },
        { productId: 'prod-11', productName: 'Clinical Electrolyte Hydration Sachets', sku: 'MN-NUT-011', packSize: 'Box of 10 sachets', batchNumber: 'OR-2501L', quantity: 2, unitPrice: 189, totalPrice: 378, rxRequired: false },
      ],
      subtotal: 2268,
      discountAmount: 0,
      deliveryFee: 0,
      taxAmount: 272,
      totalAmount: 2540,
      paymentMethod: 'NET_BANKING',
      paymentStatus: 'CAPTURED',
      shippingAddress: { recipientName: 'Priya Nair', phone: '+91 97412 55398', line1: '77 Jubilee Hills Rd 36', city: 'Hyderabad', state: 'Telangana', postalCode: '500033' },
      timeline: [
        { status: 'PENDING', note: 'Order placed.', timestamp: isoDaysAgo(3), actor: 'System' },
        { status: 'CONFIRMED', note: 'Payment captured.', timestamp: isoDaysAgo(3), actor: 'System' },
        { status: 'SHIPPED', note: 'Dispatched via express courier.', timestamp: isoDaysAgo(1), actor: 'Pharmacy Team' },
      ],
      createdAt: isoDaysAgo(3),
      updatedAt: isoDaysAgo(1),
    },
    {
      id: 'ord-sample-4',
      orderNumber: 'MN-2026-1004',
      userId: 'cust-sample-1',
      customerName: 'Ananya Rao',
      customerEmail: 'ananya.rao@example.com',
      status: 'PACKED',
      items: [
        { productId: 'prod-4', productName: 'Ashwagandha KSM-66 Standardized Extract', sku: 'MN-AYU-004', packSize: 'Jar of 60 veggie capsules', batchNumber: 'HW-2406D', quantity: 2, unitPrice: 612, totalPrice: 1224, rxRequired: false },
        { productId: 'prod-8', productName: 'DoloRelief Extra 650mg', sku: 'MN-OTC-008', packSize: 'Strip of 15 tablets', batchNumber: 'DR-2502H', quantity: 3, unitPrice: 40, totalPrice: 120, rxRequired: false },
      ],
      subtotal: 1344,
      discountAmount: 0,
      deliveryFee: 0,
      taxAmount: 161,
      totalAmount: 1505,
      paymentMethod: 'COD',
      paymentStatus: 'PENDING',
      shippingAddress: { recipientName: 'Ananya Rao', phone: '+91 98450 21104', line1: '42 Indiranagar 100ft Rd', city: 'Bengaluru', state: 'Karnataka', postalCode: '560038' },
      timeline: [
        { status: 'PENDING', note: 'COD order placed.', timestamp: isoDaysAgo(1), actor: 'System' },
        { status: 'CONFIRMED', note: 'Order confirmed by pharmacy desk.', timestamp: isoDaysAgo(1), actor: 'Pharmacy Team' },
        { status: 'PACKED', note: 'Quality checked and packed.', timestamp: now, actor: 'Pharmacy Team' },
      ],
      createdAt: isoDaysAgo(1),
      updatedAt: now,
    },
  ];

  const payments: PaymentRecord[] = orders.map((order, idx) => ({
    id: `pay-sample-${idx + 1}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    customerName: order.customerName,
    provider: order.paymentMethod === 'COD' ? 'COD' : 'RAZORPAY',
    providerOrderId: order.paymentMethod === 'COD' ? undefined : `order_MN${1001 + idx}`,
    providerPaymentId: order.paymentMethod === 'COD' ? undefined : `pay_MN${2001 + idx}`,
    method: order.paymentMethod,
    status: order.paymentStatus,
    amount: order.totalAmount,
    currency: 'INR',
    refunds: [],
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  }));

  return {
    adminConfig: {
      claimed: false,
    },
    users: sampleUsers,
    addresses: [
      {
        id: 'addr-sample-1',
        userId: 'cust-sample-1',
        label: 'Home',
        recipientName: 'Ananya Rao',
        phone: '+91 98450 21104',
        line1: '42 Indiranagar 100ft Rd',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        isDefault: true,
        createdAt: isoDaysAgo(30),
      },
    ],
    categories,
    brands,
    products,
    batches,
    inventoryTransactions: [
      {
        id: 'tx-init-1',
        batchId: 'bat-1',
        productId: 'prod-1',
        productName: 'Omega-3 Triple Strength 1000mg',
        batchNumber: 'OM-2409A',
        type: 'STOCK_IN',
        quantityDelta: 87,
        balanceAfter: 87,
        reason: 'Opening inventory receipt',
        performedBy: 'System',
        createdAt: isoDaysAgo(40),
      },
      {
        id: 'tx-init-2',
        batchId: 'bat-1',
        productId: 'prod-1',
        productName: 'Omega-3 Triple Strength 1000mg',
        batchNumber: 'OM-2409A',
        type: 'ORDER_DEDUCTION',
        quantityDelta: -1,
        balanceAfter: 86,
        reason: 'Order MN-2026-1001 dispatch',
        referenceId: 'ord-sample-1',
        performedBy: 'System',
        createdAt: isoDaysAgo(28),
      },
    ],
    prescriptions: [],
    wishlists: {},
    coupons,
    orders,
    payments,
    invoices: orders.map((order, idx) => ({
      id: `inv-sample-${idx + 1}`,
      invoiceNumber: `INV-MN-2026-${1001 + idx}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      issuedAt: order.createdAt,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      shippingAddress: order.shippingAddress,
      items: order.items,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      deliveryFee: order.deliveryFee,
      taxAmount: order.taxAmount,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    })),
    tickets: [
      {
        id: 'tkt-sample-1',
        userId: 'cust-sample-2',
        customerName: 'Rohan Mehta',
        customerEmail: 'rohan.mehta@example.com',
        subject: 'Invoice GST number update',
        message: 'Please share how to attach my clinic GSTIN on future monthly orders.',
        status: 'OPEN',
        createdAt: isoDaysAgo(2),
        updatedAt: isoDaysAgo(2),
      },
    ],
    auditLogs: [
      {
        id: 'aud-init-1',
        action: 'SYSTEM_SEEDED',
        entity: 'STORE',
        details: 'Initial MediNest catalog, batch inventory, and coupon rules initialized.',
        createdAt: now,
      },
    ],
    settings: {
      pharmacyName: 'Shri Ram Medical And General Stores',
      tagline: 'Trusted Medical & General Pharmacy, Athani.',
      address: 'RS NO 1222, PLOT NO 36, GROUND FLOOR SHOP NO 06, NALBAND COMPLEX, HALYAL ROAD OPP IDFC BANK, ATHANI',
      supportEmail: 'care@medinest.health',
      supportPhone: '9686200816',
      licenseNumber: 'KA-BG2-299632',
      freeDeliveryThreshold: 499,
      standardDeliveryFee: 49,
      gstPercent: 12,
      serviceablePincodes: ['591304', '560038', '560001', '400050', '400001', '110001', '500033', '600001', '411001'],
      expiryAlertDays: 60,
    },
  };
}

let cachedStore: StoreSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export function getStore(): StoreSchema {
  if (cachedStore) return cachedStore;
  ensureDirs();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const loaded = JSON.parse(raw) as StoreSchema;
      if (!loaded.settings.address) {
        loaded.settings.address =
          'RS NO 1222, PLOT NO 36, GROUND FLOOR SHOP NO 06, NALBAND COMPLEX, HALYAL ROAD OPP IDFC BANK, ATHANI';
      }
      if (!loaded.settings.serviceablePincodes.includes('591304')) {
        loaded.settings.serviceablePincodes = ['591304', ...loaded.settings.serviceablePincodes];
      }
      cachedStore = loaded;
      return cachedStore;
    } catch (error) {
      console.error('Failed to read store file, re-initializing:', error);
    }
  }
  const seeded = buildInitialSeed();
  cachedStore = seeded;
  persistSync(seeded);
  return cachedStore;
}

function persistSync(store: StoreSchema): void {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

export async function mutateStore<T>(fn: (store: StoreSchema) => T): Promise<T> {
  let result!: T;
  const operation = writeQueue.then(() => {
    const store = getStore();
    result = fn(store);
    persistSync(store);
  });
  writeQueue = operation.catch(() => undefined);
  await operation;
  return result;
}

export function appendAudit(
  store: StoreSchema,
  entry: {
    actorId?: string;
    actorEmail?: string;
    actorRole?: UserRole;
    action: string;
    entity: string;
    entityId?: string;
    details?: string;
  }
): void {
  const record: AuditLogRecord = {
    id: crypto.randomUUID(),
    ...entry,
    createdAt: new Date().toISOString(),
  };
  store.auditLogs.unshift(record);
  if (store.auditLogs.length > 300) {
    store.auditLogs = store.auditLogs.slice(0, 300);
  }
}

export function getAvailableStockForProduct(store: StoreSchema, productId: string): number {
  const today = new Date().toISOString().slice(0, 10);
  return store.batches
    .filter((b) => b.productId === productId && b.expiryDate >= today && b.availableStock > 0)
    .reduce((sum, b) => sum + b.availableStock, 0);
}

export function enrichProduct(store: StoreSchema, product: ProductRecord) {
  const category = store.categories.find((c) => c.id === product.categoryId);
  const brand = store.brands.find((b) => b.id === product.brandId);
  const availableStock = getAvailableStockForProduct(store, product.id);
  const activeBatches = store.batches
    .filter((b) => b.productId === product.id)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  return {
    ...product,
    categoryName: category?.name ?? 'General',
    categorySlug: category?.slug ?? 'general',
    brandName: brand?.name ?? 'MediNest',
    availableStock,
    inStock: availableStock > 0,
    nextExpiryDate: activeBatches.find((b) => b.availableStock > 0)?.expiryDate ?? null,
    batchCount: activeBatches.length,
  };
}
