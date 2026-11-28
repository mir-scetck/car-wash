export type CarSizeKey = 'سيدان' | 'دفع رباعي' | 'نقل';
export type ExtraServiceKey = 'غسيل خارجي' | 'تنظيف داخلي' | 'تلميع';

export const LOW_STOCK_THRESHOLD = 5;

export const CAR_SIZES: Record<CarSizeKey, { price: number; time: number }> = {
  'سيدان': { price: 50, time: 20 },
  'دفع رباعي': { price: 80, time: 30 },
  'نقل': { price: 120, time: 45 },
};

export const EXTRA_SERVICES: Record<ExtraServiceKey, { price: number; time: number }> = {
  'غسيل خارجي': { price: 30, time: 15 },
  'تنظيف داخلي': { price: 40, time: 20 },
  'تلميع': { price: 60, time: 25 },
};

export interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface PosInvoice {
  id: number;
  createdAt: string;
  items: CartItem[];
  total: number;
  textContent: string;
}

export interface WashOrderRecord {
  id: number;
  name: string;
  phone: string;
  plateNumber: string;
  carSize: CarSizeKey;
  extraServices: ExtraServiceKey[];
  totalCost: number;
  estimatedMinutes: number;
  createdAt: string;
  invoiceText: string;
}

export class Customer {
  public name: string;
  public phone: string;

  constructor(name: string, phone: string) {
    this.name = name.trim();
    this.phone = phone.trim();
  }
}

export class CarWashOrder extends Customer {
  public plateNumber: string;
  public carSize: CarSizeKey;
  public extraServices: ExtraServiceKey[];

  constructor(
    name: string,
    phone: string,
    plateNumber: string,
    carSize: CarSizeKey,
    extraServices: ExtraServiceKey[] = []
  ) {
    super(name, phone);
    this.plateNumber = plateNumber.trim();
    this.carSize = carSize;
    this.extraServices = [...extraServices];
  }

  calculate(): { totalCost: number; estimatedMinutes: number } {
    const base = CAR_SIZES[this.carSize];
    let totalCost = base.price;
    let estimatedMinutes = base.time;

    for (const service of this.extraServices) {
      const addon = EXTRA_SERVICES[service];
      if (addon) {
        totalCost += addon.price;
        estimatedMinutes += addon.time;
      }
    }

    return { totalCost, estimatedMinutes };
  }

  validate(): string | null {
    if (!this.name) {
      return 'يرجى إدخال اسم العميل.';
    }
    if (!this.phone) {
      return 'يرجى إدخال رقم الهاتف.';
    }
    if (!this.plateNumber) {
      return 'يرجى إدخال رقم اللوحة.';
    }
    return null;
  }

  formatInvoice(createdAt: string): string {
    const { totalCost, estimatedMinutes } = this.calculate();
    const servicesText =
      this.extraServices.length > 0
        ? this.extraServices.join('، ')
        : 'بدون خدمات إضافية';

    return [
      '==========================================',
      '         فاتورة مغسلة السيارات           ',
      '==========================================',
      `التاريخ والوقت : ${createdAt}`,
      `اسم العميل     : ${this.name}`,
      `رقم الهاتف     : ${this.phone}`,
      `رقم اللوحة     : ${this.plateNumber}`,
      `حجم السيارة    : ${this.carSize}`,
      `الخدمات الإضافية: ${servicesText}`,
      '------------------------------------------',
      `التكلفة الإجمالية : ${totalCost} ج.م`,
      `الوقت المتوقع     : ${estimatedMinutes} دقيقة`,
      '==========================================',
    ].join('\n');
  }
}

export const INITIAL_PRODUCTS: Product[] = [
  { id: 1, name: 'شامبو غسيل سيارات مركز 1 لتر', price: 95, quantity: 14 },
  { id: 2, name: 'ملمع تابلوه وفينيل', price: 75, quantity: 8 },
  { id: 3, name: 'فوطة مايكروفايبر أصلية', price: 45, quantity: 3 },
  { id: 4, name: 'معطر سيارات فانيليا', price: 35, quantity: 4 },
  { id: 5, name: 'ملمع إطارات وجنوط', price: 110, quantity: 10 },
  { id: 6, name: 'مياه معدنية باردة', price: 10, quantity: 24 },
];

export function getLowStockProducts(products: Product[]): Product[] {
  return products.filter((p) => p.quantity < LOW_STOCK_THRESHOLD);
}

