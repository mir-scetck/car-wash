import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CarWashOrder,
  Customer,
  INITIAL_PRODUCTS,
  addItemToCart,
  calculateCartTotal,
  completeSaleTransaction,
  getLowStockProducts,
  validateProductInput,
} from './posLogic';

test('CarWashOrder inherits Customer and calculates price and duration accurately', () => {
  const order = new CarWashOrder('كريم محمود', '01000000001', 'د م ط 452', 'دفع رباعي', [
    'غسيل خارجي',
    'تلميع',
  ]);
  assert.equal(order instanceof Customer, true);
  assert.deepEqual(order.calculate(), { totalCost: 170, estimatedMinutes: 70 });
});

test('CarWashOrder validates empty required fields', () => {
  const emptyName = new CarWashOrder('', '010', '123', 'سيدان', []);
  assert.equal(emptyName.validate(), 'يرجى إدخال اسم العميل.');

  const emptyPhone = new CarWashOrder('عمر', '  ', '123', 'سيدان', []);
  assert.equal(emptyPhone.validate(), 'يرجى إدخال رقم الهاتف.');

  const emptyPlate = new CarWashOrder('عمر', '010', '', 'سيدان', []);
  assert.equal(emptyPlate.validate(), 'يرجى إدخال رقم اللوحة.');
});

test('Low stock detector flags products strictly below 5 units', () => {
  const low = getLowStockProducts(INITIAL_PRODUCTS);
  assert.deepEqual(
    low.map((p) => p.id),
    [3, 4]
  );
});

test('Product validation blocks invalid numbers and duplicate names', () => {
  const badPrice = validateProductInput('منتج جديد', 'abc', '10', INITIAL_PRODUCTS);
  assert.equal(badPrice.valid, false);

  const dupName = validateProductInput('ملمع تابلوه وفينيل', '50', '10', INITIAL_PRODUCTS);
  assert.equal(dupName.valid, false);

  const ok = validateProductInput('ملمع زجاج', '65', '8', INITIAL_PRODUCTS);
  assert.equal(ok.valid, true);
});

test('POS cart blocks overselling and deducts inventory on checkout', () => {
  const product = INITIAL_PRODUCTS[2]; // qty 3, price 45
  const over = addItemToCart([], product, '4');
  assert.equal(over.ok, false);

  const nonNum = addItemToCart([], product, 'xyz');
  assert.equal(nonNum.ok, false);

  const added = addItemToCart([], product, '2');
  assert.equal(added.ok, true);
  if (!added.ok) return;

  assert.equal(calculateCartTotal(added.cart), 90);

  const sale = completeSaleTransaction(INITIAL_PRODUCTS, added.cart, 101, '2026-11-28 10:00');
  assert.equal(sale.ok, true);
  if (!sale.ok) return;

  const updatedTarget = sale.updatedProducts.find((p) => p.id === product.id);
  assert.equal(updatedTarget?.quantity, 1);
  assert.equal(sale.invoice.total, 90);
});
