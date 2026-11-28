import os
import sqlite3
import sys
import tempfile
import types
import unittest

# Stub tkinter in headless Linux container where python3-tk is not installed
if "tkinter" not in sys.modules:
    tk_stub = types.ModuleType("tkinter")
    tk_stub.Tk = type("Tk", (), {})
    tk_stub.Frame = type("Frame", (), {})
    tk_stub.Label = type("Label", (), {})
    tk_stub.Button = type("Button", (), {})
    tk_stub.Entry = type("Entry", (), {})
    tk_stub.StringVar = type("StringVar", (), {})
    tk_stub.BooleanVar = type("BooleanVar", (), {})
    tk_stub.Radiobutton = type("Radiobutton", (), {})
    tk_stub.Checkbutton = type("Checkbutton", (), {})
    tk_stub.Listbox = type("Listbox", (), {})
    tk_stub.Scrollbar = type("Scrollbar", (), {})
    tk_stub.Toplevel = type("Toplevel", (), {})
    tk_stub.Text = type("Text", (), {})
    tk_stub.Event = type("Event", (), {})

    ttk_stub = types.ModuleType("tkinter.ttk")
    ttk_stub.Treeview = type("Treeview", (), {})
    ttk_stub.Combobox = type("Combobox", (), {})
    ttk_stub.Scrollbar = type("Scrollbar", (), {})
    ttk_stub.Style = type("Style", (), {})

    msg_stub = types.ModuleType("tkinter.messagebox")
    tk_stub.ttk = ttk_stub
    tk_stub.messagebox = msg_stub

    sys.modules["tkinter"] = tk_stub
    sys.modules["tkinter.ttk"] = ttk_stub
    sys.modules["tkinter.messagebox"] = msg_stub

import car_wash_pos as app_mod


class TestCarWashOOP(unittest.TestCase):
    def test_inheritance_and_calculate(self):
        order = app_mod.CarWashOrder(
            name="أحمد علي",
            phone="01012345678",
            plate_number="أ ب ج 123",
            car_size="دفع رباعي",
            extra_services=["غسيل خارجي", "تلميع"],
        )
        self.assertIsInstance(order, app_mod.Customer)
        # 80 + 30 + 60 = 170 ; 30 + 15 + 25 = 70
        self.assertEqual(order.calculate(), (170, 70))

    def test_validation_errors(self):
        order = app_mod.CarWashOrder("", "010", "123", "سيدان", [])
        with self.assertRaises(ValueError):
            order.validate()

        order2 = app_mod.CarWashOrder("سارة", "", "123", "سيدان", [])
        with self.assertRaises(ValueError):
            order2.validate()

        order3 = app_mod.CarWashOrder("سارة", "010", "   ", "سيدان", [])
        with self.assertRaises(ValueError):
            order3.validate()


class TestDatabaseAndPOS(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.tmp.close()
        self.db = app_mod.DatabaseManager(db_path=self.tmp.name)

    def tearDown(self):
        if os.path.exists(self.tmp.name):
            os.remove(self.tmp.name)

    def test_schema_and_foreign_keys(self):
        conn = sqlite3.connect(self.tmp.name)
        tables = {
            row[0]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table';"
            ).fetchall()
        }
        conn.close()
        self.assertTrue({"products", "invoices", "invoice_items"}.issubset(tables))

    def test_inventory_crud_and_low_stock(self):
        pid = self.db.add_product("منشفة اختبار", 50.0, 2)
        low = self.db.get_low_stock_products()
        self.assertTrue(any(p["id"] == pid for p in low))

        self.db.update_product(pid, "منشفة اختبار محدثة", 60.0, 12)
        low_after = self.db.get_low_stock_products()
        self.assertFalse(any(p["id"] == pid for p in low_after))

        self.db.delete_product(pid)
        all_prods = self.db.get_all_products()
        self.assertFalse(any(p["id"] == pid for p in all_prods))

    def test_pos_sale_deducts_stock_and_blocks_oversell(self):
        pid = self.db.add_product("سائل مساحات", 40.0, 5)
        with self.assertRaises(ValueError):
            self.db.create_sale_invoice([{"product_id": pid, "quantity": 6}])

        invoice_id, created_at, total = self.db.create_sale_invoice(
            [{"product_id": pid, "quantity": 3}]
        )
        self.assertGreater(invoice_id, 0)
        self.assertEqual(total, 120.0)

        prods = {p["id"]: p for p in self.db.get_all_products()}
        self.assertEqual(prods[pid]["quantity"], 2)


if __name__ == "__main__":
    unittest.main()