export function validateProductInput(
  name: string,
  priceRaw: string,
  qtyRaw: string,
  existingProducts: Product[],
  editingId: number | null = null
): { valid: true; name: string; price: number; quantity: number } | { valid: false; error: string } {
  const cleanName = name.trim();
  if (!cleanName) {
    return { valid: false, error: 'يرجى إدخال اسم المنتج.' };
  }

  const price = Number(priceRaw);
  const quantity = Number(qtyRaw);

  if (!priceRaw.trim() || Number.isNaN(price) || price <= 0) {
    return { valid: false, error: 'يرجى إدخال سعر رقمي صحيح أكبر من صفر.' };
  }

  if (!qtyRaw.trim() || !Number.isInteger(quantity) || quantity < 0) {
    return { valid: false, error: 'يرجى إدخال كمية صحيحة (عدد صحيح غير سالب).' };
  }

  const duplicate = existingProducts.find(
    (p) => p.name.trim() === cleanName && p.id !== editingId
  );
  if (duplicate) {
    return { valid: false, error: 'يوجد منتج مسجل بنفس الاسم بالفعل.' };
  }

  return { valid: true, name: cleanName, price, quantity };
}

export function addItemToCart(
  cart: CartItem[],
  product: Product | undefined,
  qtyRaw: string
): { ok: true; cart: CartItem[] } | { ok: false; error: string } {
  if (!product) {
    return { ok: false, error: 'يرجى اختيار منتج متاح أولاً.' };
  }

  const qty = Number(qtyRaw);
  if (!qtyRaw.trim() || !Number.isInteger(qty) || qty <= 0) {
    return { ok: false, error: 'يرجى إدخال كمية رقمية صحيحة أكبر من صفر.' };
  }

  const existing = cart.find((item) => item.productId === product.id);
  const totalRequested = (existing?.quantity ?? 0) + qty;

  if (totalRequested > product.quantity) {
    return {
      ok: false,
      error: `الكمية المطلوبة (${totalRequested}) تتجاوز المتاح في المخزون (${product.quantity}) للمنتج "${product.name}".`,
    };
  }

  const nextSubtotal = Number((product.price * totalRequested).toFixed(2));
  if (existing) {
    return {
      ok: true,
      cart: cart.map((item) =>
        item.productId === product.id
          ? { ...item, quantity: totalRequested, subtotal: nextSubtotal }
          : item
      ),
    };
  }

  return {
    ok: true,
    cart: [
      ...cart,
      {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: totalRequested,
        subtotal: nextSubtotal,
      },
    ],
  };
}

export function calculateCartTotal(cart: CartItem[]): number {
  return Number(cart.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
}

export function completeSaleTransaction(
  products: Product[],
  cart: CartItem[],
  invoiceId: number,
  createdAt: string
):
  | { ok: true; updatedProducts: Product[]; invoice: PosInvoice }
  | { ok: false; error: string } {
  if (cart.length === 0) {
    return { ok: false, error: 'سلة الفاتورة فارغة. أضف منتجات قبل إتمام البيع.' };
  }

  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) {
      return { ok: false, error: `المنتج "${item.name}" غير موجود في المخزون.` };
    }
    if (item.quantity > product.quantity) {
      return {
        ok: false,
        error: `الكمية المطلوبة من "${product.name}" (${item.quantity}) تتجاوز المتاح (${product.quantity}).`,
      };
    }
  }

  const updatedProducts = products.map((product) => {
    const sold = cart.find((item) => item.productId === product.id);
    if (!sold) return product;
    return { ...product, quantity: product.quantity - sold.quantity };
  });

  const total = calculateCartTotal(cart);
  const textContent = formatPosInvoiceTxt(invoiceId, createdAt, cart, total);

  return {
    ok: true,
    updatedProducts,
    invoice: {
      id: invoiceId,
      createdAt,
      items: cart.map((item) => ({ ...item })),
      total,
      textContent,
    },
  };
}

export function formatPosInvoiceTxt(
  invoiceId: number,
  createdAt: string,
  items: CartItem[],
  total: number
): string {
  const lines = [
    '==========================================',
    `           فاتورة مبيعات رقم #${invoiceId}`,
    '==========================================',
    `التاريخ والوقت: ${createdAt}`,
    '------------------------------------------',
    'المنتج                  الكمية    الإجمالي',
    '------------------------------------------',
  ];

  for (const item of items) {
    lines.push(
      `${item.name}  |  ${item.quantity} × ${item.price.toFixed(2)} = ${item.subtotal.toFixed(2)} ج.م`
    );
  }

  lines.push(
    '------------------------------------------',
    `الإجمالي الكلي : ${total.toFixed(2)} ج.م`,
    '==========================================',
    '        شكراً لزيارتكم - أهلاً بكم        '
  );

  return lines.join('\n');
}
